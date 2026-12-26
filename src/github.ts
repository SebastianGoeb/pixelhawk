import type { Repo } from "./address.ts";
import type { Store } from "./store.ts";

export interface PullSummary {
  number: number;
  title: string;
  state: "open" | "closed" | "merged";
}

export interface Pull extends PullSummary {
  base: string;
  head: string;
}

/** One version of an image file. */
export interface ImageFile {
  commit: string;
  path: string;
  /** Git's fingerprint of the content, if known. */
  blob?: string;
}

/** A changed image. One that was added or removed has only one version. */
export interface ChangedImage {
  path: string;
  old?: ImageFile;
  new?: ImageFile;
}

/** Something GitHub gave us, or gave us earlier if it can't be asked now. */
export interface Answer<T> {
  data: T;
  /** Set if this may be out of date: when it was downloaded. */
  savedAt?: number;
}

/** A problem that the reader can do something about. */
export class GitHubError extends Error {}

/** Something that GitHub shows only to some people, or that isn't there. */
export class NoAccessError extends GitHubError {}

interface RawPull {
  number: number;
  title: string;
  state: "open" | "closed";
  merged_at: string | null;
  base: { sha: string };
  head: { sha: string };
}

interface RawFile {
  filename: string;
  previous_filename?: string;
  status: string;
  sha: string;
}

interface RawComparison {
  merge_base_commit: { sha: string };
  files: RawFile[];
}

interface RawTree {
  tree: { path: string; sha: string }[];
}

const API = "https://api.github.com";
// GitHub itself lets answers be reused for this long.
const FRESH_MS = 60_000;
const IMAGE = /\.(png|jpe?g|webp|gif|avif)$/i;
// A comparison lists no more files than this.
const COMPARISON_LIMIT = 300;
const PAGE_SIZE = 100;
const POINTER = "version https://git-lfs.github.com/spec/";

export interface Options {
  store: Store;
  fetch: typeof fetch;
  now: () => number;
  /** What to ask with. Without a token, GitHub shows only what is public. */
  getToken: () => Promise<string | undefined>;
}

export type GitHub = ReturnType<typeof createGitHub>;

/**
 * Reads repositories, and downloads as little as possible:
 *
 * - What can never change is saved for good: comparisons between two commits,
 *   merged pull requests, and images.
 * - Images are saved by content, so an image that several commits, branches or
 *   pull requests share is downloaded once.
 * - What can change is asked for again, but not twice within a minute.
 */
export function createGitHub({ store, fetch, now, getToken }: Options) {
  const running = new Map<string, Promise<unknown>>();
  // Where the last image was found, to look there first.
  let lastSource = "plain";

  /** Lets callers that want the same thing at the same time share it. */
  function once<T>(key: string, run: () => Promise<T>): Promise<T> {
    const already = running.get(key) as Promise<T> | undefined;
    if (already) return already;
    const promise = run().finally(() => running.delete(key));
    running.set(key, promise);
    return promise;
  }

  async function download(url: string, token?: string): Promise<Response> {
    const headers = token ? { authorization: `Bearer ${token}` } : undefined;
    try {
      return await fetch(url, { headers });
    } catch {
      throw new GitHubError(
        "GitHub can’t be reached. Check your connection and try again.",
      );
    }
  }

  async function ask<T>(path: string): Promise<T> {
    const token = await getToken();
    const response = await download(`${API}/repos/${path}`, token);
    if (response.ok) return (await response.json()) as T;
    if (response.headers.get("x-ratelimit-remaining") === "0") {
      const reset = Number(response.headers.get("x-ratelimit-reset")) * 1000;
      const minutes = Math.max(1, Math.ceil((reset - now()) / 60_000));
      throw new GitHubError(
        token
          ? `GitHub allows no more requests for now. Try again in ${minutes} min.`
          : `GitHub allows 60 requests an hour without signing in, and they are used up. Try again in ${minutes} min.`,
      );
    }
    if (response.status === 404) {
      throw new NoAccessError(
        token
          ? "It doesn’t exist, or Pixelhawk isn’t allowed to see this repository yet."
          : "GitHub doesn’t show this to everyone. It is private, or it doesn’t exist.",
      );
    }
    throw new GitHubError(
      `GitHub answered with an error (${response.status}). Try again later.`,
    );
  }

  async function readSaved<T>(key: string) {
    const blob = await store.get(key);
    if (!blob) return undefined;
    return JSON.parse(await blob.text()) as { savedAt: number; data: T };
  }

  const save = (key: string, data: unknown) =>
    store.put(key, new Blob([JSON.stringify({ savedAt: now(), data })]));

  /** For what never changes. */
  const forever = <T>(key: string, load: () => Promise<T>) =>
    once(key, async () => {
      const saved = await readSaved<T>(key);
      if (saved) return saved.data;
      const data = await load();
      await save(key, data);
      return data;
    });

  /** For what changes, unless `isFinal` says that this one no longer does. */
  const recent = <T>(
    key: string,
    load: () => Promise<T>,
    isFinal: (data: T) => boolean = () => false,
  ) =>
    once(key, async (): Promise<Answer<T>> => {
      const saved = await readSaved<T>(key);
      if (saved) {
        const age = now() - saved.savedAt;
        if (age < FRESH_MS || isFinal(saved.data)) return { data: saved.data };
      }
      try {
        const data = await load();
        await save(key, data);
        return { data };
      } catch (error) {
        // An old answer beats none.
        if (saved) return saved;
        throw error;
      }
    });

  const slug = ({ owner, name }: Repo) => `${owner}/${name}`.toLowerCase();

  function summarise(raw: RawPull): PullSummary {
    const { number, title } = raw;
    return { number, title, state: raw.merged_at ? "merged" : raw.state };
  }

  const listPulls = (repo: Repo) =>
    recent(`pulls ${slug(repo)}`, async () => {
      const pulls = await ask<RawPull[]>(
        `${slug(repo)}/pulls?state=all&sort=updated&direction=desc&per_page=30`,
      );
      return pulls.map(summarise);
    });

  const getPull = (repo: Repo, number: number) =>
    recent(
      `pull ${slug(repo)} ${number}`,
      async (): Promise<Pull> => {
        const raw = await ask<RawPull>(`${slug(repo)}/pulls/${number}`);
        return { ...summarise(raw), base: raw.base.sha, head: raw.head.sha };
      },
      (pull) => pull.state === "merged",
    );

  async function listAllFiles(repo: Repo, number: number) {
    const files: RawFile[] = [];
    for (let page = 1; files.length === (page - 1) * PAGE_SIZE; page++) {
      const more = await ask<RawFile[]>(
        `${slug(repo)}/pulls/${number}/files?per_page=${PAGE_SIZE}&page=${page}`,
      );
      files.push(...more);
    }
    return files;
  }

  /** The content fingerprint of every image at a commit. */
  const listBlobs = (repo: Repo, commit: string) =>
    forever(`blobs ${slug(repo)} ${commit}`, async () => {
      const { tree } = await ask<RawTree>(
        `${slug(repo)}/git/trees/${commit}?recursive=1`,
      );
      const images = tree.filter(({ path }) => IMAGE.test(path));
      return Object.fromEntries(images.map(({ path, sha }) => [path, sha]));
    });

  /** The images that a pull request changes, as of its latest commit. */
  const listChanges = (repo: Repo, { base, head, number }: Pull) =>
    forever(
      `changes ${slug(repo)} ${base} ${head}`,
      async (): Promise<ChangedImage[]> => {
        const comparison = await ask<RawComparison>(
          `${slug(repo)}/compare/${base}...${head}?per_page=1`,
        );
        const files =
          comparison.files.length < COMPARISON_LIMIT
            ? comparison.files
            : await listAllFiles(repo, number);
        const images = files.filter(({ filename }) => IMAGE.test(filename));
        // Where the branch started: what the pull request is compared with.
        const start = comparison.merge_base_commit.sha;
        const hasOld = images.some(({ status }) => status !== "added");
        // Without fingerprints, old versions are saved by commit instead.
        const blobs: Record<string, string> = hasOld
          ? await listBlobs(repo, start).catch(() => ({}))
          : {};
        return images.map((file) => {
          const oldPath = file.previous_filename ?? file.filename;
          const change: ChangedImage = { path: file.filename };
          if (file.status !== "added") {
            change.old = { commit: start, path: oldPath, blob: blobs[oldPath] };
          }
          if (file.status !== "removed") {
            change.new = { commit: head, path: file.filename, blob: file.sha };
          }
          return change;
        });
      },
    );

  async function downloadImage(repo: Repo, { commit, path }: ImageFile) {
    const file = path.split("/").map(encodeURIComponent).join("/");
    const place = `${slug(repo)}/${commit}/${file}`;
    const sources: Record<string, () => string | Promise<string>> = {
      plain: () => `https://raw.githubusercontent.com/${place}`,
      lfs: () => `https://media.githubusercontent.com/media/${place}`,
    };
    // The addresses above are for public repositories. For private ones,
    // GitHub hands out an address that works for a short time.
    if (await getToken()) {
      sources.private = async () => {
        const about = await ask<{ download_url: string }>(
          `${slug(repo)}/contents/${file}?ref=${commit}`,
        );
        return about.download_url;
      };
    }
    const names = Object.keys(sources).filter((name) => name !== lastSource);
    if (lastSource in sources) names.unshift(lastSource);
    for (const name of names) {
      const response = await download(await sources[name]());
      if (!response.ok) continue;
      const image = await response.blob();
      // The ordinary server has only a note in place of a file in LFS.
      if ((await image.slice(0, POINTER.length).text()) === POINTER) continue;
      lastSource = name;
      return image;
    }
    throw new GitHubError("GitHub didn’t send this image.");
  }

  function getImage(repo: Repo, file: ImageFile): Promise<Blob> {
    const key = file.blob
      ? `image ${file.blob}`
      : `image ${slug(repo)} ${file.commit} ${file.path}`;
    return once(key, async () => {
      const saved = await store.get(key);
      if (saved) return saved;
      const image = await downloadImage(repo, file);
      await store.put(key, image);
      return image;
    });
  }

  return { listPulls, getPull, listChanges, getImage };
}

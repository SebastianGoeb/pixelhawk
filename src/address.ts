export interface Repo {
  owner: string;
  name: string;
}

export type Page =
  | { kind: "start" }
  | { kind: "demo" }
  | { kind: "repo"; repo: Repo }
  | { kind: "pull"; repo: Repo; number: number }
  | { kind: "unknown" };

/** Pixelhawk's addresses are GitHub's, on another domain. */
export function readAddress(path: string): Page {
  const parts = path.split("/").filter(Boolean);
  const [owner, name, section, number] = parts;
  if (!owner) return { kind: "start" };
  if (parts.length === 1) {
    return owner === "demo" ? { kind: "demo" } : { kind: "unknown" };
  }
  const repo = { owner, name };
  if (!section || section === "pulls") return { kind: "repo", repo };
  if (section === "pull" && /^\d+$/.test(number ?? "")) {
    return { kind: "pull", repo, number: Number(number) };
  }
  return { kind: "unknown" };
}

export const repoPath = ({ owner, name }: Repo) => `/${owner}/${name}`;
export const pullPath = (repo: Repo, number: number) =>
  `${repoPath(repo)}/pull/${number}`;

/** Finds the page for a pasted link, `owner/repo` or `owner/repo#12`. */
export function readPasted(text: string): string | undefined {
  const path = text
    .trim()
    .replace(/^(https?:\/\/)?(www\.)?github\.com\//i, "")
    .replace(/[?].*$/, "")
    .replace(/#(\d+)$/, "/pull/$1")
    .replace(/#.*$/, "");
  if (!/^[\w.-]+(\/[\w.-]+)+\/?$/.test(path)) return undefined;
  const page = readAddress(path);
  if (page.kind === "repo") return repoPath(page.repo);
  if (page.kind === "pull") return pullPath(page.repo, page.number);
  return undefined;
}

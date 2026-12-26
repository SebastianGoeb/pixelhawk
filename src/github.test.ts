import { beforeEach, expect, test } from "vitest";
import { createGitHub, type Pull } from "./github.ts";

const repo = { owner: "Ada", name: "Birds" };
const API = "https://api.github.com/repos/ada/birds";
const RAW = "https://raw.githubusercontent.com/ada/birds";
const MEDIA = "https://media.githubusercontent.com/media/ada/birds";
const POINTER = "version https://git-lfs.github.com/spec/v1\noid sha256:1";
const MINUTE = 60_000;

let saved: Map<string, Blob>;
let answers: Record<string, () => Response>;
let requests: string[];
let time: number;
let token: string | undefined;
let tokensUsed: (string | null)[];

beforeEach(() => {
  saved = new Map();
  answers = {};
  requests = [];
  time = 0;
  token = undefined;
  tokensUsed = [];
});

/** Pixelhawk opened anew: only what was saved carries over. */
const visit = () =>
  createGitHub({
    store: {
      get: (key) => Promise.resolve(saved.get(key)),
      put: (key, value) => Promise.resolve(void saved.set(key, value)),
    },
    fetch: (url, init) => {
      tokensUsed.push(new Headers(init?.headers).get("authorization"));
      requests.push(url as string);
      const answer = answers[url as string];
      return Promise.resolve(answer?.() ?? new Response("", { status: 404 }));
    },
    now: () => time,
    getToken: () => Promise.resolve(token),
  });

const json = (data: unknown) => () => Response.json(data);
const text = (content: string) => () => new Response(content);
const goOffline = () => {
  answers = new Proxy(
    {},
    {
      get: () => () => {
        throw new TypeError("Failed to fetch");
      },
    },
  );
};

const rawPull = (state = "open", merged_at: string | null = null) => ({
  number: 7,
  title: "Add owls",
  state,
  merged_at,
  base: { sha: "base" },
  head: { sha: "head" },
});
const pull: Pull = {
  number: 7,
  title: "Add owls",
  state: "open",
  base: "base",
  head: "head",
};

const COMPARISON = `${API}/compare/base...head?per_page=1`;
const TREE = `${API}/git/trees/start?recursive=1`;
const compared = (files: object[]) =>
  json({ merge_base_commit: { sha: "start" }, files });
const file = (filename: string, status: string, more = {}) => ({
  filename,
  status,
  sha: `new ${filename}`,
  ...more,
});

const LIST = `${API}/pulls?state=all&sort=updated&direction=desc&per_page=30`;

test("a repository lists its pull requests with their state", async () => {
  answers[LIST] = json([
    rawPull(),
    rawPull("closed"),
    rawPull("closed", "2026-01-01"),
  ]);
  const { data } = await visit().listPulls(repo);
  expect(data.map(({ state }) => state)).toEqual(["open", "closed", "merged"]);
  time = MINUTE;
  await visit().listPulls(repo);
  expect(requests).toEqual([LIST, LIST]);
});

test("a pull request is not asked for twice within a minute", async () => {
  answers[`${API}/pulls/7`] = json(rawPull());
  expect(await visit().getPull(repo, 7)).toEqual({ data: pull });
  time = MINUTE - 1;
  expect(await visit().getPull(repo, 7)).toEqual({ data: pull });
  expect(requests).toHaveLength(1);
  time = MINUTE;
  await visit().getPull(repo, 7);
  expect(requests).toHaveLength(2);
});

test("a merged pull request is never asked for again", async () => {
  answers[`${API}/pulls/7`] = json(rawPull("closed", "2026-01-01"));
  await visit().getPull(repo, 7);
  time = 1000 * MINUTE;
  await visit().getPull(repo, 7);
  expect(requests).toHaveLength(1);
});

test("without a connection, the last answer is shown with its age", async () => {
  answers[`${API}/pulls/7`] = json(rawPull());
  time = 5;
  await visit().getPull(repo, 7);
  goOffline();
  time = 2 * MINUTE;
  expect(await visit().getPull(repo, 7)).toEqual({ data: pull, savedAt: 5 });
});

test("problems are explained", async () => {
  await expect(visit().getPull(repo, 7)).rejects.toThrow("It is private, or");
  answers[`${API}/pulls/7`] = () => new Response("", { status: 500 });
  await expect(visit().getPull(repo, 7)).rejects.toThrow("an error (500)");
  answers[`${API}/pulls/7`] = () =>
    new Response("", {
      status: 403,
      headers: { "x-ratelimit-remaining": "0", "x-ratelimit-reset": "600" },
    });
  await expect(visit().getPull(repo, 7)).rejects.toThrow("again in 10 min");
  goOffline();
  await expect(visit().getPull(repo, 7)).rejects.toThrow("Check your connec");
});

test("changed images know their old and new content", async () => {
  answers[COMPARISON] = compared([
    file("src/app.ts", "modified"),
    file("a.png", "modified"),
    file("b.png", "added"),
    file("c.png", "removed"),
    file("e.png", "renamed", { previous_filename: "d.png" }),
  ]);
  answers[TREE] = json({
    tree: ["a.png", "c.png", "d.png", "x.ts"].map((path) => ({
      path,
      sha: `old ${path}`,
    })),
  });
  const old = (path: string) => ({
    commit: "start",
    path,
    blob: `old ${path}`,
  });
  const now = (path: string) => ({
    commit: "head",
    path,
    blob: `new ${path}`,
  });
  const expected = [
    { path: "a.png", old: old("a.png"), new: now("a.png") },
    { path: "b.png", new: now("b.png") },
    { path: "c.png", old: old("c.png") },
    { path: "e.png", old: old("d.png"), new: now("e.png") },
  ];
  expect(await visit().listChanges(repo, pull)).toEqual(expected);
  expect(requests).toEqual([COMPARISON, TREE]);

  time = 1000 * MINUTE;
  expect(await visit().listChanges(repo, pull)).toEqual(expected);
  expect(requests).toHaveLength(2);
});

test("only added images need no list of old ones", async () => {
  answers[COMPARISON] = compared([file("b.png", "added")]);
  await visit().listChanges(repo, pull);
  expect(requests).toEqual([COMPARISON]);
});

test("images still open if their old content can't be looked up", async () => {
  answers[COMPARISON] = compared([file("a.png", "modified")]);
  const [change] = await visit().listChanges(repo, pull);
  expect(change.old).toEqual({ commit: "start", path: "a.png" });
});

test("a pull request with very many files is read in pages", async () => {
  const names = Array.from({ length: 350 }, (_, i) => `${i}.png`);
  const files = names.map((name) => file(name, "added"));
  answers[COMPARISON] = compared(files.slice(0, 300));
  for (let page = 1; page <= 4; page++) {
    answers[`${API}/pulls/7/files?per_page=100&page=${page}`] = json(
      files.slice((page - 1) * 100, page * 100),
    );
  }
  const changes = await visit().listChanges(repo, pull);
  expect(changes.map(({ path }) => path)).toEqual(names);
});

test("the same image is downloaded once, wherever it appears", async () => {
  answers[`${RAW}/one/a%20b/x.png`] = text("owl");
  const github = visit();
  const first = { commit: "one", path: "a b/x.png", blob: "owl" };
  const moved = { commit: "two", path: "y.png", blob: "owl" };
  const both = await Promise.all([
    github.getImage(repo, first),
    github.getImage(repo, moved),
  ]);
  expect(await both[1].text()).toBe("owl");
  await visit().getImage({ owner: "eve", name: "fork" }, moved);
  expect(requests).toHaveLength(1);
});

test("an image of unknown content is saved by commit", async () => {
  answers[`${RAW}/one/x.png`] = text("owl");
  answers[`${RAW}/two/x.png`] = text("hawk");
  for (const commit of ["one", "two", "one", "two"]) {
    await visit().getImage(repo, { commit, path: "x.png" });
  }
  expect(requests).toHaveLength(2);
});

test("images in LFS are found, and then looked for there first", async () => {
  for (const path of ["x.png", "y.png"]) {
    answers[`${RAW}/one/${path}`] = text(POINTER);
    answers[`${MEDIA}/one/${path}`] = text(`real ${path}`);
  }
  const github = visit();
  const x = await github.getImage(repo, { commit: "one", path: "x.png" });
  const y = await github.getImage(repo, { commit: "one", path: "y.png" });
  expect(await x.text()).toBe("real x.png");
  expect(await y.text()).toBe("real y.png");
  expect(requests).toEqual([
    `${RAW}/one/x.png`,
    `${MEDIA}/one/x.png`,
    `${MEDIA}/one/y.png`,
  ]);
});

test("an image that isn't sent is not saved", async () => {
  const image = { commit: "one", path: "x.png", blob: "owl" };
  await expect(visit().getImage(repo, image)).rejects.toThrow("didn’t send");
  answers[`${RAW}/one/x.png`] = text("owl");
  expect(await (await visit().getImage(repo, image)).text()).toBe("owl");
});

test("private images are found by asking GitHub where they are", async () => {
  token = "secret";
  for (const path of ["x.png", "y.png"]) {
    answers[`${API}/contents/${path}?ref=one`] = json({
      download_url: `https://files/${path}`,
    });
    answers[`https://files/${path}`] = text(`real ${path}`);
  }
  const github = visit();
  const x = await github.getImage(repo, { commit: "one", path: "x.png" });
  const y = await github.getImage(repo, { commit: "one", path: "y.png" });
  expect(await x.text()).toBe("real x.png");
  expect(await y.text()).toBe("real y.png");
  expect(requests).toEqual([
    `${RAW}/one/x.png`,
    `${MEDIA}/one/x.png`,
    `${API}/contents/x.png?ref=one`,
    "https://files/x.png",
    `${API}/contents/y.png?ref=one`,
    "https://files/y.png",
  ]);
  // Only GitHub's API gets to see the token.
  const asked = tokensUsed.map((used) => used === "Bearer secret");
  expect(asked).toEqual([false, false, true, false, true, false]);
});

test("after signing out, images are looked for in public again", async () => {
  token = "secret";
  answers[`${API}/contents/x.png?ref=one`] = json({
    download_url: "https://files/x.png",
  });
  answers["https://files/x.png"] = text("owl");
  answers[`${RAW}/one/y.png`] = text("hawk");
  const github = visit();
  await github.getImage(repo, { commit: "one", path: "x.png" });
  token = undefined;
  const y = await github.getImage(repo, { commit: "one", path: "y.png" });
  expect(await y.text()).toBe("hawk");
});

test("problems while signed in are explained", async () => {
  token = "secret";
  await expect(visit().getPull(repo, 7)).rejects.toThrow(
    "isn’t allowed to see",
  );
  answers[`${API}/pulls/7`] = () =>
    new Response("", {
      status: 403,
      headers: { "x-ratelimit-remaining": "0", "x-ratelimit-reset": "600" },
    });
  await expect(visit().getPull(repo, 7)).rejects.toThrow("no more requests");
});

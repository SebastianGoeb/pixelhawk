import { readFileSync } from "node:fs";
import type { Page } from "@playwright/test";

const demo = (name: string) => readFileSync(`demo/phone/${name}.png`);
const POINTER = "version https://git-lfs.github.com/spec/v1\n";
const images: Record<string, Buffer> = {
  "start/shots/birds.png": demo("birds.old"),
  "head/shots/birds.png": demo("birds.new"),
  "head/shots/compare.png": demo("compare.new"),
};
const pull = (number: number, title: string, merged_at: string | null) => ({
  number,
  title,
  state: merged_at ? "closed" : "open",
  merged_at,
  base: { sha: "base" },
  head: { sha: "head" },
});
const changed = (filename: string, status: string) => ({
  filename,
  status,
  sha: `new ${filename}`,
});
const api: Record<string, unknown> = {
  "/pulls": [
    pull(12, "Give every bird a colour", null),
    pull(11, "Correct a wingspan", "2026-12-01"),
  ],
  "/pulls/12": pull(12, "Give every bird a colour", null),
  "/pulls/13": { ...pull(13, "Tidy up", null), head: { sha: "tidy" } },
  "/compare/base...head": {
    merge_base_commit: { sha: "start" },
    files: [
      changed("shots/birds.png", "modified"),
      changed("shots/compare.png", "added"),
      changed("src/birds.ts", "modified"),
    ],
  },
  "/compare/base...tidy": {
    merge_base_commit: { sha: "start" },
    files: [changed("src/birds.ts", "modified")],
  },
  "/git/trees/start": { tree: [{ path: "shots/birds.png", sha: "old" }] },
};

/** Stands in for GitHub, with images in LFS. Returns what was asked of it. */
export async function fakeGitHub(page: Page) {
  const requests: string[] = [];
  const headers = { "access-control-allow-origin": "*" };
  await page.route(/githubusercontent\.com|api\.github\.com/, (route) => {
    const { host, pathname } = new URL(route.request().url());
    requests.push(host + pathname);
    const path = pathname.replace(/^(\/repos|\/media)?\/ada\/birds/, "");
    if (host === "api.github.com") {
      const json = api[path];
      return json
        ? route.fulfill({ json, headers })
        : route.fulfill({ status: 404, json: {}, headers });
    }
    const image = images[path.slice(1)];
    if (!image) return route.fulfill({ status: 404, headers });
    const body = host.startsWith("media") ? image : POINTER;
    return route.fulfill({ body, headers });
  });
  return requests;
}

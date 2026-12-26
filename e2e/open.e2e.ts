import { readFileSync } from "node:fs";
import { expect, test, type Page } from "@playwright/test";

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
async function fakeGitHub(page: Page) {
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

const ready = (page: Page) => page.locator(".card.ready");

test("a pasted link opens the pull request's screenshots", async ({ page }) => {
  await fakeGitHub(page);
  await page.goto("/");
  const field = page.getByLabel("Pull request or repository");
  await field.fill("owls");
  await page.getByRole("button", { name: "Open" }).tap();
  await expect(page.getByRole("alert")).toContainText("Paste a link");
  await field.fill("https://github.com/ada/birds/pull/12/files");
  await page.getByRole("button", { name: "Open" }).tap();

  await expect(page).toHaveURL("/ada/birds/pull/12");
  await expect(ready(page)).toHaveCount(2);
  await page.touchscreen.tap(200, 400);
  await expect(page.locator("#name")).toHaveText("birds");
  await expect(page.getByText("1 of 2")).toBeVisible();
  await page.getByRole("button", { name: "Highlight changes" }).tap();
  await expect(page.locator("#facts")).toHaveText(/^\d+% changed$/);
});

test("the last page leads to the review on GitHub", async ({ page }) => {
  await fakeGitHub(page);
  await page.goto("/ada/birds/pull/12");
  await expect(ready(page)).toHaveCount(2);
  await page.locator(".end").evaluate((e) => e.scrollIntoView());
  await expect(page.getByText("Give every bird a colour")).toBeInViewport();
  await expect(
    page.getByRole("link", { name: "Review on GitHub" }),
  ).toHaveAttribute("href", "https://github.com/ada/birds/pull/12/files");
  await expect(page).toHaveScreenshot("pull-end.png");
});

test("a second visit downloads nothing, even without a connection", async ({
  page,
}) => {
  const requests = await fakeGitHub(page);
  await page.goto("/ada/birds/pull/12");
  await expect(ready(page)).toHaveCount(2);
  const first = requests.length;
  expect(first).toBeGreaterThan(0);
  expect(new Set(requests).size).toBe(first);

  await page.reload();
  await expect(ready(page)).toHaveCount(2);
  expect(requests).toHaveLength(first);

  // Much later, only the pull request itself is checked for news.
  await page.clock.setFixedTime(Date.now() + 3_600_000);
  await page.reload();
  await expect(ready(page)).toHaveCount(2);
  expect(requests.slice(first)).toEqual([
    "api.github.com/repos/ada/birds/pulls/12",
  ]);

  await page.clock.setFixedTime(Date.now() + 7_200_000);
  await page.route(/api\.github\.com/, (route) => route.abort());
  await page.reload();
  await expect(ready(page)).toHaveCount(2);
  await expect(page.getByText("GitHub didn’t answer")).toHaveCount(1);
});

test("a repository lists its pull requests", async ({ page }) => {
  await fakeGitHub(page);
  await page.goto("/ada/birds");
  await expect(page.getByText("#11, merged")).toBeVisible();
  await expect(page).toHaveScreenshot("repo.png");
  await page.getByRole("link", { name: "Give every bird a colour" }).tap();
  await expect(ready(page)).toHaveCount(2);
});

test("what was opened is listed on the start page", async ({ page }) => {
  await fakeGitHub(page);
  await page.goto("/ada/birds");
  await expect(page.getByText("#11, merged")).toBeVisible();
  await page.goto("/ada/birds/pull/12");
  await expect(ready(page)).toHaveCount(2);
  await page.goto("/");
  await expect(page.getByRole("listitem")).toHaveText([
    /Give every bird a colour/,
    /ada\/birds/,
  ]);
  await expect(page).toHaveScreenshot("open.png");
  await page.getByRole("link", { name: "Try the demo" }).tap();
  await expect(
    page.getByRole("region", { name: "phone/birds", exact: true }),
  ).toBeVisible();
});

test("a pull request without images says so", async ({ page }) => {
  await fakeGitHub(page);
  await page.goto("/ada/birds/pull/13");
  await expect(page.getByText("changes no images")).toBeVisible();
});

test("problems are explained, and lead back to the start", async ({ page }) => {
  await fakeGitHub(page);
  await page.goto("/ada/birds/issues/3");
  await expect(page.getByText("This address is neither")).toBeVisible();
  await page.goto("/ada/birds/pull/99");
  await expect(page.getByText("It is private, or")).toBeVisible();
  await page.getByRole("link", { name: "Pixelhawk" }).tap();
  await expect(page.getByLabel("Pull request or repository")).toBeVisible();
});

test("an image that fails to load is tried again on return", async ({
  page,
}) => {
  await fakeGitHub(page);
  let broken = true;
  await page.route(/githubusercontent\.com/, (route) =>
    broken ? route.abort() : route.fallback(),
  );
  await page.goto("/ada/birds/pull/12");
  await expect(page.getByText("GitHub can’t be reached").first()).toBeVisible();
  broken = false;
  await page.locator(".end").evaluate((e) => e.scrollIntoView());
  await expect(page.locator("body")).toHaveClass(/at-end/);
  await page
    .locator(".card")
    .first()
    .evaluate((e) => e.scrollIntoView());
  await expect(ready(page)).toHaveCount(2);
});

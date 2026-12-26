import { expect, test, type Page } from "@playwright/test";
import { fakeGitHub } from "./github.ts";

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

test("later visits check for news, and do without if they have to", async ({
  page,
}) => {
  const requests = await fakeGitHub(page);
  await page.goto("/ada/birds/pull/12");
  await expect(ready(page)).toHaveCount(2);
  const first = requests.length;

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

import { expect, test, type Page } from "@playwright/test";
import { fingers, swipeUp } from "./fingers.ts";
import { fakeGitHub } from "./github.ts";

// One test per requirement in docs/requirements.md, with the same name. They
// rely on what a person sees and does, not on how the page is built.

const SCREEN = { x: 0, y: 0, width: 390, height: 844 };
const shot = (page: Page, name: string, version: "old" | "new") =>
  page
    .getByRole("img", { name: `${name}, ${version} version` })
    .filter({ visible: true });

test("A screenshot can use the whole screen", async ({ page }) => {
  await page.goto("/demo");
  await expect(shot(page, "phone/birds", "new")).toBeInViewport({ ratio: 1 });
  expect(await shot(page, "phone/birds", "new").boundingBox()).toEqual(SCREEN);
  // The reminder of the gestures leaves with the first swipe.
  await swipeUp(page);
  await expect(page.getByText("Swipe up")).toBeHidden();
  await expect(
    page.getByRole("button").filter({ visible: true }),
  ).not.toBeInViewport();
});

test("Both versions are shown whenever neither gets smaller by it", async ({
  page,
}) => {
  await page.goto("/demo");
  await expect(shot(page, "phone/birds", "new")).toBeInViewport();
  await expect(shot(page, "phone/birds", "old")).toHaveCount(0);

  await swipeUp(page);
  for (const version of ["old", "new"] as const) {
    const wide = shot(page, "desktop/family-tree", version);
    await expect(wide).toBeInViewport({ ratio: 1 });
    expect((await wide.boundingBox())!.width).toBeCloseTo(SCREEN.width, 0);
  }
});

test("Old and new can be compared in the same spot", async ({ page }) => {
  await page.goto("/demo");
  await expect(shot(page, "phone/birds", "new")).toBeInViewport();
  const place = await shot(page, "phone/birds", "new").boundingBox();
  const touch = await fingers(page);
  await touch.down([200, 400]);
  await expect(shot(page, "phone/birds", "old")).toBeInViewport();
  expect(await shot(page, "phone/birds", "old").boundingBox()).toEqual(place);
  await touch.up();
  await expect(shot(page, "phone/birds", "new")).toBeInViewport();
});

test("One swipe moves on by exactly one screenshot", async ({ page }) => {
  await page.goto("/demo");
  await expect(shot(page, "phone/birds", "new")).toBeInViewport();
  for (const name of ["desktop/family-tree", "phone/birds-filtered"]) {
    await swipeUp(page);
    await expect(shot(page, name, "new")).toBeInViewport({ ratio: 1 });
  }
});

test("Nothing is downloaded again unless it may have changed", async ({
  page,
}) => {
  const requests = await fakeGitHub(page);
  for (let visit = 1; visit <= 2; visit++) {
    await page.goto("/ada/birds/pull/12");
    await expect(shot(page, "birds", "new")).toBeInViewport();
    await swipeUp(page);
    await expect(shot(page, "compare", "new")).toBeInViewport({ ratio: 1 });
  }
  expect(requests.length).toBeGreaterThan(0);
  expect(requests).toEqual([...new Set(requests)]);
});

test("Any public pull request opens from its address, without signing in", async ({
  page,
}) => {
  await fakeGitHub(page);
  await page.goto("/ada/birds/pull/12");
  await expect(shot(page, "birds", "new")).toBeInViewport({ ratio: 1 });
});

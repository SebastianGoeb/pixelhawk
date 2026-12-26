import { expect, test, type Page } from "@playwright/test";
import { fingers } from "./fingers.ts";

const card = (page: Page, name: string) =>
  page.getByRole("region", { name, exact: true });
const image = (page: Page, name: string, version: "old" | "new") =>
  page.getByRole("img", { name: `${name}, ${version} version` });

const isLoaded = (page: Page, name: string) =>
  expect(card(page, name)).toHaveClass(/ready/);

async function open(page: Page) {
  await page.goto("/demo");
  await isLoaded(page, "phone/birds");
  await page.evaluate(() => document.fonts.ready);
}

async function swipeUp(page: Page) {
  const touch = await fingers(page);
  const { width, height } = page.viewportSize()!;
  const from: [number, number] = [width / 2, height * 0.85];
  await touch.down(from);
  await touch.move([from], [[width / 2, height * 0.2]]);
  await touch.up();
}

async function swipeTo(page: Page, name: string) {
  const target = card(page, name);
  for (let swipes = 0; swipes < 12; swipes++) {
    const top = await target.evaluate((e) => e.getBoundingClientRect().top);
    if (Math.abs(top) < 1) return isLoaded(page, name);
    const feed = page.locator("#feed");
    const before = await feed.evaluate((e) => e.scrollTop);
    await swipeUp(page);
    const height = page.viewportSize()!.height;
    await expect
      .poll(() => feed.evaluate((e) => e.scrollTop))
      .toBe(before + height);
  }
}

/** Skips the swipes on the way, for tests that aren't about swiping. */
async function jumpTo(page: Page, name: string) {
  await card(page, name).evaluate((e) => e.scrollIntoView());
  await isOnScreen(page, name);
  await isLoaded(page, name);
}

const isOnScreen = async (page: Page, name: string) =>
  expect
    .poll(() =>
      card(page, name).evaluate((e) =>
        Math.round(e.getBoundingClientRect().top),
      ),
    )
    .toBe(0);

const boxOf = async (page: Page, name: string, version: "old" | "new") =>
  (await image(page, name, version).last().boundingBox())!;

test("a phone screenshot fills the screen, with a hint on how to go on", async ({
  page,
}) => {
  await open(page);
  await expect(page.getByText("Swipe up for the next")).toBeVisible();
  expect(await boxOf(page, "phone/birds", "new")).toMatchObject({
    x: 0,
    y: 0,
    width: 390,
    height: 844,
  });
  await expect(page).toHaveScreenshot("start.png");
});

test("one swipe locks onto the next screenshot and removes the hint", async ({
  page,
}) => {
  await open(page);
  await swipeUp(page);
  await isOnScreen(page, "desktop/family-tree");
  await expect(page.getByText("Swipe up for the next")).toBeHidden();
});

test("a desktop screenshot shows both versions, stacked", async ({ page }) => {
  await open(page);
  await swipeTo(page, "desktop/family-tree");
  const both = card(page, "desktop/family-tree");
  await expect(both.getByText("Old", { exact: true })).toBeVisible();
  await expect(both.getByText("New", { exact: true })).toBeVisible();
  await expect(page).toHaveScreenshot("stacked.png");
});

test("holding shows the old version until the finger lifts", async ({
  page,
}) => {
  await open(page);
  const old = image(page, "phone/birds", "old").last();
  const label = card(page, "phone/birds").getByText("Old").last();
  await expect(old).toBeHidden();

  const touch = await fingers(page);
  await touch.down([200, 400]);
  await expect(old).toBeVisible();
  await expect(label).toBeVisible();
  // A finger that drifts while holding must not swipe to the next one.
  await touch.move([[200, 400]], [[200, 250]]);
  await expect(old).toBeVisible();
  await page.locator("#hint").evaluate((e) => e.remove());
  await expect(page).toHaveScreenshot("holding.png");

  await touch.up();
  await expect(old).toBeHidden();
  await isOnScreen(page, "phone/birds");
});

test("holding one of a stacked pair swaps just that one", async ({ page }) => {
  await open(page);
  await swipeTo(page, "desktop/family-tree");
  const labels = card(page, "desktop/family-tree").locator(".label");
  await expect(labels).toHaveText(["Old", "New"]);
  const touch = await fingers(page);
  await touch.down([200, 200]);
  await expect(labels).toHaveText(["New", "New"]);
  await touch.up();
  await expect(labels).toHaveText(["Old", "New"]);
  await touch.down([200, 640]);
  await expect(labels).toHaveText(["Old", "Old"]);
  await touch.up();
});

test("tapping shows the details, and tapping again hides them", async ({
  page,
}) => {
  await open(page);
  await page.touchscreen.tap(200, 400);
  await expect(page.locator("#name")).toHaveText("phone/birds");
  await expect(page.locator("#name")).toBeVisible();
  await expect(page.getByText("1 of 12")).toBeVisible();
  await expect(page).toHaveScreenshot("details.png");
  await page.touchscreen.tap(200, 400);
  await expect(page.getByText("1 of 12")).toBeHidden();
});

test("highlighting dims what stayed the same, on every screenshot", async ({
  page,
}) => {
  await open(page);
  await swipeTo(page, "phone/birds-filtered");
  await page.touchscreen.tap(200, 400);
  await expect(page.locator("#facts")).toHaveText("Changed");
  const button = page.getByRole("button", { name: "Highlight changes" });
  await button.tap();
  await expect(page.locator("#facts")).toHaveText(/^\d+% changed$/);
  await expect(page).toHaveScreenshot("highlight.png");

  await swipeTo(page, "tablet/map");
  const mask = card(page, "tablet/map").locator("canvas").last();
  await expect(mask).toBeVisible();
  await expect(page.locator("#facts")).toHaveText(/^\d+% changed$/);
  await button.tap();
  await expect(mask).toBeHidden();
  await expect(page.locator("#facts")).toHaveText("Changed");
});

test("an added screenshot says so and has nothing to compare", async ({
  page,
}) => {
  await open(page);
  await swipeTo(page, "phone/compare");
  await page.touchscreen.tap(200, 400);
  await expect(page.locator("#facts")).toHaveText("Added");
  await expect(
    page.getByRole("button", { name: "Highlight changes" }),
  ).toBeHidden();
  const touch = await fingers(page);
  await touch.down([200, 400]);
  await expect(page.getByText("Not in the old version").last()).toBeVisible();
  await touch.up();
});

test("double-tap zooms in, dragging pans, double-tap zooms out", async ({
  page,
}) => {
  await open(page);
  await page.touchscreen.tap(200, 400);
  await page.touchscreen.tap(200, 400);
  const zoomed = await boxOf(page, "phone/birds", "new");
  expect(zoomed.width).toBeCloseTo(390 * 2.5);
  // Neither tap of a double-tap opens the details.
  await expect(page.locator("#details")).toBeHidden();

  const touch = await fingers(page);
  await touch.down([200, 600]);
  await touch.move([[200, 600]], [[150, 500]]);
  await touch.up();
  const panned = await boxOf(page, "phone/birds", "new");
  expect(panned.x).toBeCloseTo(zoomed.x - 50, 0);
  expect(panned.y).toBeCloseTo(zoomed.y - 100, 0);
  await isOnScreen(page, "phone/birds");

  await page.touchscreen.tap(200, 400);
  await page.touchscreen.tap(200, 400);
  expect((await boxOf(page, "phone/birds", "new")).width).toBe(390);
});

test("pinching zooms both versions together", async ({ page }) => {
  await open(page);
  await swipeTo(page, "desktop/family-tree");
  const from: [number, number][] = [
    [170, 640],
    [230, 640],
  ];
  const to: [number, number][] = [
    [80, 640],
    [320, 640],
  ];
  const touch = await fingers(page);
  await touch.down(from[0]);
  await touch.down(...from);
  await touch.move(from, to);
  await touch.up();

  const [first, second] = await page
    .locator('[aria-label="desktop/family-tree"] .cell')
    .evaluateAll((cells) =>
      cells.map((cell) => {
        const box = cell.getBoundingClientRect();
        const shot = cell.querySelector("img.new")!.getBoundingClientRect();
        return { x: shot.x, y: shot.y - box.y, width: shot.width };
      }),
    );
  expect(first).toEqual(second);
  expect(first.width / 390).toBeCloseTo(4, 0);
  await isOnScreen(page, "desktop/family-tree");
  await expect(page).toHaveScreenshot("zoomed.png");
});

test("a removed screenshot says so and shows its old version", async ({
  page,
}) => {
  await open(page);
  await jumpTo(page, "phone/bird-of-the-day");
  await page.touchscreen.tap(200, 400);
  await expect(page.locator("#facts")).toHaveText("Removed");
  await expect(
    image(page, "phone/bird-of-the-day", "old").last(),
  ).toBeVisible();
  const touch = await fingers(page);
  await touch.down([200, 400]);
  await expect(page.getByText("Not in the new version").last()).toBeVisible();
  await touch.up();
});

test("a difference too small to see is not counted as a change", async ({
  page,
}) => {
  await open(page);
  await jumpTo(page, "phone/about");
  await page.touchscreen.tap(200, 400);
  await page.getByRole("button", { name: "Highlight changes" }).tap();
  await expect(page.locator("#facts")).toHaveText("No visible change");
});

test("a screenshot that got longer fits as a whole", async ({ page }) => {
  await open(page);
  await jumpTo(page, "phone/bird-full-page");
  const box = await boxOf(page, "phone/bird-full-page", "new");
  expect(box.y).toBeCloseTo(0);
  expect(box.height).toBeCloseTo(844);
  await expect(page).toHaveScreenshot("longer.png");
});

test("rotating keeps the screenshot and makes the best of the new shape", async ({
  page,
}) => {
  await open(page);
  await jumpTo(page, "desktop/log");
  await page.setViewportSize({ width: 844, height: 390 });
  await isOnScreen(page, "desktop/log");
  await expect(card(page, "desktop/log")).toHaveAttribute(
    "data-layout",
    "single",
  );
  await expect(page).toHaveScreenshot("rotated-desktop.png");

  await swipeTo(page, "phone/bird");
  await expect(card(page, "phone/bird")).toHaveAttribute(
    "data-layout",
    "side-by-side",
  );
  await expect(page).toHaveScreenshot("rotated-phone.png");

  await page.setViewportSize({ width: 390, height: 844 });
  await isOnScreen(page, "phone/bird");
});

test("the last page leads back to the first screenshot", async ({ page }) => {
  await open(page);
  await page.touchscreen.tap(200, 400);
  await expect(page.getByText("1 of 12")).toBeVisible();
  await jumpTo(page, "phone/about");
  await swipeUp(page);
  await expect(page.getByText("All 12 screenshots seen")).toBeInViewport();
  await expect(page.locator("#details")).toBeHidden();
  await expect(page).toHaveScreenshot("end.png");
  await page.getByRole("button", { name: "Back to the first" }).tap();
  await isOnScreen(page, "phone/birds");
  await expect(page.getByText("1 of 12")).toBeVisible();
});

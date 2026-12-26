import { expect, test, type Page } from "@playwright/test";
import { fingers, swipeUp } from "./fingers.ts";
import { fakeGitHub, fakePrivateGitHub } from "./github.ts";

// One test per requirement in docs/requirements.md, with the same name. They
// rely on what a person sees and does, not on how the page is built.

const SCREEN = { x: 0, y: 0, width: 390, height: 844 };
const shot = (page: Page, name: string, version: "old" | "new") =>
  page
    .getByRole("img", { name: `${name}, ${version} version` })
    .filter({ visible: true });

/** Every text on screen that something else lies on top of. */
const coveredTexts = (page: Page) =>
  page.evaluate(() => {
    const covered = new Set<string>();
    const texts = document.createTreeWalker(
      document.body,
      NodeFilter.SHOW_TEXT,
    );
    while (texts.nextNode()) {
      const text = texts.currentNode;
      const seen = { visibilityProperty: true };
      if (!text.parentElement!.checkVisibility(seen)) continue;
      const range = document.createRange();
      range.selectNodeContents(text);
      for (const { left, right, top, bottom } of range.getClientRects()) {
        const y = (top + bottom) / 2;
        for (const x of [left + 1, (left + right) / 2, right - 1]) {
          if (x < 0 || y < 0 || x > innerWidth || y > innerHeight) continue;
          const onTop = document.elementFromPoint(x, y);
          if (onTop !== text.parentElement)
            covered.add(text.textContent!.trim());
        }
      }
    }
    return [...covered].filter(Boolean);
  });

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

test("A swipe follows your finger, and you can take it back", async ({
  page,
}) => {
  await page.goto("/demo");
  const first = shot(page, "phone/birds", "new");
  await expect(first).toBeInViewport({ ratio: 1 });
  const top = async () => (await first.boundingBox())!.y;
  const touch = await fingers(page);
  await touch.down([200, 700]);
  await touch.move([[200, 700]], [[200, 400]]);
  // The browser keeps the first few pixels to tell a swipe from a tap.
  await expect.poll(top).toBeLessThan(-250);
  expect(await top()).toBeGreaterThanOrEqual(-300);
  await touch.move([[200, 400]], [[200, 690]]);
  await touch.up();
  await expect.poll(top).toBe(0);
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

test("Private pull requests open too, once you sign in", async ({ page }) => {
  await fakeGitHub(page);
  await fakePrivateGitHub(page);
  await page.goto("/ada/nest/pull/12");
  await page.getByRole("link", { name: "Sign in with GitHub" }).tap();
  await expect(page).toHaveURL("/ada/nest/pull/12");
  await expect(shot(page, "birds", "new")).toBeInViewport({ ratio: 1 });
});

test("Nothing covers something else you want to read", async ({ page }) => {
  await page.goto("/demo");
  await expect(shot(page, "phone/birds", "new")).toBeInViewport();
  await page.touchscreen.tap(200, 400);
  await expect(page.getByText(/changed$/)).toBeInViewport();

  const touch = await fingers(page);
  await touch.down([200, 400]);
  await expect(shot(page, "phone/birds", "old")).toBeInViewport();
  expect(await coveredTexts(page)).toEqual([]);
  await touch.up();

  await swipeUp(page);
  await expect(shot(page, "desktop/family-tree", "new")).toBeInViewport({
    ratio: 0.99,
  });
  await expect(page.getByText("2 of 12")).toBeInViewport();
  await expect.poll(() => coveredTexts(page)).toEqual([]);

  await page.setViewportSize({ width: 844, height: 390 });
  const tree = shot(page, "desktop/family-tree", "new");
  await expect
    .poll(async () => (await tree.boundingBox())!.y)
    .toBeLessThan(100);
  await swipeUp(page);
  await expect(shot(page, "phone/birds-filtered", "old")).toBeInViewport({
    ratio: 0.99,
  });
  await expect.poll(() => coveredTexts(page)).toEqual([]);
});

test("You can always see how far through you are", async ({ page }) => {
  await page.goto("/demo");
  const progress = page.getByRole("progressbar");
  for (const step of ["1", "2", "3"]) {
    await expect(progress).toBeInViewport({ ratio: 1 });
    await expect(progress).toHaveAttribute("aria-valuenow", step);
    await expect(progress).toHaveAttribute("aria-valuemax", "12");
    await swipeUp(page);
  }
});

/** The colour in the bottom left corner, where the progress line starts. */
async function cornerColour(page: Page) {
  const picture = (await page.screenshot({ animations: "disabled" })).toString(
    "base64",
  );
  return page.evaluate(async (data) => {
    const image = new Image();
    image.src = `data:image/png;base64,${data}`;
    await image.decode();
    const context = document.createElement("canvas").getContext("2d")!;
    context.drawImage(image, -4, 2 - image.height);
    return String(context.getImageData(0, 0, 1, 1).data);
  }, picture);
}

test("You can tell at a glance whether a screenshot was added, removed or changed", async ({
  page,
}) => {
  await page.goto("/demo");
  const colours: Record<string, string> = {};
  for (const name of [
    "phone/birds",
    "phone/identify",
    "phone/compare",
    "phone/bird-of-the-day",
  ]) {
    const card = page.getByRole("region", { name, exact: true });
    await card.evaluate((e) => e.scrollIntoView());
    await expect(card).toBeInViewport({ ratio: 1 });
    await expect(card.getByText("Loading")).toHaveCount(0);
    colours[name] = await cornerColour(page);
  }
  expect(colours["phone/identify"]).toBe(colours["phone/birds"]);
  expect(new Set(Object.values(colours)).size).toBe(3);
});

test("The details always say how much changed", async ({ page }) => {
  await page.goto("/demo");
  await expect(shot(page, "phone/birds", "new")).toBeInViewport();
  await page.touchscreen.tap(200, 400);
  await expect(page.getByText(/^\d+% changed$/)).toBeInViewport();
  await swipeUp(page);
  await expect(page.getByText("2 of 12")).toBeInViewport();
  await expect(page.getByText(/^(\d+|Less than 1)% changed$/)).toBeInViewport();
});

import { expect, test, type Page } from "@playwright/test";
import { createAnimation } from "./animation.ts";
import { fingers } from "./fingers.ts";

// Chromium scrolls only once a finger has moved this many pixels.
const IGNORED = 15;

/**
 * A finger that shows as a circle. The circle doesn't listen to touches, as
 * the page hears of them late while it scrolls.
 */
async function visibleFinger(page: Page) {
  const touch = await fingers(page);
  const circle = await page.evaluateHandle(() => {
    const element = document.createElement("div");
    element.style.cssText = `
      position: fixed; z-index: 9; width: 56px; height: 56px;
      border: 3px solid #fff; border-radius: 50%; translate: -50% -50%;
      background: rgb(60 130 255 / 65%); box-shadow: 0 0 0 2px rgb(0 0 0 / 60%);
      pointer-events: none;`;
    element.hidden = true;
    document.body.append(element);
    return element;
  });
  const show = (x: number, y: number) =>
    circle.evaluate(
      (element, at) => {
        element.hidden = false;
        element.style.left = `${at.x}px`;
        element.style.top = `${at.y}px`;
      },
      { x, y },
    );
  return {
    async down(x: number, y: number) {
      await touch.down([x, y]);
      await show(x, y);
    },
    async move(x: number, y: number) {
      await touch.jump([x, y]);
      await show(x, y);
    },
    async up() {
      await touch.up();
      await circle.evaluate((element) => (element.hidden = true));
    },
  };
}

test("holding compares, and swiping goes to the next screenshot", async ({
  page,
}) => {
  await page.goto("/demo");
  const card = (name: string) =>
    page.getByRole("region", { name, exact: true });
  const old = page
    .getByRole("img", { name: "phone/birds, old version" })
    .last();
  await expect(card("phone/birds")).toHaveClass(/ready/);
  await expect(card("desktop/family-tree")).toHaveClass(/ready/);
  await page.evaluate(() => document.fonts.ready);
  await page.locator("#hint").evaluate((e) => e.remove());
  const finger = await visibleFinger(page);
  const animation = createAnimation(page);
  await animation.add(900);

  for (let holds = 0; holds < 2; holds++) {
    await finger.down(280, 560);
    await expect(old).toBeVisible();
    await animation.add(900);
    await finger.up();
    await expect(old).toBeHidden();
    await animation.add(700);
  }

  const top = () =>
    card("desktop/family-tree").evaluate((e) => e.getBoundingClientRect().top);
  const height = page.viewportSize()!.height;
  const start = 760;
  await finger.down(280, start);
  for (const y of [740, 700, 630, 540, 440, 340, 240, 140]) {
    await finger.move(280, y);
    // Wait until the screenshot has caught up, so that every run is the same.
    await expect.poll(top).toBe(height - (start - y - IGNORED));
    await animation.add(40);
  }
  await finger.up();
  await expect.poll(top).toBe(0);
  await animation.add(1500);

  await animation.expectToMatch("hold-and-swipe.webp");
});

import type { Page } from "@playwright/test";

type Point = [x: number, y: number];

/** Real touches, so that the browser scrolls and cancels as on a phone. */
export async function fingers(page: Page) {
  const session = await page.context().newCDPSession(page);
  const send = (type: "touchStart" | "touchMove" | "touchEnd", at: Point[]) =>
    session.send("Input.dispatchTouchEvent", {
      type,
      touchPoints: at.map(([x, y], id) => ({ x, y, id })),
    });
  return {
    down: (...at: Point[]) => send("touchStart", at),
    up: () => send("touchEnd", []),
    /** Moves every finger at once, without steps in between. */
    jump: (...to: Point[]) => send("touchMove", to),
    /** Moves every finger in a straight line, in small steps. */
    async move(from: Point[], to: Point[]) {
      for (let step = 1; step <= 10; step++) {
        const at = from.map(([x, y], i): Point => [
          x + ((to[i][0] - x) * step) / 10,
          y + ((to[i][1] - y) * step) / 10,
        ]);
        await send("touchMove", at);
        await page.waitForTimeout(8);
      }
    },
  };
}

export async function swipeUp(page: Page) {
  const touch = await fingers(page);
  const { width, height } = page.viewportSize()!;
  const from: [number, number] = [width / 2, height * 0.85];
  await touch.down(from);
  await touch.move([from], [[width / 2, height * 0.2]]);
  await touch.up();
}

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

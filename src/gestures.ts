import type { Point } from "./zoom.ts";

const HOLD_MS = 200;
const DOUBLE_TAP_MS = 250;
// A finger is never perfectly still.
const SLOP = 10;

export interface GestureHandlers {
  /** Whether a finger pans the screenshot instead of swiping to the next. */
  isZoomed(): boolean;
  tap(): void;
  doubleTap(at: Point): void;
  holdStart(at: Point): void;
  holdEnd(): void;
  /** One or two fingers moved; `factor` is how much they spread apart. */
  transform(from: Point, to: Point, factor: number): void;
}

const distance = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y);
const middle = (a: Point, b: Point) => ({
  x: (a.x + b.x) / 2,
  y: (a.y + b.y) / 2,
});

/**
 * Recognises taps, holds, pinches and pans on one screenshot. Swiping between
 * screenshots is left to the browser's own scrolling.
 */
export function listenForGestures(
  element: HTMLElement,
  handlers: GestureHandlers,
): void {
  const fingers = new Map<number, Point>();
  let start: Point = { x: 0, y: 0 };
  let moved = false;
  let holding = false;
  let holdTimer: number | undefined;
  let tapTimer: number | undefined;

  function endHold() {
    clearTimeout(holdTimer);
    if (holding) handlers.holdEnd();
    holding = false;
  }

  element.addEventListener("pointerdown", (event) => {
    if (event.button !== 0 || fingers.size === 2) return;
    const at = { x: event.clientX, y: event.clientY };
    fingers.set(event.pointerId, at);
    if (fingers.size === 2) {
      endHold();
      moved = true;
      return;
    }
    start = at;
    moved = false;
    holdTimer = window.setTimeout(() => {
      holding = true;
      handlers.holdStart(at);
    }, HOLD_MS);
  });

  // On the window, so that a finger may leave the screenshot it started on.
  window.addEventListener("pointermove", (event) => {
    const before = fingers.get(event.pointerId);
    if (!before) return;
    const now = { x: event.clientX, y: event.clientY };
    if (fingers.size === 1) {
      if (holding) return;
      if (!moved && distance(start, now) < SLOP) return;
      moved = true;
      clearTimeout(holdTimer);
      fingers.set(event.pointerId, now);
      if (handlers.isZoomed()) handlers.transform(before, now, 1);
      return;
    }
    const [other] = [...fingers].filter(([id]) => id !== event.pointerId);
    fingers.set(event.pointerId, now);
    handlers.transform(
      middle(before, other[1]),
      middle(now, other[1]),
      distance(now, other[1]) / Math.max(1, distance(before, other[1])),
    );
  });

  window.addEventListener("pointerup", (event) => {
    if (!fingers.delete(event.pointerId) || fingers.size > 0) return;
    const wasTap = !holding && !moved;
    endHold();
    if (!wasTap) return;
    if (tapTimer !== undefined) {
      clearTimeout(tapTimer);
      tapTimer = undefined;
      handlers.doubleTap(start);
      return;
    }
    tapTimer = window.setTimeout(() => {
      tapTimer = undefined;
      handlers.tap();
    }, DOUBLE_TAP_MS);
  });

  // The browser cancels a finger when it starts scrolling to the next one.
  window.addEventListener("pointercancel", (event) => {
    if (fingers.delete(event.pointerId)) endHold();
  });

  // Keeps the page still during a hold, a pinch or a pan.
  element.addEventListener(
    "touchmove",
    (event) => {
      const busy = holding || fingers.size > 1 || handlers.isZoomed();
      if (busy && event.cancelable) event.preventDefault();
    },
    { passive: false },
  );
  element.addEventListener("contextmenu", (event) => event.preventDefault());
}

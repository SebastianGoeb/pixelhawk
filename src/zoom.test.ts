import { expect, test } from "vitest";
import {
  doubleTapZoom,
  fittedSize,
  keepInside,
  MAX_ZOOM,
  zoomAround,
} from "./zoom.ts";

const space = { width: 400, height: 800 };
const fitted = { width: 400, height: 200 };

test("a screenshot is fitted to its space", () => {
  expect(fittedSize({ width: 1600, height: 800 }, space)).toEqual(fitted);
});

test.each([
  ["centres a whole screenshot", [0, 0, 1], [0, 300, 1]],
  ["centres only the direction with room", [-100, 0, 2], [-100, 200, 2]],
  ["leaves no gap on the left", [50, 200, 2], [0, 200, 2]],
  ["leaves no gap on the right", [-900, 200, 2], [-400, 200, 2]],
  ["never shrinks below the whole screenshot", [0, 0, 0.5], [0, 300, 1]],
  ["stops at the largest zoom", [0, 0, 99], [0, 0, MAX_ZOOM]],
])("%s", (_, [x, y, zoom], [toX, toY, toZoom]) => {
  expect(keepInside({ x, y, zoom }, fitted, space)).toEqual({
    x: toX,
    y: toY,
    zoom: toZoom,
  });
});

test("zooming keeps the point under the finger in place", () => {
  const view = zoomAround({ x: 0, y: 300, zoom: 1 }, 2, { x: 100, y: 400 });
  expect(view).toEqual({ x: -100, y: 200, zoom: 2 });
});

test("a pinch that also moves takes the screenshot along", () => {
  const from = { x: 100, y: 400 };
  const to = { x: 120, y: 390 };
  const view = zoomAround({ x: 0, y: 300, zoom: 1 }, 2, from, to);
  expect(view).toEqual({ x: -80, y: 190, zoom: 2 });
});

test.each([
  ["real size", { width: 1600, height: 800 }, 4],
  ["at least 2.5 times", { width: 400, height: 800 }, 2.5],
  ["at most the largest zoom", { width: 40000, height: 800 }, MAX_ZOOM],
])("double-tap zooms to %s", (_, image, zoom) => {
  expect(doubleTapZoom(image, space)).toBe(zoom);
});

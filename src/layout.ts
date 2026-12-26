export interface Size {
  width: number;
  height: number;
}

/** How the two versions of a screenshot share the screen. */
export type Layout = "stacked" | "side-by-side" | "single";

/** Space between the two versions, in CSS pixels. */
export const GAP = 4;

// A pair may be this much smaller than a single screenshot before showing one
// at a time wins. It allows for the gap between the two versions.
const WORTHWHILE = 0.95;

export function fitScale(image: Size, space: Size): number {
  return Math.min(space.width / image.width, space.height / image.height);
}

/** The space each version gets. */
export function cellSize(layout: Layout, screen: Size): Size {
  switch (layout) {
    case "stacked":
      return { width: screen.width, height: (screen.height - GAP) / 2 };
    case "side-by-side":
      return { width: (screen.width - GAP) / 2, height: screen.height };
    case "single":
      return screen;
  }
}

/** Shows both versions at once, unless that would make them smaller. */
export function chooseLayout(image: Size, screen: Size): Layout {
  const scale = (layout: Layout) => fitScale(image, cellSize(layout, screen));
  const pair =
    scale("stacked") >= scale("side-by-side") ? "stacked" : "side-by-side";
  return scale(pair) >= scale("single") * WORTHWHILE ? pair : "single";
}

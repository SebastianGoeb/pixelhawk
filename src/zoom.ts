import { fitScale, type Size } from "./layout.ts";

export interface Point {
  x: number;
  y: number;
}

/** Where a screenshot is drawn: its top left corner, and its zoom level. */
export interface View extends Point {
  /** 1 is the whole screenshot fitted into its space. */
  zoom: number;
}

export const MAX_ZOOM = 8;
const MIN_DOUBLE_TAP_ZOOM = 2.5;

export function fittedSize(image: Size, space: Size): Size {
  const scale = fitScale(image, space);
  return { width: image.width * scale, height: image.height * scale };
}

// Centres what is smaller than its space, and leaves no empty edge beside what
// is larger.
function settle(offset: number, length: number, space: number): number {
  if (length <= space) return (space - length) / 2;
  return Math.min(0, Math.max(space - length, offset));
}

export function keepInside(view: View, fitted: Size, space: Size): View {
  const zoom = Math.min(MAX_ZOOM, Math.max(1, view.zoom));
  return {
    zoom,
    x: settle(view.x, fitted.width * zoom, space.width),
    y: settle(view.y, fitted.height * zoom, space.height),
  };
}

/** Zooms so that whatever is under `from` ends up under `to`. */
export function zoomAround(
  view: View,
  zoom: number,
  from: Point,
  to: Point = from,
): View {
  const limited = Math.min(MAX_ZOOM, Math.max(1, zoom));
  const factor = limited / view.zoom;
  return {
    zoom: limited,
    x: to.x - (from.x - view.x) * factor,
    y: to.y - (from.y - view.y) * factor,
  };
}

/** Double-tap shows the screenshot's real size, or zooms further if small. */
export function doubleTapZoom(image: Size, space: Size): number {
  const realSize = 1 / fitScale(image, space);
  return Math.min(MAX_ZOOM, Math.max(MIN_DOUBLE_TAP_ZOOM, realSize));
}

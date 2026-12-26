import { findChanges, type Changes } from "./diff.ts";
import { GitHubError } from "./github.ts";
import { listenForGestures } from "./gestures.ts";
import { cellSize, chooseLayout, type Size } from "./layout.ts";
import {
  doubleTapZoom,
  fittedSize,
  keepInside,
  zoomAround,
  type Point,
  type View,
} from "./zoom.ts";

export type Version = "old" | "new";

/** A changed screenshot. One that was added or removed has only one version. */
export interface Change {
  name: string;
  old?: ImageSource;
  new?: ImageSource;
}

export type Kind = "added" | "removed" | "changed";

export function kindOf(change: Change): Kind {
  if (!change.old) return "added";
  if (!change.new) return "removed";
  return "changed";
}

export const describeKind = (change: Change) =>
  ({ added: "Added", removed: "Removed", changed: "Changed" })[kindOf(change)];

/** Fetches an image when it is needed, and resolves to its address. */
export type ImageSource = () => Promise<string>;

export interface Card {
  element: HTMLElement;
  change: Change;
  /** Fetches the images, unless that has happened or is under way. */
  load(): Promise<void>;
  /** Fits the screenshot to the screen again, for example after rotating. */
  layOut(): void;
  /**
   * Prepares the mask that dims what stayed the same. Resolves to the share
   * that changed, or to nothing if there is only one version.
   */
  compare(): Promise<number | undefined>;
}

interface Cell {
  element: HTMLElement;
  label: HTMLElement;
  /** What the cell shows while nobody holds it. */
  version: Version;
}

const other = (version: Version): Version =>
  version === "old" ? "new" : "old";

function create(tag: string, className: string, parent: HTMLElement) {
  const element = document.createElement(tag);
  element.className = className;
  parent.append(element);
  return element;
}

export function createCard(change: Change, onTap: () => void): Card {
  const element = document.createElement("section");
  element.className = "card";
  element.setAttribute("aria-label", change.name);

  const cells = (["old", "new"] as const).map((version): Cell => {
    const cell = create("div", "cell", element);
    for (const source of ["old", "new"] as const) {
      if (!change[source]) continue;
      const image = create("img", source, cell) as HTMLImageElement;
      image.alt = `${change.name}, ${source} version`;
      image.draggable = false;
    }
    const label = create("span", "label", cell);
    return { element: cell, label, version };
  });

  create("div", "frame", element).dataset.kind = kindOf(change);

  const images = [...element.querySelectorAll("img")];
  const message = create("p", "message", element);
  let loading: Promise<void> | undefined;
  const imageOf = (version: Version) =>
    element.querySelector<HTMLImageElement>(`img.${version}`);

  let size: Size = { width: 1, height: 1 };
  let space: Size = size;
  let view: View = { x: 0, y: 0, zoom: 1 };
  let changes: Changes | undefined;

  function draw() {
    const fitted = fittedSize(size, space);
    view = keepInside(view, fitted, space);
    element.classList.toggle("zoomed", view.zoom > 1);
    const scale = (fitted.width / size.width) * view.zoom;
    const bottom = view.y + fitted.height * view.zoom;
    element.style.setProperty("--image-bottom", `${bottom}px`);
    for (const layer of element.querySelectorAll<HTMLElement>("img, canvas")) {
      layer.style.transform = `translate(${view.x}px, ${view.y}px) scale(${scale})`;
    }
  }

  function show(cell: Cell, version: Version) {
    cell.element.dataset.shows = version;
    const exists = change[version] !== undefined;
    const title = version === "old" ? "Old" : "New";
    cell.label.textContent = exists ? title : `Not in the ${version} version`;
  }

  function layOut() {
    if (!element.classList.contains("ready")) return;
    const screen = {
      width: element.clientWidth,
      height: element.clientHeight,
    };
    const paired = kindOf(change) === "changed";
    const layout = paired ? chooseLayout(size, screen) : "single";
    element.dataset.layout = layout;
    space = cellSize(layout, screen);
    view = { x: 0, y: 0, zoom: 1 };
    // With one version on screen, that is the new one, or the only one.
    cells[0].element.hidden = layout === "single";
    cells[1].version = change.new === undefined ? "old" : "new";
    for (const cell of cells) show(cell, cell.version);
    draw();
  }

  // Both versions share one view, so a point is measured within its own cell.
  function inCell(point: Point): Point {
    const under = cells.find(({ element: cell }) => {
      const box = cell.getBoundingClientRect();
      return (
        !cell.hidden &&
        point.x >= box.left &&
        point.x <= box.right &&
        point.y >= box.top &&
        point.y <= box.bottom
      );
    });
    const box = (under ?? cells[1]).element.getBoundingClientRect();
    return { x: point.x - box.left, y: point.y - box.top };
  }

  listenForGestures(element, {
    isZoomed: () => view.zoom > 1,
    tap: onTap,
    doubleTap(at) {
      const zoom = view.zoom > 1 ? 1 : doubleTapZoom(size, space);
      view = zoomAround(view, zoom, inCell(at));
      draw();
    },
    holdStart(at) {
      const held = cells.find(({ element: cell }) =>
        cell.contains(document.elementFromPoint(at.x, at.y)),
      );
      if (!held) return;
      element.classList.add("holding");
      show(held, other(held.version));
    },
    holdEnd() {
      element.classList.remove("holding");
      for (const cell of cells) show(cell, cell.version);
    },
    transform(from, to, factor) {
      const origin = inCell(from);
      const target = {
        x: origin.x + to.x - from.x,
        y: origin.y + to.y - from.y,
      };
      view = zoomAround(view, view.zoom * factor, origin, target);
      draw();
    },
  });

  async function fetchImages() {
    message.textContent = "Loading…";
    await Promise.all(
      (["old", "new"] as const).map(async (version) => {
        const url = await change[version]?.();
        if (!url) return;
        const copies = element.querySelectorAll<HTMLImageElement>(
          `img.${version}`,
        );
        for (const image of copies) image.src = url;
        await Promise.all([...copies].map((image) => image.decode()));
      }),
    );
    // The larger of the two, so that neither version is cut off.
    size = {
      width: Math.max(...images.map((image) => image.naturalWidth)),
      height: Math.max(...images.map((image) => image.naturalHeight)),
    };
    message.remove();
    element.classList.add("ready");
    layOut();
  }

  function load() {
    loading ??= fetchImages().catch((error: unknown) => {
      // Coming back to this card tries again.
      loading = undefined;
      message.textContent =
        error instanceof GitHubError
          ? error.message
          : "This image can’t be shown.";
    });
    return loading;
  }

  async function compare() {
    await load();
    if (!element.classList.contains("ready")) return undefined;
    const before = imageOf("old");
    const after = imageOf("new");
    if (!before || !after) return undefined;
    if (!changes) {
      changes = findChanges(readPixels(before), readPixels(after));
      for (const cell of cells) cell.element.append(drawMask(changes));
      draw();
    }
    return changes.share;
  }

  return { element, change, load, layOut, compare };
}

function readPixels(image: HTMLImageElement) {
  const canvas = document.createElement("canvas");
  canvas.width = image.naturalWidth;
  canvas.height = image.naturalHeight;
  const context = canvas.getContext("2d", { willReadFrequently: true })!;
  context.drawImage(image, 0, 0);
  return context.getImageData(0, 0, canvas.width, canvas.height);
}

/** Darkens every block that stayed the same. */
function drawMask({ block, columns, rows, changed }: Changes) {
  const canvas = document.createElement("canvas");
  canvas.width = columns * block;
  canvas.height = rows * block;
  const context = canvas.getContext("2d")!;
  context.fillStyle = "rgb(0 0 0 / 75%)";
  changed.forEach((value, index) => {
    if (value) return;
    const column = index % columns;
    const row = Math.floor(index / columns);
    context.fillRect(column * block, row * block, block, block);
  });
  return canvas;
}

import { expect, test } from "vitest";
import { describeShare, findChanges } from "./diff.ts";

const COLOURS: Record<string, number[]> = {
  ".": [255, 255, 255, 255],
  ",": [250, 250, 250, 255], // looks the same as "."
  "#": [0, 0, 0, 255],
};

/** Reads a picture drawn with one character per pixel. */
function pixels(picture: string) {
  const rows = picture.trim().split(/\s+/);
  return {
    width: rows[0].length,
    height: rows.length,
    data: rows.flatMap((row) => [...row].flatMap((pixel) => COLOURS[pixel])),
  };
}

const blank = `
  ....
  ....
  ....
  ....`;

test.each([
  ["nothing", blank, blank, [0, 0, 0, 0]],
  [
    "a barely different shade",
    blank,
    `
    ,,,,
    ,,,,
    ,,,,
    ,,,,`,
    [0, 0, 0, 0],
  ],
  [
    "one pixel, bottom left",
    blank,
    `
    ....
    ....
    ....
    .#..`,
    [0, 0, 1, 0],
  ],
  [
    "a taller screenshot",
    `
    ....
    ....`,
    blank,
    [0, 0, 1, 1],
  ],
  [
    "a wider screenshot",
    `
    ..
    ..
    ..
    ..`,
    blank,
    [0, 1, 0, 1],
  ],
])("finds the changed blocks: %s", (_, before, after, changed) => {
  const changes = findChanges(pixels(before), pixels(after), 2);
  expect([...changes.changed]).toEqual(changed);
  expect(changes).toMatchObject({ columns: 2, rows: 2 });
});

test("a partly filled block at the edge counts", () => {
  const changes = findChanges(pixels("..."), pixels("..#"), 2);
  expect([...changes.changed]).toEqual([0, 1]);
  expect(changes.share).toBe(0.5);
});

test.each([
  [0, "No visible change"],
  [0.0001, "Less than 1% changed"],
  [0.01, "1% changed"],
  [0.999, "99% changed"],
  [1, "100% changed"],
])("describes a share of %d as %s", (share, text) => {
  expect(describeShare(share)).toBe(text);
});

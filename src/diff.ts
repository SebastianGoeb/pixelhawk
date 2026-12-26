export interface Pixels {
  width: number;
  height: number;
  /** Red, green, blue and alpha for each pixel, row by row. */
  data: ArrayLike<number>;
}

export interface Changes {
  /** The size of one block, in screenshot pixels. */
  block: number;
  columns: number;
  rows: number;
  /** One entry per block, row by row: 1 if anything in it changed. */
  changed: Uint8Array;
  /** The share of blocks that changed, from 0 to 1. */
  share: number;
}

// Blocks keep a one-pixel change big enough to spot on a phone.
export const BLOCK = 8;

// Below this summed difference of red, green and blue, a pixel looks the same.
const TOLERANCE = 24;

/** Finds which blocks of the new screenshot differ from the old one. */
export function findChanges(
  before: Pixels,
  after: Pixels,
  block = BLOCK,
): Changes {
  const columns = Math.ceil(after.width / block);
  const rows = Math.ceil(after.height / block);
  const changed = new Uint8Array(columns * rows);
  for (let y = 0; y < after.height; y++) {
    const row = Math.floor(y / block) * columns;
    for (let x = 0; x < after.width; x++) {
      const index = row + Math.floor(x / block);
      if (!changed[index] && differs(before, after, x, y)) changed[index] = 1;
    }
  }
  const count = changed.reduce((sum, value) => sum + value, 0);
  return { block, columns, rows, changed, share: count / changed.length };
}

function differs(before: Pixels, after: Pixels, x: number, y: number): boolean {
  if (x >= before.width || y >= before.height) return true;
  const i = (y * before.width + x) * 4;
  const j = (y * after.width + x) * 4;
  const difference =
    Math.abs(before.data[i] - after.data[j]) +
    Math.abs(before.data[i + 1] - after.data[j + 1]) +
    Math.abs(before.data[i + 2] - after.data[j + 2]);
  return difference > TOLERANCE;
}

/** Says how much changed, without rounding a small change down to nothing. */
export function describeShare(share: number): string {
  if (share === 0) return "No visible change";
  if (share < 0.01) return "Less than 1% changed";
  return `${Math.floor(share * 100)}% changed`;
}

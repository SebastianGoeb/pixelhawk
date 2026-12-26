import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { expect, test, type Page } from "@playwright/test";
import sharp from "sharp";
import { findChanges, type Pixels } from "../src/diff.ts";

// The same as for screenshots, in playwright.config.ts.
const MAX_DIFFERENT_PIXELS = 0.001;

/** An animation made of single frames, so that every run gives the same one. */
export function createAnimation(page: Page) {
  const frames: Buffer[] = [];
  const delay: number[] = [];

  const encode = () =>
    sharp(frames, { join: { animated: true } })
      .webp({ lossless: true, effort: 6, minSize: true, delay, loop: 0 })
      .toBuffer();

  return {
    /** Adds what is on screen now, shown for this many milliseconds. */
    async add(duration: number) {
      frames.push(await page.screenshot({ animations: "disabled" }));
      delay.push(duration);
    },

    /** Like `toHaveScreenshot`, including how the baseline is updated. */
    async expectToMatch(name: string) {
      const info = test.info();
      const baseline = info.snapshotPath(name);
      if (["all", "changed"].includes(info.config.updateSnapshots)) {
        writeFileSync(baseline, await encode());
        return;
      }
      expect(existsSync(baseline), `${baseline} exists`).toBe(true);
      const expected = readFileSync(baseline);
      const metadata = await sharp(expected).metadata();
      expect(metadata.delay, "how long each frame is shown").toEqual(delay);
      const errors = info.errors.length;
      for (const [index, frame] of frames.entries()) {
        const { share } = findChanges(
          await readPixels(expected, index),
          await readPixels(frame),
          1,
        );
        expect
          .soft(share, `share of different pixels in frame ${index + 1}`)
          .toBeLessThanOrEqual(MAX_DIFFERENT_PIXELS);
      }
      if (info.errors.length > errors) {
        const path = info.outputPath(name);
        writeFileSync(path, await encode());
        await info.attach(name, { path });
      }
    },
  };
}

async function readPixels(image: Buffer, page = 0): Promise<Pixels> {
  const { data, info } = await sharp(image, { page })
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });
  return { width: info.width, height: info.height, data };
}

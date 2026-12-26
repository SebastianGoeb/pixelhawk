import type { Change } from "./card.ts";

// Built into the page, so that it can read their pixels wherever it is hosted.
const files = import.meta.glob<string>("../demo/**/*.png", {
  eager: true,
  import: "default",
  query: "?inline",
});

function change(name: string): Change {
  return {
    name,
    old: files[`../demo/${name}.old.png`],
    new: files[`../demo/${name}.new.png`],
  };
}

/** Differences between the two editions of the demo app, large and small. */
export const demoChanges: Change[] = [
  change("phone/birds"),
  change("desktop/family-tree"),
  change("phone/birds-filtered"),
  change("tablet/map"),
  change("phone/compare"),
  change("desktop/log"),
  change("phone/bird"),
  change("phone/bird-full-page"),
  change("phone/log-form"),
  change("phone/bird-of-the-day"),
  change("phone/identify"),
  change("phone/about"),
];

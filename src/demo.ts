import type { Change } from "./card.ts";

const files = import.meta.glob<string>("../demo/**/*.png", {
  eager: true,
  import: "default",
  query: "?url",
});

function change(name: string): Change {
  const source = (version: string) => {
    const url = files[`../demo/${name}.${version}.png`];
    return url ? () => Promise.resolve(url) : undefined;
  };
  return { name, old: source("old"), new: source("new") };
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

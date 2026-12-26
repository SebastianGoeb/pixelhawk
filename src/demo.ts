import type { Change } from "./card.ts";

// Built into the page, so that it can read their pixels wherever it is hosted.
const files = import.meta.glob<string>("../demo/*.png", {
  eager: true,
  import: "default",
  query: "?inline",
});

function change(name: string): Change {
  const file = `../demo/${name.replace("/", "-")}`;
  return {
    name,
    old: files[`${file}.old.png`],
    new: files[`${file}.new.png`],
  };
}

/** Real changes from an app's pull requests, large and small. */
export const demoChanges: Change[] = [
  change("mobile/level-1"),
  change("desktop/compare"),
  change("mobile/settings-open"),
  change("tablet/zoom-25"),
  change("mobile/zoom-5"),
  change("desktop/settings-open"),
  change("mobile/filter-results"),
  change("desktop/word-popup"),
];

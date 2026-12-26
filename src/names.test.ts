import { expect, test } from "vitest";
import { shortNames } from "./names.ts";

test.each([
  [
    "shared folders",
    ["a/b/phone/x.png", "a/b/desktop/x.png"],
    ["phone/x", "desktop/x"],
  ],
  ["one image", ["a/b/x.old.png"], ["x.old"]],
  ["different depths", ["a/x.png", "a/b/y.png"], ["x", "b/y"]],
  ["nothing shared", ["a/x.png", "b/x.png"], ["a/x", "b/x"]],
  ["no images", [], []],
])("names are short but distinct: %s", (_, paths, names) => {
  expect(shortNames(paths)).toEqual(names);
});

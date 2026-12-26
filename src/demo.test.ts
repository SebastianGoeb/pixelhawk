import { readdirSync } from "node:fs";
import { expect, test } from "vitest";
import { demoChanges } from "./demo.ts";

test("the demo shows every screenshot of the demo app", () => {
  const files = readdirSync("demo", { recursive: true, encoding: "utf8" });
  const names = files
    .filter((file) => file.endsWith(".png"))
    .map((file) => file.replace(/\.(old|new)\.png$/, ""));
  expect(demoChanges.map((change) => change.name).sort()).toEqual(
    [...new Set(names)].sort(),
  );
});

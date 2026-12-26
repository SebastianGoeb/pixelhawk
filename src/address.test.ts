import { expect, test } from "vitest";
import { readAddress, readPasted } from "./address.ts";

const repo = { owner: "ada", name: "birds" };

test.each([
  ["/", { kind: "start" }],
  ["/demo", { kind: "demo" }],
  ["/ada", { kind: "unknown" }],
  ["/ada/birds", { kind: "repo", repo }],
  ["/ada/birds/pulls", { kind: "repo", repo }],
  ["/ada/birds/pull/12", { kind: "pull", repo, number: 12 }],
  ["/ada/birds/pull/12/files", { kind: "pull", repo, number: 12 }],
  ["/ada/birds/pull/new", { kind: "unknown" }],
  ["/ada/birds/pull", { kind: "unknown" }],
  ["/ada/birds/issues/3", { kind: "unknown" }],
])("the address %s opens the same page as on GitHub", (path, page) => {
  expect(readAddress(path)).toEqual(page);
});

test.each([
  ["https://github.com/ada/birds/pull/12", "/ada/birds/pull/12"],
  [" github.com/ada/birds/pull/12/files?w=1#diff ", "/ada/birds/pull/12"],
  ["ada/birds#12", "/ada/birds/pull/12"],
  ["https://www.github.com/ada/birds/", "/ada/birds"],
  ["ada/birds", "/ada/birds"],
  ["ada", undefined],
  ["", undefined],
  ["ada/birds/issues/3", undefined],
  ["https://example.com/ada/birds", undefined],
])("pasting %j leads to %s", (text, path) => {
  expect(readPasted(text)).toBe(path);
});

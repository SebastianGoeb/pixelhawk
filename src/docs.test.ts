import { existsSync, readdirSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { expect, test } from "vitest";

const pages = [
  "README.md",
  ...readdirSync("docs", { recursive: true, encoding: "utf8" })
    .filter((file) => file.endsWith(".md"))
    .map((file) => join("docs", file)),
];

const linksIn = (page: string) =>
  [...readFileSync(page, "utf8").matchAll(/(?:\]\(|src=")([^)"#]+)/g)]
    .map(([, link]) => link)
    .filter((link) => !link.startsWith("http"))
    .map((link) => join(dirname(page), link));

test.each(pages)("%s has no dead links", (page) => {
  expect(linksIn(page).filter((link) => !existsSync(link))).toEqual([]);
});

test("every tested screenshot is shown in the docs", () => {
  const shown = new Set(pages.flatMap(linksIn));
  const tested = readdirSync("docs/screenshots").map((file) =>
    join("docs/screenshots", file),
  );
  expect(tested.filter((file) => !shown.has(file))).toEqual([]);
});

test("every requirement is tested, or says that it isn't met yet", () => {
  const page = readFileSync("docs/requirements.md", "utf8");
  const tests = readFileSync("e2e/requirements.e2e.ts", "utf8");
  const requirements = [...page.matchAll(/^- \*\*(.+)\.\*\*(.*)$/gm)];
  const met = requirements
    .filter(([, , rest]) => !rest.includes("Not yet"))
    .map(([, name]) => name);
  const tested = [...tests.matchAll(/^test\("(.+?)"/gm)].map(
    ([, name]) => name,
  );
  expect(tested.sort()).toEqual(met.sort());
});

import { expect, test, type Browser, type Page } from "@playwright/test";

const devices = {
  phone: { viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 },
  tablet: { viewport: { width: 820, height: 1180 } },
  desktop: { viewport: { width: 1280, height: 800 } },
};
type Device = keyof typeof devices;
type Edition = "old" | "new";

async function open(
  browser: Browser,
  route: string,
  edition: Edition = "new",
  device: Device = "phone",
) {
  const context = await browser.newContext(devices[device]);
  const page = await context.newPage();
  await page.goto(`/?edition=${edition}#/${route}`);
  await page.evaluate(() => document.fonts.ready);
  return page;
}

const heading = (page: Page, name: string) =>
  page.getByRole("heading", { name, exact: true });

interface Screen {
  device: Device;
  name: string;
  route: string;
  /** What each edition says. An edition left out doesn't have the screen. */
  says: Partial<Record<Edition, string>>;
  act?: (page: Page) => Promise<void>;
  fullPage?: boolean;
}

// One entry for each screenshot that Pixelhawk's demo compares.
const screens: Screen[] = [
  {
    device: "phone",
    name: "birds",
    route: "birds",
    says: { old: "Bird of the day", new: "Compare two" },
  },
  {
    device: "phone",
    name: "birds-filtered",
    route: "birds",
    says: { old: "Barn owl", new: "Night birds" },
    act: (page) => page.getByRole("button", { name: "Owls" }).click(),
  },
  {
    device: "phone",
    name: "bird",
    route: "birds/peregrine",
    says: { old: "74–102 cm", new: "74–120 cm" },
  },
  {
    device: "phone",
    name: "bird-full-page",
    route: "birds/kingfisher",
    says: { old: "Alcedinidae", new: "Similar birds" },
    fullPage: true,
  },
  {
    device: "phone",
    name: "compare",
    route: "compare",
    says: { new: "Falcon or hawk?" },
  },
  {
    device: "phone",
    name: "bird-of-the-day",
    route: "today",
    says: { old: "Bird of the day" },
  },
  {
    device: "phone",
    name: "about",
    route: "about",
    says: { old: "Made for testing", new: "Made for testing" },
  },
  {
    device: "desktop",
    name: "family-tree",
    route: "tree",
    says: { old: "Falcons sit with the hawks", new: "next to parrots" },
    fullPage: true,
  },
  {
    device: "phone",
    name: "identify",
    route: "identify",
    says: { old: "7 birds left", new: "7 birds left" },
    act: (page) => page.getByRole("button", { name: "Like a pigeon" }).click(),
  },
  {
    device: "desktop",
    name: "log",
    route: "log",
    says: { old: "5 species", new: "4 species" },
  },
  {
    device: "phone",
    name: "log-form",
    route: "log/new",
    says: { old: "Place", new: "the nearest village" },
  },
  {
    device: "tablet",
    name: "map",
    route: "map/lake",
    says: { old: "Heron Lake", new: "Owl Wood" },
  },
];

for (const { device, name, route, says, act, fullPage } of screens) {
  for (const [edition, text] of Object.entries(says)) {
    test(`${device}/${name}, ${edition} edition`, async ({ browser }) => {
      const page = await open(browser, route, edition as Edition, device);
      await act?.(page);
      await expect(page.getByText(text).first()).toBeVisible();
      // A window as tall as the page keeps the menu at its bottom edge.
      if (fullPage) {
        const height = await page.evaluate(
          () => document.documentElement.scrollHeight,
        );
        const { width } = devices[device].viewport;
        await page.setViewportSize({ width, height });
      }
      await expect(page).toHaveScreenshot([device, `${name}.${edition}.png`], {
        scale: "device",
      });
    });
  }
}

test("searching narrows the birds down by name or Latin name", async ({
  browser,
}) => {
  const page = await open(browser, "birds");
  const search = page.getByRole("searchbox", { name: "Search birds" });
  const cards = page.locator(".card strong");
  await expect(cards).toHaveCount(20);
  await search.fill("TIT");
  await expect(cards).toHaveText(["Blue tit", "Great tit"]);
  await search.fill("corvus");
  await expect(cards).toHaveText(["Common raven"]);
  await search.fill("dodo");
  await expect(page.getByText("No birds match")).toBeVisible();
});

test("a filter keeps what was searched for", async ({ browser }) => {
  const page = await open(browser, "birds");
  await page.getByRole("searchbox").fill("owl");
  await page.getByRole("button", { name: "Night birds" }).click();
  await expect(page.locator(".card strong")).toHaveText([
    "Barn owl",
    "Tawny owl",
  ]);
  await expect(page.getByRole("searchbox")).toHaveValue("owl");
});

test("a bird in the family tree leads to its page", async ({ browser }) => {
  const page = await open(browser, "tree", "new", "desktop");
  await page.getByRole("link", { name: "Barn owl" }).click();
  await expect(heading(page, "Barn owl")).toBeVisible();
});

test("answering the questions finds the bird, and starts again", async ({
  browser,
}) => {
  const page = await open(browser, "identify");
  await page.getByRole("button", { name: "Like a sparrow" }).click();
  await page.getByRole("button", { name: "On or near water" }).click();
  await expect(page.getByText("It could be one of 1 bird.")).toBeVisible();
  await expect(page.locator(".card strong")).toHaveText(["Common kingfisher"]);
  await page.getByRole("button", { name: "Start again" }).click();
  await expect(heading(page, "How big was it?")).toBeVisible();
  await expect(page.getByText("20 birds left")).toBeVisible();
});

test("answers that fit no bird say so", async ({ browser }) => {
  const page = await open(browser, "identify");
  await page.getByRole("button", { name: "Bigger than that" }).click();
  await page.getByRole("button", { name: "In town" }).click();
  await expect(page.getByText("No bird in this guide fits")).toBeVisible();
});

test("a saved sighting comes first in the log, exactly as typed", async ({
  browser,
}) => {
  const page = await open(browser, "log");
  await page.getByRole("link", { name: "Add a sighting" }).click();
  await page.getByLabel("Bird").selectOption("Barn owl");
  await page.getByLabel(/^Place/).fill("Old <b>barn</b>");
  await page.getByLabel("Date").fill("2026-05-18");
  await page.getByLabel("How many").fill("2");
  await page.getByLabel("Notes").fill("Hissed at us");
  await page.getByRole("button", { name: "Save" }).click();
  await expect(page.getByText("5 species in 6 sightings")).toBeVisible();
  const first = page.getByRole("listitem").first();
  await expect(first).toContainText("Barn owl");
  await expect(first).toContainText("× 2");
  await expect(first).toContainText("Old <b>barn</b>");
  await expect(first).toContainText("Hissed at us");
});

test("a sighting without a bird or a real date is not saved", async ({
  browser,
}) => {
  const page = await open(browser, "log/new");
  await page.getByLabel(/^Place/).fill("Barn");
  await page.getByLabel("Date").fill("yesterday");
  await page.getByRole("button", { name: "Save" }).click();
  await expect(heading(page, "Add a sighting")).toBeVisible();
  await expect(page.getByLabel("Date")).toHaveJSProperty(
    "validity.valid",
    false,
  );
});

test("tapping an aviary on the map shows its birds", async ({ browser }) => {
  const page = await open(browser, "map");
  await expect(page.getByText("Tap an aviary")).toBeVisible();
  await page.getByRole("link", { name: "Owl Wood" }).click();
  await expect(page.locator(".card strong")).toHaveText([
    "Barn owl",
    "Tawny owl",
    "Snowy owl",
  ]);
});

test("an unknown address says so", async ({ browser }) => {
  const page = await open(browser, "dragons");
  await page.getByRole("link", { name: "See all birds" }).click();
  await expect(heading(page, "Birds")).toBeVisible();
});

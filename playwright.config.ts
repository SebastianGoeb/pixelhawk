import { defineConfig } from "@playwright/test";

const phone = { isMobile: true, hasTouch: true };

export default defineConfig({
  testDir: "e2e",
  testMatch: "**/*.e2e.ts",
  fullyParallel: true,
  snapshotPathTemplate: "docs/screenshots/{arg}{ext}",
  reporter: [["list"], ["html", { open: "never" }]],
  expect: {
    toHaveScreenshot: { animations: "disabled", maxDiffPixelRatio: 0.001 },
  },
  use: {
    baseURL: "http://localhost:4173",
    launchOptions: {
      // Reduce differences in text rendering between machines.
      args: [
        "--font-render-hinting=none",
        "--disable-lcd-text",
        "--disable-gpu",
        "--force-color-profile=srgb",
      ],
    },
    ...phone,
    viewport: { width: 390, height: 844 },
  },
  webServer: {
    command: "npm run build && npx vite preview --port 4173 --strictPort",
    url: "http://localhost:4173/",
    // A server left running could be serving an old build.
    reuseExistingServer: false,
  },
});

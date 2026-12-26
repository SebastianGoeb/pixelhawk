import { defineConfig } from "@playwright/test";

export default defineConfig({
  testDir: "e2e",
  fullyParallel: true,
  reporter: [["list"], ["html", { open: "never" }]],
  expect: {
    toHaveScreenshot: { animations: "disabled", maxDiffPixelRatio: 0.001 },
  },
  use: {
    launchOptions: {
      // Reduce differences in text rendering between machines.
      args: [
        "--font-render-hinting=none",
        "--disable-lcd-text",
        "--disable-gpu",
        "--force-color-profile=srgb",
      ],
    },
  },
  projects: [
    {
      // The demo app, whose screenshots are what Pixelhawk's demo compares.
      name: "field-guide",
      testMatch: "field-guide.e2e.ts",
      snapshotPathTemplate: "demo/{arg}{ext}",
      use: { baseURL: "http://localhost:4174" },
    },
    {
      name: "pixelhawk",
      testMatch: ["requirements.e2e.ts", "review.e2e.ts", "open.e2e.ts"],
      snapshotPathTemplate: "docs/screenshots/{arg}{ext}",
      use: {
        baseURL: "http://localhost:4173",
        isMobile: true,
        hasTouch: true,
        viewport: { width: 390, height: 844 },
      },
    },
  ],
  // A server left running could be serving an old build, so don't reuse one.
  webServer: [
    {
      command: "npm run build && npx vite preview --port 4173 --strictPort",
      url: "http://localhost:4173/",
      // As if registered with GitHub. The tests stand in for the server part.
      env: { VITE_GITHUB_CLIENT_ID: "test", VITE_GITHUB_APP: "pixelhawk" },
      reuseExistingServer: false,
    },
    {
      command:
        "npm run build:demo-app && npx vite preview demo-app --port 4174 --strictPort",
      url: "http://localhost:4174/",
      reuseExistingServer: false,
    },
  ],
});

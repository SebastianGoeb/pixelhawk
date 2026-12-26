import { defineConfig } from "vitest/config";

export default defineConfig({
  // Relative, so that the build works in any folder of any host.
  base: "./",
  test: {
    include: ["src/**/*.test.ts"],
    coverage: {
      // The rest needs a real browser and is tested in e2e/.
      include: ["src/layout.ts", "src/zoom.ts", "src/diff.ts"],
      thresholds: {
        lines: 100,
        branches: 100,
        functions: 100,
        statements: 100,
      },
    },
  },
});

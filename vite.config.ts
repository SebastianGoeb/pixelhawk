import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    include: ["src/**/*.test.ts"],
    coverage: {
      // The rest needs a real browser and is tested in e2e/.
      include: [
        "api/session.ts",
        "src/address.ts",
        "src/diff.ts",
        "src/github.ts",
        "src/layout.ts",
        "src/names.ts",
        "src/zoom.ts",
      ],
      thresholds: {
        lines: 100,
        branches: 100,
        functions: 100,
        statements: 100,
      },
    },
  },
});

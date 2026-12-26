import { expect, test } from "vitest";
import { chooseLayout } from "./layout.ts";

const phone = { width: 390, height: 844 };
const rotatedPhone = { width: 844, height: 390 };
const monitor = { width: 1920, height: 1080 };

const phoneShot = { width: 390, height: 844 };
const tabletShot = { width: 820, height: 1180 };
const desktopShot = { width: 1280, height: 800 };
const bannerShot = { width: 1200, height: 100 };

test.each([
  // screenshot, name, screen, name, layout
  [phoneShot, "phone", phone, "phone", "single"],
  [tabletShot, "tablet", phone, "phone", "single"],
  [desktopShot, "desktop", phone, "phone", "stacked"],
  [bannerShot, "banner", phone, "phone", "stacked"],
  [phoneShot, "phone", rotatedPhone, "rotated phone", "side-by-side"],
  [tabletShot, "tablet", rotatedPhone, "rotated phone", "side-by-side"],
  [desktopShot, "desktop", rotatedPhone, "rotated phone", "single"],
  [bannerShot, "banner", rotatedPhone, "rotated phone", "stacked"],
  [phoneShot, "phone", monitor, "monitor", "side-by-side"],
  [desktopShot, "desktop", monitor, "monitor", "single"],
] as const)("%o (%s) on %o (%s) is %s", (shot, _, screen, __, layout) => {
  expect(chooseLayout(shot, screen)).toBe(layout);
});

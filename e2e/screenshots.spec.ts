import { test, type Page } from "@playwright/test";
import { COLLECTOR_PIN, DASHBOARD_PASSWORD } from "../playwright.config";

// Saves each screen in both languages at desktop and phone size for visual review.
const SIZES = [
  { name: "desktop", width: 1280, height: 900 },
  { name: "phone", width: 390, height: 844 },
];

async function shoot(page: Page, file: string) {
  await page.screenshot({ path: `test-results/screenshots/${file}.png`, fullPage: true });
}

for (const lang of ["en", "ms"] as const) {
  for (const size of SIZES) {
    test(`screenshots ${lang} ${size.name}`, async ({ page, context, baseURL }) => {
      await context.addCookies([{ name: "cw-lang", value: lang, url: baseURL! }]);
      await page.setViewportSize({ width: size.width, height: size.height });
      const tag = `${lang}-${size.name}`;

      await page.goto("/");
      await shoot(page, `1-home-${tag}`);

      await page.goto("/checkin");
      await shoot(page, `2-checkin-pin-${tag}`);
      await page.locator('input[name="pin"]').fill(COLLECTOR_PIN);
      await page.locator('form button[type="submit"]').last().click();
      await page.locator('input[name="pin"]').waitFor({ state: "detached" });
      await page.evaluate(() => window.localStorage.removeItem("cw-collector"));
      await page.reload();
      await shoot(page, `2-checkin-names-${tag}`);
      await page.getByRole("button", { name: "Jun Liang" }).click();
      await shoot(page, `3-checkin-floors-${tag}`);

      await page.goto("/dashboard");
      await shoot(page, `4-dashboard-login-${tag}`);
      await page.locator('input[name="password"]').fill(DASHBOARD_PASSWORD);
      await page.locator('form button[type="submit"]').last().click();
      await page.waitForURL("**/dashboard");
      await page.locator(".stats").waitFor();
      await shoot(page, `5-dashboard-${tag}`);
    });
  }
}

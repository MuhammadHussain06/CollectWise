import { expect, test, type Page } from "@playwright/test";
import { COLLECTOR_PIN, DASHBOARD_PASSWORD } from "../playwright.config";

async function enterPin(page: Page, pin = COLLECTOR_PIN) {
  await page.goto("/checkin");
  await page.getByLabel("Collector PIN").fill(pin);
  await page.getByRole("button", { name: "Continue" }).click();
}

async function signIn(page: Page, password = DASHBOARD_PASSWORD) {
  await page.goto("/dashboard");
  await page.getByLabel("Dashboard password").fill(password);
  await page.getByRole("button", { name: "Sign in" }).click();
}

test.describe.serial("CollectWise", () => {
  test("home page offers both roles and switches language", async ({ page }) => {
    await page.goto("/");
    await expect(page.getByRole("heading", { name: "Waste collection, Block 2" })).toBeVisible();
    await expect(page.getByRole("link", { name: /I am a collector/ })).toBeVisible();
    await expect(page.getByRole("link", { name: /I am from the JMB/ })).toBeVisible();

    await page.getByRole("button", { name: "Bahasa Melayu" }).click();
    await expect(page.getByRole("heading", { name: "Kutipan sampah, Blok 2" })).toBeVisible();
    await page.getByRole("link", { name: /Saya pengutip sampah/ }).click();
    await expect(page.getByRole("heading", { name: "Masukkan PIN pengutip" })).toBeVisible();

    await page.getByRole("button", { name: "English" }).click();
    await expect(page.getByRole("heading", { name: "Enter the collector PIN" })).toBeVisible();
  });

  test("check-in rejects a wrong PIN", async ({ page }) => {
    await enterPin(page, "000000");
    await expect(page.getByText("That PIN is not correct. Try again.")).toBeVisible();
    await expect(page.getByRole("button", { name: "Jun Liang" })).toHaveCount(0);
  });

  test("collector marks a floor, undoes it, then marks it again", async ({ page }) => {
    await enterPin(page);
    await page.getByRole("button", { name: "Jun Liang" }).click();
    await expect(page.getByText("0 of 5 floors collected")).toBeVisible();

    const floor = page.getByRole("button", { name: /Demo Floor 2/ });
    await floor.click();
    await expect(page.getByText("Demo Floor 2 is marked as collected.")).toBeVisible();
    await page.getByRole("button", { name: /Undo/ }).click();
    await expect(page.getByText("Undone. Demo Floor 2 is back to not collected.")).toBeVisible();
    await expect(floor).toContainText("Not collected yet");

    await floor.click();
    await expect(floor).toContainText("Collected at");
    await page.reload();
    await expect(page.getByText("1 of 5 floors collected")).toBeVisible();
    await expect(page.getByRole("button", { name: /Demo Floor 2/ })).toBeDisabled();
  });

  test("dashboard rejects a wrong password", async ({ page }) => {
    await signIn(page, "wrong-password");
    await expect(page.getByText("That password is not correct. Try again.")).toBeVisible();
  });

  test("dashboard shows today's progress and handles reports and schedules", async ({ page }) => {
    await signIn(page);
    await expect(page.getByRole("heading", { name: "JMB dashboard" })).toBeVisible();

    const overviewToday = page.getByRole("region", { name: "Today's floors" });
    await expect(overviewToday.getByRole("row", { name: /Demo Floor 2/ })).toContainText("Collected at");
    await expect(overviewToday.getByRole("row", { name: /Demo Floor 3/ })).toContainText("Not collected yet");
    await expect(overviewToday.getByRole("button", { name: "Mark as not collected" })).toHaveCount(0);

    const reports = page.getByRole("region", { name: "Missed collection reports" });
    await expect(reports.getByRole("listitem")).toHaveCount(3);
    await reports.getByRole("listitem").first().getByRole("button", { name: "Mark as resolved" }).click();
    await expect(reports.getByText("Report marked as resolved.")).toBeVisible();
    await expect(reports.getByRole("listitem")).toHaveCount(2);

    const sections = page.getByRole("navigation", { name: "Dashboard sections" });
    await sections.getByRole("link", { name: "Collections" }).click();
    await expect(sections.getByRole("link", { name: "Collections" })).toHaveAttribute("aria-current", "page");
    const today = page.getByRole("region", { name: "Today's floors" });
    const schedule = page.getByRole("region", { name: "Collection schedule" });
    const addForm = schedule.locator("form").last();
    await addForm.getByLabel("Floor").selectOption({ label: "Demo Floor 4" });
    await addForm.getByLabel("Start time: Hour").selectOption("8");
    await addForm.getByLabel("Start time: Minute").selectOption("00");
    await addForm.getByLabel("Start time: AM/PM").selectOption("pm");
    await addForm.getByRole("button", { name: "Add a collection" }).click();
    await expect(addForm.getByText("Saved.")).toBeVisible();

    page.once("dialog", (dialog) => dialog.accept());
    await today.getByRole("row", { name: /Demo Floor 2/ }).getByRole("button", { name: "Mark as not collected" }).click();
    await expect(today.getByRole("row", { name: /Demo Floor 2/ })).toContainText("Not collected yet");

    await page.getByRole("button", { name: "Sign out" }).click();
    await expect(page.getByLabel("Dashboard password")).toBeVisible();
  });

  test("JMB adds a collector who then appears on check-in", async ({ page }) => {
    await signIn(page);
    await page.getByRole("navigation", { name: "Dashboard sections" }).getByRole("link", { name: "People" }).click();
    const people = page.getByRole("region", { name: "Residents and collectors" });
    await expect(people.getByText("+60123456777")).toBeVisible();

    const addCollector = people.locator("details").filter({ has: page.locator("summary", { hasText: "Add collector" }) });
    await addCollector.locator("summary").click();
    await addCollector.getByLabel("Name", { exact: true }).fill("Siti Aminah");
    await addCollector.getByRole("button", { name: "Add collector" }).click();
    await expect(people.getByText("Siti Aminah")).toBeVisible();

    await enterPin(page);
    await expect(page.getByRole("button", { name: "Siti Aminah" })).toBeVisible();
  });

  test("JMB SMS page holds manual and automatic SMS", async ({ page }) => {
    await signIn(page);
    await page.getByRole("navigation", { name: "Dashboard sections" }).getByRole("link", { name: "SMS" }).click();
    await expect(page.getByRole("heading", { name: "Automatic SMS" })).toBeVisible();
    await expect(page.getByRole("button", { name: "Send SMS" })).toBeVisible();
  });

  test("a visitor replies on the resident demo and the JMB sees and clears it", async ({ page }) => {
    await page.goto("/try");
    await expect(page.getByRole("heading", { name: "Try it as a resident" })).toBeVisible();
    await page.getByLabel("Your reply").fill("Floor 1 bins still full");
    await page.getByRole("button", { name: "Send" }).click();
    await expect(page.getByText("Sent. The JMB now sees your reply as a missed-collection report.")).toBeVisible();

    await signIn(page);
    const reports = page.getByRole("region", { name: "Missed collection reports" });
    const demo = reports.getByRole("listitem").filter({ hasText: "Floor 1 bins still full" });
    await expect(demo).toContainText("Demo");
    page.once("dialog", (dialog) => dialog.accept());
    await reports.getByRole("button", { name: "Clear demo reports" }).click();
    await expect(reports.getByText("Floor 1 bins still full")).toHaveCount(0);
  });

  test("dashboard sub-pages require sign-in", async ({ page }) => {
    for (const path of ["/dashboard/collections", "/dashboard/people", "/dashboard/sms"]) {
      await page.goto(path);
      await expect(page).toHaveURL(/\/dashboard\?login=required/);
      await expect(page.getByRole("heading", { name: "Sign in" })).toBeVisible();
    }
  });

  test("dashboard data requires sign-in", async ({ page }) => {
    await page.goto("/dashboard");
    await expect(page.getByRole("heading", { name: "Sign in" })).toBeVisible();
    await expect(page.getByText("Today's floors")).toHaveCount(0);
  });

  test("API endpoints reject unauthenticated calls", async ({ request }) => {
    expect((await request.post("/api/sms/incoming", { data: { webhookEvent: "MESSAGE_RECEIVED" } })).status()).toBe(401);
    expect((await request.get("/api/cron/alerts")).status()).toBe(401);
  });

  test("pages send security headers", async ({ request }) => {
    const headers = (await request.get("/")).headers();
    expect(headers["content-security-policy"]).toContain("frame-ancestors 'none'");
    expect(headers["x-frame-options"]).toBe("DENY");
    expect(headers["x-content-type-options"]).toBe("nosniff");
    expect(headers["x-powered-by"]).toBeUndefined();
  });

  test("unknown pages return 404", async ({ page }) => {
    const response = await page.goto("/does-not-exist");
    expect(response?.status()).toBe(404);
    await expect(page.getByRole("heading", { name: "Page not found" })).toBeVisible();
  });

  test("serves an installable app manifest", async ({ request }) => {
    const manifest = await (await request.get("/manifest.webmanifest")).json();
    expect(manifest).toMatchObject({ name: "CollectWise", display: "standalone", start_url: "/" });
  });
});

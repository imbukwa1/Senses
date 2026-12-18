import { expect, test } from "@playwright/test";

import { loginViaUi } from "./helpers/auth";
import type { E2EUser } from "./helpers/users";

const executiveUser: E2EUser | null = process.env.E2E_EXECUTIVE_EMAIL && process.env.E2E_PASSWORD
  ? { email: process.env.E2E_EXECUTIVE_EMAIL, password: process.env.E2E_PASSWORD }
  : null;
const nonExecutiveUser: E2EUser | null = process.env.E2E_NON_EXECUTIVE_EMAIL && process.env.E2E_PASSWORD
  ? { email: process.env.E2E_NON_EXECUTIVE_EMAIL, password: process.env.E2E_PASSWORD }
  : null;

test.describe("Executive Management", () => {
  test.beforeEach(async ({}, testInfo) => {
    testInfo.skip(!executiveUser, "Set E2E_EXECUTIVE_EMAIL and E2E_PASSWORD against a migrated local senses_test database.");
  });

  test("loads overview, filters, exports, and captures desktop/mobile screenshots", async ({ page }) => {
    await loginViaUi(page, executiveUser!);
    await page.goto("/executive/overview");
    await expect(page.getByRole("heading", { name: "Executive Portfolio Dashboard" })).toBeVisible();
    await expect(page.getByTestId("export-executive-pdf")).toBeEnabled();
    await page.screenshot({ path: "e2e-artifacts/executive-overview-desktop.png", fullPage: true });

    await page.getByLabel("Portfolio").selectOption("active");
    await expect(page.getByText("Global Filters")).toBeVisible();
    await page.getByTestId("export-executive-pdf").evaluate(() => { window.print = () => undefined; });
    await page.getByTestId("export-executive-pdf").click();

    await page.goto("/executive/portfolio");
    await expect(page.getByRole("heading", { name: "Project Portfolio" })).toBeVisible();
    await page.screenshot({ path: "e2e-artifacts/executive-portfolio-desktop.png", fullPage: true });
    await page.getByPlaceholder("Search projects").fill("PRJ-");
    await page.getByLabel("Sort by").selectOption("actual_spend");
    await page.getByLabel("Sort order").selectOption("desc");

    await page.setViewportSize({ width: 390, height: 844 });
    await page.screenshot({ path: "e2e-artifacts/executive-overview-mobile.png", fullPage: true });
  });

  test("opens the read-only project management overview and operational workspace link", async ({ page }) => {
    await loginViaUi(page, executiveUser!);
    await page.goto("/executive/portfolio");
    const projectLink = page.locator("a[href^='/executive/portfolio/']").first();
    await expect(projectLink).toBeVisible();
    await projectLink.click();
    await expect(page.getByRole("heading", { name: "Project Management Overview" })).toBeVisible();
    await expect(page.getByRole("link", { name: "Open Operational Workspace" })).toHaveAttribute("href", /^\/projects\//);
  });

  test("denies a non-executive user", async ({ page }, testInfo) => {
    testInfo.skip(!nonExecutiveUser, "Set E2E_NON_EXECUTIVE_EMAIL and E2E_PASSWORD against a migrated local senses_test database.");
    await loginViaUi(page, nonExecutiveUser!);
    await page.goto("/executive/overview");
    await expect(page.getByText("Executive access required")).toBeVisible();
  });
});

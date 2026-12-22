import { expect, test } from "@playwright/test";
// EDIT labels and paths to match your frontend. Use a test account only.
test("student logs in and sees dashboard", async ({ page }) => {
  await page.goto("/login");
  await page.getByLabel("Email").fill(process.env.E2E_EMAIL!);
  await page.getByLabel("Password").fill(process.env.E2E_PASSWORD!);
  await page.getByRole("button", { name: /log ?in/i }).click();
  await expect(page).toHaveURL(/dashboard/);
});

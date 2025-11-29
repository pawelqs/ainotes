import { test, expect } from "@playwright/test";
import { LoginPage } from "./pages/login.page";

test.describe("Authentication", () => {
  test("should display login page correctly", async ({ page }) => {
    const loginPage = new LoginPage(page);
    await loginPage.goto();

    await expect(loginPage.emailInput).toBeVisible();
    await expect(loginPage.passwordInput).toBeVisible();
    await expect(loginPage.submitButton).toBeVisible();
  });

  test("should show error for invalid credentials", async ({ page }) => {
    const loginPage = new LoginPage(page);
    await loginPage.goto();

    await loginPage.login("invalid@example.com", "wrongpassword");

    // Wait for error message to appear after API response
    await expect(loginPage.errorMessage).toBeVisible({ timeout: 10000 });
  });

  test("should redirect unauthenticated users from protected routes", async ({ page }) => {
    await page.goto("/notes");

    // Should be redirected to login
    await expect(page).toHaveURL(/\/login/);
  });

  test("should have link to register page", async ({ page }) => {
    const loginPage = new LoginPage(page);
    await loginPage.goto();

    await expect(loginPage.registerLink).toBeVisible();
    await loginPage.registerLink.click();

    await expect(page).toHaveURL(/\/register/);
  });
});


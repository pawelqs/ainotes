import { test, expect } from "@playwright/test";
import { LoginPage } from "./pages/login.page";

const TEST_USER = {
  email: process.env.E2E_USERNAME ?? "",
  password: process.env.E2E_PASSWORD ?? "",
  id: process.env.E2E_USERNAME_ID ?? "",
};

test.describe("Authentication", () => {
  test.describe("Login Page", () => {
    test("should display login page correctly", async ({ page }) => {
      const loginPage = new LoginPage(page);
      await loginPage.goto();

      await expect(loginPage.emailInput).toBeVisible();
      await expect(loginPage.passwordInput).toBeVisible();
      await expect(loginPage.submitButton).toBeVisible();
      await expect(loginPage.registerLink).toBeVisible();
    });

    test("should show validation error for empty email", async ({ page }) => {
      const loginPage = new LoginPage(page);
      await loginPage.goto();

      // Leave email empty, fill password
      await loginPage.passwordInput.fill("password123");
      await loginPage.submitButton.click();

      await expect(loginPage.emailError).toBeVisible();
    });

    test("should show validation error for short password", async ({ page }) => {
      const loginPage = new LoginPage(page);
      await loginPage.goto();

      await loginPage.emailInput.fill("test@example.com");
      await loginPage.passwordInput.fill("12345");
      await loginPage.submitButton.click();

      await expect(loginPage.passwordError).toBeVisible();
      await expect(loginPage.passwordError).toHaveText(/co najmniej 6 znaków/i);
    });

    test("should show error for invalid credentials", async ({ page }) => {
      const loginPage = new LoginPage(page);
      await loginPage.goto();

      await loginPage.login("invalid@example.com", "wrongpassword");

      await expect(loginPage.errorMessage).toBeVisible({ timeout: 10000 });
    });

    test("should have link to register page", async ({ page }) => {
      const loginPage = new LoginPage(page);
      await loginPage.goto();

      await loginPage.registerLink.click();

      await expect(page).toHaveURL(/\/register/);
    });
  });

  test.describe("Protected Routes", () => {
    test("should redirect unauthenticated users from /notes to login", async ({ page }) => {
      await page.goto("/notes");

      await expect(page).toHaveURL(/\/login/);
    });
  });

  test.describe("Login Flow", () => {
    test.skip(!TEST_USER.email || !TEST_USER.password, "E2E_USERNAME and E2E_PASSWORD must be set");

    test("should login successfully and redirect to notes", async ({ page }) => {
      const loginPage = new LoginPage(page);
      await loginPage.goto();

      await loginPage.login(TEST_USER.email, TEST_USER.password);

      await expect(page).toHaveURL(/\/notes/, { timeout: 10000 });
    });

    test("should logout and redirect to login page", async ({ page }) => {
      const loginPage = new LoginPage(page);
      await loginPage.goto();

      // Login first
      await loginPage.login(TEST_USER.email, TEST_USER.password);
      await expect(page).toHaveURL(/\/notes/, { timeout: 10000 });

      // Logout
      const logoutButton = page.getByTestId("logout-button");
      await expect(logoutButton).toBeVisible();
      await logoutButton.click();

      await expect(page).toHaveURL(/\/login/, { timeout: 10000 });
    });

    test("should not access protected routes after logout", async ({ page }) => {
      const loginPage = new LoginPage(page);
      await loginPage.goto();

      // Login
      await loginPage.login(TEST_USER.email, TEST_USER.password);
      await expect(page).toHaveURL(/\/notes/, { timeout: 10000 });

      // Logout
      const logoutButton = page.getByTestId("logout-button");
      await logoutButton.click();
      await expect(page).toHaveURL(/\/login/, { timeout: 10000 });

      // Try to access protected route
      await page.goto("/notes");
      await expect(page).toHaveURL(/\/login/);
    });
  });
});


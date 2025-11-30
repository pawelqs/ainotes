import { type Page, type Locator } from "@playwright/test";

/**
 * Page Object Model for the Login page
 * Encapsulates login page interactions for E2E tests
 */
export class LoginPage {
  readonly page: Page;
  readonly emailInput: Locator;
  readonly passwordInput: Locator;
  readonly submitButton: Locator;
  readonly errorMessage: Locator;
  readonly emailError: Locator;
  readonly passwordError: Locator;
  readonly registerLink: Locator;
  readonly resetPasswordLink: Locator;

  constructor(page: Page) {
    this.page = page;
    this.emailInput = page.getByLabel("Adres e-mail");
    this.passwordInput = page.getByLabel("Hasło");
    this.submitButton = page.getByRole("button", { name: /zaloguj/i });
    this.errorMessage = page.getByTestId("login-error");
    this.emailError = page.getByTestId("login-email-error");
    this.passwordError = page.getByTestId("login-password-error");
    this.registerLink = page.getByRole("link", { name: /zarejestruj/i });
    this.resetPasswordLink = page.getByRole("link", { name: /zapomniałeś|reset/i });
  }

  async goto() {
    await this.page.goto("/login");
    // Wait for React hydration - form should be interactive
    await this.submitButton.waitFor({ state: "visible" });
  }

  async login(email: string, password: string) {
    // Ensure button is enabled (React hydrated)
    await this.submitButton.waitFor({ state: "visible" });
    
    await this.emailInput.fill(email);
    await this.passwordInput.fill(password);
    await this.submitButton.click();
  }

  async waitForNavigation() {
    await this.page.waitForURL(/\/(notes)?$/);
  }

  async getErrorMessage() {
    return this.errorMessage.textContent();
  }
}


import { type Page, type Locator } from "@playwright/test";

/**
 * Page Object Model for the Notes page
 * Encapsulates notes page interactions for E2E tests
 */
export class NotesPage {
  readonly page: Page;
  readonly notesList: Locator;
  readonly noteEditor: Locator;
  readonly newNoteButton: Locator;
  readonly deleteNoteButton: Locator;
  readonly chatInput: Locator;
  readonly chatSendButton: Locator;
  readonly chatMessages: Locator;

  constructor(page: Page) {
    this.page = page;
    this.notesList = page.getByRole("list", { name: /notes/i });
    this.noteEditor = page.getByRole("textbox", { name: /note content|editor/i });
    this.newNoteButton = page.getByRole("button", { name: /new note|create/i });
    this.deleteNoteButton = page.getByRole("button", { name: /delete/i });
    this.chatInput = page.getByRole("textbox", { name: /message|chat/i });
    this.chatSendButton = page.getByRole("button", { name: /send/i });
    this.chatMessages = page.locator("[data-testid='chat-messages']");
  }

  async goto() {
    await this.page.goto("/notes");
  }

  async createNewNote() {
    await this.newNoteButton.click();
  }

  async selectNote(noteTitle: string) {
    await this.page.getByRole("button", { name: noteTitle }).click();
  }

  async editNote(content: string) {
    await this.noteEditor.fill(content);
  }

  async deleteCurrentNote() {
    await this.deleteNoteButton.click();
    // Confirm deletion in dialog
    await this.page.getByRole("button", { name: /confirm|yes|delete/i }).click();
  }

  async sendChatMessage(message: string) {
    await this.chatInput.fill(message);
    await this.chatSendButton.click();
  }

  async waitForAIResponse() {
    await this.page.waitForSelector("[data-testid='ai-response']", {
      timeout: 30000,
    });
  }

  async getNoteCount() {
    return this.notesList.getByRole("button").count();
  }
}


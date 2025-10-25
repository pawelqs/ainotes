/**
 * This file contains shared types for the application, including Data Transfer Objects (DTOs)
 * and Command Models, derived from the database entities.
 */

import type { Tables, TablesInsert, TablesUpdate } from "./db/database.types";

// #region --- Base Database Entity Types
/**
 * Represents the shape of a row in the 'notes' table.
 * This is the primary source of truth for the Note entity.
 */
export type Note = Tables<"notes">;

/**
 * Represents the shape of a row in the 'profiles' table.
 * This is the primary source of truth for the Profile entity.
 */
export type Profile = Tables<"profiles">;

/**
 * Type for inserting a new record into the 'notes' table.
 */
export type NoteInsert = TablesInsert<"notes">;

/**
 * Type for updating a record in the 'notes' table.
 */
export type NoteUpdate = TablesUpdate<"notes">;

/**
 * Type for updating a record in the 'profiles' table.
 */
export type ProfileUpdate = TablesUpdate<"profiles">;
// #endregion

// #region --- Note Resource DTOs and Commands
/**
 * DTO for listing notes.
 * Represents a summary of a note for display in lists.
 * - `note_id` is an alias for the database `id`.
 */
export type ListNotesDto = {
  note_id: Note["id"];
} & Pick<Note, "title" | "created_at" | "updated_at">;

/**
 * DTO for the full details of a single note.
 * - `note_id` is an alias for the database `id`.
 */
export type GetNoteDto = {
  note_id: Note["id"];
} & Pick<Note, "title" | "content" | "created_at" | "updated_at">;

/**
 * DTO for the response after creating a note.
 * - `note_id` is an alias for the database `id`.
 */
export type CreateNoteDto = {
  note_id: Note["id"];
} & Pick<Note, "user_id" | "title" | "content" | "created_at" | "updated_at">;

/**
 * DTO for the response after updating a note.
 * - `note_id` is an alias for the database `id`.
 */
export type UpdateNoteDto = {
  note_id: Note["id"];
} & Pick<Note, "title" | "content" | "updated_at">;

/**
 * DTO for the response after undoing a note update.
 * - `note_id` is an alias for the database `id`.
 */
export type UndoNoteUpdateDto = {
  note_id: Note["id"];
} & Pick<Note, "content" | "updated_at">;

/**
 * Command model for creating a new note.
 * Fields are optional as per the API plan.
 */
export type CreateNoteCommand = Partial<Pick<NoteInsert, "title" | "content">>;

/**
 * Command model for updating an existing note.
 * Only the content is updatable via this command.
 */
export type UpdateNoteCommand = Required<Pick<NoteUpdate, "content">>;
// #endregion

// #region --- Profile Resource DTOs and Commands
/**
 * DTO for a user's profile, primarily for AI settings.
 * - `llm_name` is an alias for the database `llm_model`.
 */
export type ProfileDto = Omit<Profile, "llm_model"> & {
  llm_name: Profile["llm_model"];
};

/**
 * Command model for updating a user's profile.
 * - `llm_name` is an alias for the database `llm_model`.
 */
export type UpdateProfileCommand = Omit<Partial<Pick<ProfileUpdate, "llm_model" | "llm_temperature">>, "llm_model"> & {
  llm_name?: ProfileUpdate["llm_model"];
};
// #endregion

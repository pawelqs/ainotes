import type { Database } from './db/database.types';

// ============================================================================
// Database Entity Types (Base Types)
// ============================================================================

/**
 * Note entity as stored in the database
 */
export type NoteEntity = Database['public']['Tables']['notes']['Row'];

/**
 * Profile entity as stored in the database
 */
export type ProfileEntity = Database['public']['Tables']['profiles']['Row'];

// ============================================================================
// Notes Resource - DTOs (Response Types)
// ============================================================================

/**
 * DTO for note summary in list view
 * Used by: GET /notes
 * 
 * Represents a minimal note representation for listing purposes.
 * Excludes content and previous_content for performance.
 */
export type NoteSummaryDTO = {
  note_id: string;
  title: string;
  created_at: string;
  updated_at: string;
};

/**
 * DTO for full note details
 * Used by: GET /notes/{note_id}
 * 
 * Represents complete note information exposed to the client.
 * Excludes user_id (implied by auth context) and previous_content (internal).
 */
export type NoteDTO = {
  note_id: string;
  title: string;
  content: string;
  created_at: string;
  updated_at: string;
};

/**
 * DTO for newly created note
 * Used by: POST /notes
 * 
 * Returns full note information including user_id after creation.
 * Excludes previous_content (always null for new notes).
 */
export type NoteCreatedDTO = {
  note_id: string;
  user_id: string;
  title: string;
  content: string;
  created_at: string;
  updated_at: string;
};

/**
 * DTO for updated note response
 * Used by: PATCH /notes/{note_id}
 * 
 * Returns only the fields that changed or are affected by the update.
 * The title may change based on content (derived from H1 header).
 */
export type NoteUpdatedDTO = {
  note_id: string;
  title: string;
  content: string;
  updated_at: string;
};

/**
 * DTO for undo operation response
 * Used by: POST /notes/{note_id}/undo
 * 
 * Returns the restored content and updated timestamp.
 */
export type NoteUndoDTO = {
  note_id: string;
  content: string;
  updated_at: string;
};

// ============================================================================
// Notes Resource - Command Models (Request Types)
// ============================================================================

/**
 * Command for creating a new note
 * Used by: POST /notes
 * 
 * All fields are optional. If not provided, defaults are applied:
 * - title: "" (or derived from content if H1 header exists)
 * - content: ""
 */
export type CreateNoteCommand = {
  title?: string;
  content?: string;
};

/**
 * Command for updating note content
 * Used by: PATCH /notes/{note_id}
 * 
 * Content is required. The title will be automatically derived from the
 * first H1 header in the content. The previous content is preserved in
 * previous_content field (handled by backend).
 */
export type UpdateNoteCommand = {
  title?: string;
  content?: string;
};

// ============================================================================
// Profile Resource - DTOs (Response Types)
// ============================================================================

/**
 * DTO for user profile
 * Used by: GET /profile, PATCH /profile
 * 
 * Represents AI configuration settings for the user.
 * Note: llm_model is exposed as llm_name in the API.
 */
export type ProfileDTO = {
  user_id: string;
  llm_name: string;
  llm_temperature: number;
  updated_at: string;
};

// ============================================================================
// Profile Resource - Command Models (Request Types)
// ============================================================================

/**
 * Command for updating user profile
 * Used by: PATCH /profile
 * 
 * All fields are optional for partial updates.
 * Validation rules:
 * - llm_temperature: Must be between 0.0 and 2.0
 * - llm_name: Must be a non-empty string
 */
export type UpdateProfileCommand = {
  llm_name?: string;
  llm_temperature?: number;
};

// ============================================================================
// Generic API Response Wrappers
// ============================================================================

/**
 * Generic success response wrapper
 * Used by all successful API responses that return data
 */
export type ApiSuccessResponse<T> = {
  success: true;
  data: T;
};

/**
 * Generic message response wrapper
 * Used by API responses that return only a message (e.g., DELETE operations)
 */
export type ApiMessageResponse = {
  success: true;
  message: string;
};

/**
 * Generic error response wrapper
 * Used by all error responses
 */
export type ApiErrorResponse = {
  success: false;
  error: {
    message: string;
    code?: string;
  };
};

/**
 * Union type for all API responses
 */
export type ApiResponse<T> = ApiSuccessResponse<T> | ApiErrorResponse;

// ============================================================================
// View Models (Frontend UI State)
// ============================================================================

/**
 * ViewModel for active note in the editor
 * Extends NoteDTO with UI-specific state
 */
export type ActiveNoteState = NoteDTO & {
  isDirty: boolean;       // Whether content has been changed since last save
  isSaving: boolean;      // Whether save operation is in progress
  canUndo: boolean;       // Whether last AI operation can be undone
};

/**
 * ViewModel for note item in the list
 * Extends NoteSummaryDTO with selection state
 */
export type NoteViewItem = NoteSummaryDTO & {
  isSelected: boolean;    // Whether note is currently selected
};

/**
 * ViewModel for chat message
 * Represents a single message in the chat panel
 * Note: 'tool' role is used internally for tool execution results
 */
export type Message = {
  id: string;
  role: 'user' | 'assistant' | 'system' | 'tool';
  content: string;
  timestamp: string;
};

// ============================================================================
// AI Agent - Tool System Types
// ============================================================================

/**
 * Tool call request from LLM
 * Represents a function call request from the AI model
 */
export type ToolCall = {
  id: string;
  type: 'function';
  function: {
    name: string;
    arguments: string; // JSON string with function arguments
  };
};

/**
 * Tool definition for LLM
 * Describes a function that the AI model can call
 */
export type Tool = {
  type: 'function';
  function: {
    name: string;
    description: string;
    parameters: object; // JSON Schema describing function parameters
  };
};

/**
 * Tool result from execution
 * Represents the result of a tool call execution
 */
export type ToolResult = {
  tool_call_id: string;
  role: 'tool';
  content: string; // JSON string with result or error
};


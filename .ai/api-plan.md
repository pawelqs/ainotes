# REST API Plan

## 1. Resources

- **Notes**: Represents user-created notes. Corresponds to the `notes` table in the database.
- **Profile**: Represents user-specific application settings, primarily for AI configuration. Corresponds to the `profiles` table.

## 2. Endpoints

### Notes Resource

---

#### List Notes

- **Method**: `GET`
- **URL**: `/notes`
- **Description**: Retrieves a list of all notes for the authenticated user, sorted alphabetically by title.
- **Query Parameters**:
    - `sort` (string, optional): Field to sort by. Defaults to `title`.
    - `order` (string, optional): Sort order. `asc` or `desc`. Defaults to `asc`.
- **Request Payload**: None
- **Response Payload**:
    ```json
    {
      "success": true,
      "data": [
        {
          "note_id": "a1b2c3d4-e5f6-7890-1234-567890abcdef",
          "title": "My First Note",
          "created_at": "2025-10-25T10:00:00Z",
          "updated_at": "2025-10-25T11:30:00Z"
        }
      ]
    }
    ```
- **Success Codes**:
    - `200 OK`: Successfully retrieved the list of notes.
- **Error Codes**:
    - `401 Unauthorized`: User is not authenticated.
    - `500 Internal Server Error`: Server-side error.

---

#### Create Note

- **Method**: `POST`
- **URL**: `/notes`
- **Description**: Creates a new, empty note for the authenticated user.
- **Request Payload**: (Optional)
    ```json
    {
      "title": "Untitled Note",
      "content": ""
    }
    ```
- **Response Payload**:
    ```json
    {
      "success": true,
      "data": {
        "note_id": "b2c3d4e5-f6a7-8901-2345-67890abcdef1",
        "user_id": "c3d4e5f6-a7b8-9012-3456-7890abcdef12",
        "title": "Untitled Note",
        "content": "",
        "created_at": "2025-10-25T12:00:00Z",
        "updated_at": "2025-10-25T12:00:00Z"
      }
    }
    ```
- **Success Codes**:
    - `201 Created`: The note was successfully created.
- **Error Codes**:
    - `400 Bad Request`: Invalid request payload.
    - `401 Unauthorized`: User is not authenticated.
    - `500 Internal Server Error`: Server-side error.

---

#### Get Note Details

- **Method**: `GET`
- **URL**: `/notes/{note_id}`
- **Description**: Retrieves the full content of a single note.
- **Request Payload**: None
- **Response Payload**:
    ```json
    {
      "success": true,
      "data": {
        "note_id": "a1b2c3d4-e5f6-7890-1234-567890abcdef",
        "title": "My First Note",
        "content": "# My First Note\n\nThis is the content of the note.",
        "created_at": "2025-10-25T10:00:00Z",
        "updated_at": "2025-10-25T11:30:00Z"
      }
    }
    ```
- **Success Codes**:
    - `200 OK`: Successfully retrieved the note.
- **Error Codes**:
    - `401 Unauthorized`: User is not authenticated.
    - `403 Forbidden`: User is not authorized to view this note.
    - `404 Not Found`: The specified note does not exist.
    - `500 Internal Server Error`: Server-side error.

---

#### Update Note

- **Method**: `PATCH`
- **URL**: `/notes/{note_id}`
- **Description**: Updates the content of a note. The current `content` will be moved to `previous_content` before the update.
- **Request Payload**:
    ```json
    {
      "title": "New title",
      "content": "# My First Note (Updated)\n\nThis is the new content."
    }
    ```
- **Response Payload**:
    ```json
    {
      "success": true,
      "data": {
        "note_id": "a1b2c3d4-e5f6-7890-1234-567890abcdef",
        "title": "New title",
        "content": "# My First Note (Updated)\n\nThis is the new content.",
        "updated_at": "2025-10-25T14:00:00Z"
      }
    }
    ```
- **Success Codes**:
    - `200 OK`: Successfully updated the note.
- **Error Codes**:
    - `400 Bad Request`: Invalid payload (e.g., content is not a string).
    - `401 Unauthorized`: User is not authenticated.
    - `403 Forbidden`: User is not authorized to update this note.
    - `404 Not Found`: The specified note does not exist.
    - `500 Internal Server Error`: Server-side error.

---

#### Delete Note

- **Method**: `DELETE`
- **URL**: `/notes/{note_id}`
- **Description**: Permanently deletes a note.
- **Request Payload**: None
- **Response Payload**:
    ```json
    {
      "success": true,
      "message": "Note deleted successfully."
    }
    ```
- **Success Codes**:
    - `200 OK`: The note was successfully deleted.
- **Error Codes**:
    - `401 Unauthorized`: User is not authenticated.
    - `403 Forbidden`: User is not authorized to delete this note.
    - `404 Not Found`: The specified note does not exist.
    - `500 Internal Server Error`: Server-side error.

---

#### Undo Last AI Edit

- **Method**: `POST`
- **URL**: `/notes/{note_id}/undo`
- **Description**: Reverts the note's content to its state before the last update (`previous_content`). This is a special action for the "Undo" feature.
- **Request Payload**: None
- **Response Payload**:
    ```json
    {
      "success": true,
      "data": {
        "note_id": "a1b2c3d4-e5f6-7890-1234-567890abcdef",
        "content": "# My First Note\n\nThis is the original content.",
        "updated_at": "2025-10-25T14:05:00Z"
      }
    }
    ```
- **Success Codes**:
    - `200 OK`: The undo operation was successful.
- **Error Codes**:
    - `400 Bad Request`: There is no previous content to restore.
    - `401 Unauthorized`: User is not authenticated.
    - `403 Forbidden`: User is not authorized to modify this note.
    - `404 Not Found`: The specified note does not exist.
    - `500 Internal Server Error`: Server-side error.

### Profile Resource

---

#### Get User Profile

- **Method**: `GET`
- **URL**: `/profile`
- **Description**: Retrieves the AI configuration profile for the authenticated user.
- **Request Payload**: None
- **Response Payload**:
    ```json
    {
      "success": true,
      "data": {
        "user_id": "c3d4e5f6-a7b8-9012-3456-7890abcdef12",
        "llm_name": "claude-3-sonnet-20240229",
        "llm_temperature": 1.0,
        "updated_at": "2025-10-25T09:00:00Z"
      }
    }
    ```
- **Success Codes**:
    - `200 OK`: Successfully retrieved the profile.
- **Error Codes**:
    - `401 Unauthorized`: User is not authenticated.
    - `404 Not Found`: Profile not found for the user.
    - `500 Internal Server Error`: Server-side error.

---

#### Update User Profile

- **Method**: `PATCH`
- **URL**: `/profile`
- **Description**: Updates the AI configuration profile for the authenticated user.
- **Request Payload**:
    ```json
    {
      "llm_name": "claude-3-opus-20240229",
      "llm_temperature": 0.8
    }
    ```
- **Response Payload**:
    ```json
    {
      "success": true,
      "data": {
        "user_id": "c3d4e5f6-a7b8-9012-3456-7890abcdef12",
        "llm_name": "claude-3-opus-20240229",
        "llm_temperature": 0.8,
        "updated_at": "2025-10-25T15:00:00Z"
      }
    }
    ```
- **Success Codes**:
    - `200 OK`: Successfully updated the profile.
- **Error Codes**:
    - `400 Bad Request`: Validation error (e.g., temperature out of range).
    - `401 Unauthorized`: User is not authenticated.
    - `500 Internal Server Error`: Server-side error.

## 3. Authentication and Authorization

- **Mechanism**: Authentication will be handled using Tokens provided by Supabase Auth.
- **Process**:
    - Users authenticate via `/auth/login` or `/auth/register`, receiving a bearer token.
    - Protected endpoints require the token in the `Authorization` header.
    - Database-level Row-Level Security (RLS) ensures that users access only records with matching `user_id`.
- **Additional Considerations**: Use HTTPS, rate limiting, and secure error messaging to mitigate security risks.


## 4. Validation and Business Logic

### Validation

- **`PATCH /profile`**:
    - `llm_temperature`: Must be a number between `0.0` and `2.0`.
    - `llm_name`: Must be a non-empty string.
- **`PATCH /notes/{note_id}`**:
    - `content`: Must be a string.

### Business Logic

- **Note Titling (`FW-010`)**: The `title` of a note is not set directly via the API. It is derived automatically on the backend from the first H1 header (`# ...`) found in the `content` field. If no H1 header is present, a default title (e.g., "Untitled Note") is used. This logic is applied whenever a note is created or updated.
- **Undo AI Edit (`FW-013`)**: The `PATCH /notes/{note_id}` endpoint is responsible for enabling the undo functionality. Before updating the `content`, it must copy the existing `content` into the `previous_content` column. The dedicated `POST /notes/{note_id}/undo` endpoint handles the restoration logic.
- **Default Values**:
    - When creating a new note (`POST /notes`), the `title` and `content` will be set to default values ("Untitled Note", "") if not provided.
    - A user's profile is created automatically by a database trigger when they sign up, with default values for `llm_name` and `llm_temperature`.

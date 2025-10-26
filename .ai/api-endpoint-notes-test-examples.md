# API Endpoint Test Examples: Notes Resource

This document provides practical examples for testing the Notes API endpoints using curl and fetch.

## Setup

Base URL: `http://localhost:4321/api/notes` (adjust for your environment)

All examples use the default user ID during development:
- User ID: `00000000-0000-0000-0000-000000000000`

## Table of Contents

1. [List Notes](#1-list-notes-get-notes)
2. [Create Note](#2-create-note-post-notes)
3. [Get Note Details](#3-get-note-details-get-notesnote_id)
4. [Update Note](#4-update-note-patch-notesnote_id)
5. [Delete Note](#5-delete-note-delete-notesnote_id)
6. [Undo Last Edit](#6-undo-last-edit-post-notesnote_idundo)

---

## 1. List Notes (`GET /notes`)

### Request Examples

**Default (sorted by title, ascending):**
```bash
curl http://localhost:4321/api/notes
```

**Sorted by creation date, descending:**
```bash
curl "http://localhost:4321/api/notes?sort=created_at&order=desc"
```

**Sorted by last update:**
```bash
curl "http://localhost:4321/api/notes?sort=updated_at&order=asc"
```

**Using JavaScript fetch:**
```javascript
const response = await fetch('http://localhost:4321/api/notes?sort=updated_at&order=desc');
const data = await response.json();
console.log(data);
```

### Success Response (200 OK)
```json
{
  "success": true,
  "data": [
    {
      "note_id": "550e8400-e29b-41d4-a716-446655440000",
      "title": "My First Note",
      "created_at": "2025-10-26T10:30:00Z",
      "updated_at": "2025-10-26T11:45:00Z"
    },
    {
      "note_id": "660e8400-e29b-41d4-a716-446655440001",
      "title": "Another Note",
      "created_at": "2025-10-26T09:15:00Z",
      "updated_at": "2025-10-26T09:15:00Z"
    }
  ]
}
```

### Error Response (400 Bad Request) - Invalid Sort Parameter
```json
{
  "success": false,
  "error": {
    "message": "Invalid enum value. Expected 'title' | 'created_at' | 'updated_at', received 'invalid'",
    "code": "VALIDATION_ERROR"
  }
}
```

---

## 2. Create Note (`POST /notes`)

### Request Examples

**Create empty note:**
```bash
curl -X POST http://localhost:4321/api/notes \
  -H "Content-Type: application/json" \
  -d '{}'
```

**Create note with title only:**
```bash
curl -X POST http://localhost:4321/api/notes \
  -H "Content-Type: application/json" \
  -d '{"title": "My New Note"}'
```

**Create note with content (title will be extracted from H1):**
```bash
curl -X POST http://localhost:4321/api/notes \
  -H "Content-Type: application/json" \
  -d '{
    "content": "# Meeting Notes\n\nDiscussed project timeline and deliverables."
  }'
```

**Create note with both title and content:**
```bash
curl -X POST http://localhost:4321/api/notes \
  -H "Content-Type: application/json" \
  -d '{
    "title": "Project Ideas",
    "content": "# Brainstorming\n\n- Idea 1: Mobile app\n- Idea 2: Web dashboard"
  }'
```

**Using JavaScript fetch:**
```javascript
const response = await fetch('http://localhost:4321/api/notes', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({
    content: '# Weekly Report\n\nCompleted tasks:\n- Task A\n- Task B'
  })
});
const data = await response.json();
console.log(data);
```

### Success Response (201 Created)
```json
{
  "success": true,
  "data": {
    "note_id": "770e8400-e29b-41d4-a716-446655440002",
    "user_id": "00000000-0000-0000-0000-000000000000",
    "title": "Meeting Notes",
    "content": "# Meeting Notes\n\nDiscussed project timeline and deliverables.",
    "created_at": "2025-10-26T14:20:00Z",
    "updated_at": "2025-10-26T14:20:00Z"
  }
}
```

### Error Response (400 Bad Request) - Invalid JSON
```json
{
  "success": false,
  "error": {
    "message": "Invalid JSON in request body",
    "code": "INVALID_JSON"
  }
}
```

---

## 3. Get Note Details (`GET /notes/{note_id}`)

### Request Examples

**Get specific note:**
```bash
curl http://localhost:4321/api/notes/550e8400-e29b-41d4-a716-446655440000
```

**Using JavaScript fetch:**
```javascript
const noteId = '550e8400-e29b-41d4-a716-446655440000';
const response = await fetch(`http://localhost:4321/api/notes/${noteId}`);
const data = await response.json();
console.log(data);
```

### Success Response (200 OK)
```json
{
  "success": true,
  "data": {
    "note_id": "550e8400-e29b-41d4-a716-446655440000",
    "title": "My First Note",
    "content": "# My First Note\n\nThis is the full content of the note.",
    "created_at": "2025-10-26T10:30:00Z",
    "updated_at": "2025-10-26T11:45:00Z"
  }
}
```

### Error Response (400 Bad Request) - Invalid UUID
```json
{
  "success": false,
  "error": {
    "message": "Invalid note ID format. Must be a valid UUID.",
    "code": "VALIDATION_ERROR"
  }
}
```

### Error Response (404 Not Found)
```json
{
  "success": false,
  "error": {
    "message": "Note not found",
    "code": "NOT_FOUND"
  }
}
```

---

## 4. Update Note (`PATCH /notes/{note_id}`)

### Request Examples

**Update note content:**
```bash
curl -X PATCH http://localhost:4321/api/notes/550e8400-e29b-41d4-a716-446655440000 \
  -H "Content-Type: application/json" \
  -d '{
    "content": "# Updated Title\n\nThis is the updated content with more details."
  }'
```

**Using JavaScript fetch:**
```javascript
const noteId = '550e8400-e29b-41d4-a716-446655440000';
const response = await fetch(`http://localhost:4321/api/notes/${noteId}`, {
  method: 'PATCH',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({
    content: '# Revised Content\n\nUpdated information here.'
  })
});
const data = await response.json();
console.log(data);
```

### Success Response (200 OK)
```json
{
  "success": true,
  "data": {
    "note_id": "550e8400-e29b-41d4-a716-446655440000",
    "title": "Updated Title",
    "content": "# Updated Title\n\nThis is the updated content with more details.",
    "updated_at": "2025-10-26T15:30:00Z"
  }
}
```

### Error Response (400 Bad Request) - Missing Content
```json
{
  "success": false,
  "error": {
    "message": "Content is required",
    "code": "VALIDATION_ERROR"
  }
}
```

### Error Response (404 Not Found)
```json
{
  "success": false,
  "error": {
    "message": "Note not found",
    "code": "NOT_FOUND"
  }
}
```

---

## 5. Delete Note (`DELETE /notes/{note_id}`)

### Request Examples

**Delete a note:**
```bash
curl -X DELETE http://localhost:4321/api/notes/550e8400-e29b-41d4-a716-446655440000
```

**Using JavaScript fetch:**
```javascript
const noteId = '550e8400-e29b-41d4-a716-446655440000';
const response = await fetch(`http://localhost:4321/api/notes/${noteId}`, {
  method: 'DELETE'
});
const data = await response.json();
console.log(data);
```

### Success Response (200 OK)
```json
{
  "success": true,
  "message": "Note deleted successfully."
}
```

### Error Response (404 Not Found)
```json
{
  "success": false,
  "error": {
    "message": "Note not found",
    "code": "NOT_FOUND"
  }
}
```

---

## 6. Undo Last Edit (`POST /notes/{note_id}/undo`)

### Request Examples

**Undo last edit:**
```bash
curl -X POST http://localhost:4321/api/notes/550e8400-e29b-41d4-a716-446655440000/undo
```

**Using JavaScript fetch:**
```javascript
const noteId = '550e8400-e29b-41d4-a716-446655440000';
const response = await fetch(`http://localhost:4321/api/notes/${noteId}/undo`, {
  method: 'POST'
});
const data = await response.json();
console.log(data);
```

### Success Response (200 OK)
```json
{
  "success": true,
  "data": {
    "note_id": "550e8400-e29b-41d4-a716-446655440000",
    "content": "# Original Title\n\nThis is the previous content before the last update.",
    "updated_at": "2025-10-26T16:00:00Z"
  }
}
```

### Error Response (400 Bad Request) - No Previous Content
```json
{
  "success": false,
  "error": {
    "message": "No previous content to restore",
    "code": "NO_PREVIOUS_CONTENT"
  }
}
```

### Error Response (404 Not Found)
```json
{
  "success": false,
  "error": {
    "message": "Note not found",
    "code": "NOT_FOUND"
  }
}
```

---

## Testing Workflow Example

Here's a complete workflow to test all endpoints in sequence:

```bash
# 1. Create a new note
NOTE_RESPONSE=$(curl -s -X POST http://localhost:4321/api/notes \
  -H "Content-Type: application/json" \
  -d '{"content": "# Test Note\n\nInitial content"}')

# Extract note_id (requires jq)
NOTE_ID=$(echo $NOTE_RESPONSE | jq -r '.data.note_id')
echo "Created note: $NOTE_ID"

# 2. List all notes
curl -s http://localhost:4321/api/notes | jq

# 3. Get the note details
curl -s http://localhost:4321/api/notes/$NOTE_ID | jq

# 4. Update the note
curl -s -X PATCH http://localhost:4321/api/notes/$NOTE_ID \
  -H "Content-Type: application/json" \
  -d '{"content": "# Test Note\n\nUpdated content"}' | jq

# 5. Undo the update
curl -s -X POST http://localhost:4321/api/notes/$NOTE_ID/undo | jq

# 6. Delete the note
curl -s -X DELETE http://localhost:4321/api/notes/$NOTE_ID | jq
```

## JavaScript Integration Example

Complete example using fetch API:

```javascript
const API_BASE = 'http://localhost:4321/api/notes';

async function testNotesAPI() {
  try {
    // Create a note
    const createResponse = await fetch(API_BASE, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        content: '# JavaScript Test\n\nTesting from JavaScript'
      })
    });
    const created = await createResponse.json();
    console.log('Created:', created);
    const noteId = created.data.note_id;

    // List notes
    const listResponse = await fetch(API_BASE);
    const list = await listResponse.json();
    console.log('List:', list);

    // Get note
    const getResponse = await fetch(`${API_BASE}/${noteId}`);
    const note = await getResponse.json();
    console.log('Note:', note);

    // Update note
    const updateResponse = await fetch(`${API_BASE}/${noteId}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        content: '# JavaScript Test\n\nUpdated from JavaScript'
      })
    });
    const updated = await updateResponse.json();
    console.log('Updated:', updated);

    // Undo
    const undoResponse = await fetch(`${API_BASE}/${noteId}/undo`, {
      method: 'POST'
    });
    const undone = await undoResponse.json();
    console.log('Undone:', undone);

    // Delete
    const deleteResponse = await fetch(`${API_BASE}/${noteId}`, {
      method: 'DELETE'
    });
    const deleted = await deleteResponse.json();
    console.log('Deleted:', deleted);

  } catch (error) {
    console.error('Error:', error);
  }
}

testNotesAPI();
```

## Common Error Scenarios

### 1. Invalid UUID Format
```bash
curl http://localhost:4321/api/notes/invalid-id
# Returns 400 with VALIDATION_ERROR
```

### 2. Non-existent Note
```bash
curl http://localhost:4321/api/notes/00000000-0000-0000-0000-999999999999
# Returns 404 with NOT_FOUND
```

### 3. Missing Required Field
```bash
curl -X PATCH http://localhost:4321/api/notes/550e8400-e29b-41d4-a716-446655440000 \
  -H "Content-Type: application/json" \
  -d '{}'
# Returns 400 with "Content is required"
```

### 4. Malformed JSON
```bash
curl -X POST http://localhost:4321/api/notes \
  -H "Content-Type: application/json" \
  -d 'not valid json'
# Returns 400 with INVALID_JSON
```

---

## Notes

- All timestamps are in ISO 8601 format with timezone (UTC)
- The `title` field is automatically extracted from the first H1 header in markdown content
- When updating a note, the previous content is automatically saved for undo functionality
- Undo can only be performed once - subsequent undos without updates will return an error
- Delete operations are permanent - there is no soft delete or recovery mechanism in MVP


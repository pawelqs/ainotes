import { describe, it, expect } from "vitest";
import {
  ListNotesQuerySchema,
  NoteIdParamSchema,
  CreateNoteSchema,
  UpdateNoteSchema,
} from "./note.schema";

describe("ListNotesQuerySchema", () => {
  it("should accept valid sort and order parameters", () => {
    const result = ListNotesQuerySchema.parse({
      sort: "created_at",
      order: "desc",
    });

    expect(result.sort).toBe("created_at");
    expect(result.order).toBe("desc");
  });

  it("should use default values when not provided", () => {
    const result = ListNotesQuerySchema.parse({});

    expect(result.sort).toBe("title");
    expect(result.order).toBe("asc");
  });

  it("should reject invalid sort value", () => {
    expect(() =>
      ListNotesQuerySchema.parse({
        sort: "invalid_field",
      })
    ).toThrow();
  });

  it("should reject invalid order value", () => {
    expect(() =>
      ListNotesQuerySchema.parse({
        order: "random",
      })
    ).toThrow();
  });
});

describe("NoteIdParamSchema", () => {
  it("should accept valid UUID", () => {
    const validUuid = "550e8400-e29b-41d4-a716-446655440000";
    const result = NoteIdParamSchema.parse({ note_id: validUuid });

    expect(result.note_id).toBe(validUuid);
  });

  it("should reject invalid UUID format", () => {
    expect(() =>
      NoteIdParamSchema.parse({
        note_id: "not-a-valid-uuid",
      })
    ).toThrow("Invalid note ID format");
  });

  it("should reject empty string", () => {
    expect(() =>
      NoteIdParamSchema.parse({
        note_id: "",
      })
    ).toThrow();
  });
});

describe("CreateNoteSchema", () => {
  it("should accept note with title and content", () => {
    const result = CreateNoteSchema.parse({
      title: "My Note",
      content: "Note content here",
    });

    expect(result.title).toBe("My Note");
    expect(result.content).toBe("Note content here");
  });

  it("should accept note with only title", () => {
    const result = CreateNoteSchema.parse({
      title: "My Note",
    });

    expect(result.title).toBe("My Note");
    expect(result.content).toBeUndefined();
  });

  it("should accept note with only content", () => {
    const result = CreateNoteSchema.parse({
      content: "Note content",
    });

    expect(result.title).toBeUndefined();
    expect(result.content).toBe("Note content");
  });

  it("should accept empty object", () => {
    const result = CreateNoteSchema.parse({});

    expect(result.title).toBeUndefined();
    expect(result.content).toBeUndefined();
  });
});

describe("UpdateNoteSchema", () => {
  it("should accept partial update with title only", () => {
    const result = UpdateNoteSchema.parse({
      title: "Updated Title",
    });

    expect(result.title).toBe("Updated Title");
    expect(result.content).toBeUndefined();
  });

  it("should accept partial update with content only", () => {
    const result = UpdateNoteSchema.parse({
      content: "Updated content",
    });

    expect(result.title).toBeUndefined();
    expect(result.content).toBe("Updated content");
  });

  it("should accept full update", () => {
    const result = UpdateNoteSchema.parse({
      title: "New Title",
      content: "New content",
    });

    expect(result.title).toBe("New Title");
    expect(result.content).toBe("New content");
  });
});


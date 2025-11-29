import { http, HttpResponse } from "msw";

// Base URL for API endpoints
const API_BASE = "/api";

// Mock data
export const mockNotes = [
  {
    id: "note-1",
    user_id: "user-1",
    content: "# Test Note 1\n\nThis is test content.",
    created_at: "2024-01-01T00:00:00Z",
    updated_at: "2024-01-01T00:00:00Z",
  },
  {
    id: "note-2",
    user_id: "user-1",
    content: "# Test Note 2\n\nAnother test note.",
    created_at: "2024-01-02T00:00:00Z",
    updated_at: "2024-01-02T00:00:00Z",
  },
];

export const mockProfile = {
  id: "user-1",
  model: "openai/gpt-4o-mini",
  temperature: 0.7,
  created_at: "2024-01-01T00:00:00Z",
  updated_at: "2024-01-01T00:00:00Z",
};

export const handlers = [
  // Notes endpoints
  http.get(`${API_BASE}/notes`, () => {
    return HttpResponse.json(mockNotes);
  }),

  http.get(`${API_BASE}/notes/:noteId`, ({ params }) => {
    const note = mockNotes.find((n) => n.id === params.noteId);
    if (!note) {
      return new HttpResponse(null, { status: 404 });
    }
    return HttpResponse.json(note);
  }),

  http.post(`${API_BASE}/notes`, async ({ request }) => {
    const body = (await request.json()) as { content?: string };
    const newNote = {
      id: `note-${Date.now()}`,
      user_id: "user-1",
      content: body.content || "",
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    };
    return HttpResponse.json(newNote, { status: 201 });
  }),

  http.patch(`${API_BASE}/notes/:noteId`, async ({ params, request }) => {
    const body = (await request.json()) as { content?: string };
    const note = mockNotes.find((n) => n.id === params.noteId);
    if (!note) {
      return new HttpResponse(null, { status: 404 });
    }
    return HttpResponse.json({
      ...note,
      ...body,
      updated_at: new Date().toISOString(),
    });
  }),

  http.delete(`${API_BASE}/notes/:noteId`, ({ params }) => {
    const note = mockNotes.find((n) => n.id === params.noteId);
    if (!note) {
      return new HttpResponse(null, { status: 404 });
    }
    return new HttpResponse(null, { status: 204 });
  }),

  // Profile endpoints
  http.get(`${API_BASE}/profile`, () => {
    return HttpResponse.json(mockProfile);
  }),

  http.patch(`${API_BASE}/profile`, async ({ request }) => {
    const body = (await request.json()) as { model?: string; temperature?: number };
    return HttpResponse.json({
      ...mockProfile,
      ...body,
      updated_at: new Date().toISOString(),
    });
  }),

  // LLM endpoint (streaming response mock)
  http.post(`${API_BASE}/llm`, () => {
    const encoder = new TextEncoder();
    const stream = new ReadableStream({
      start(controller) {
        controller.enqueue(encoder.encode("data: Test AI response\n\n"));
        controller.enqueue(encoder.encode("data: [DONE]\n\n"));
        controller.close();
      },
    });

    return new HttpResponse(stream, {
      headers: {
        "Content-Type": "text/event-stream",
        "Cache-Control": "no-cache",
        Connection: "keep-alive",
      },
    });
  }),
];


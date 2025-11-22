import type { APIRoute } from 'astro';
import type {
  ApiSuccessResponse,
  ApiErrorResponse,
  NoteSummaryDTO,
  NoteCreatedDTO,
} from '../../../types';
import { ListNotesQuerySchema, CreateNoteSchema } from '../../../lib/schemas/note.schema';
import { listNotes, createNote } from '../../../lib/services/note.service';

export const prerender = false;

/**
 * GET /api/notes
 * Lists all notes for the authenticated user with optional sorting
 */
export const GET: APIRoute = async ({ locals, url }) => {
  try {
    // Check if user is authenticated
    if (!locals.user) {
      const errorResponse: ApiErrorResponse = {
        success: false,
        error: {
          message: 'Unauthorized',
          code: 'UNAUTHORIZED',
        },
      };
      return new Response(JSON.stringify(errorResponse), {
        status: 401,
        headers: { 'Content-Type': 'application/json' },
      });
    }

    const userId = locals.user.id;

    // Extract and validate query parameters
    const sort = url.searchParams.get('sort') || undefined;
    const order = url.searchParams.get('order') || undefined;

    const validation = ListNotesQuerySchema.safeParse({ sort, order });
    if (!validation.success) {
      const errorResponse: ApiErrorResponse = {
        success: false,
        error: {
          message: validation.error.errors[0].message,
          code: 'VALIDATION_ERROR',
        },
      };
      return new Response(JSON.stringify(errorResponse), {
        status: 400,
        headers: { 'Content-Type': 'application/json' },
      });
    }

    // Fetch notes from database
    const notes = await listNotes(locals.supabase, userId, validation.data);

    // Return success response
    const successResponse: ApiSuccessResponse<NoteSummaryDTO[]> = {
      success: true,
      data: notes,
    };

    return new Response(JSON.stringify(successResponse), {
      status: 200,
      headers: { 'Content-Type': 'application/json' },
    });
  } catch (error) {
    console.error('Error listing notes:', error);

    const errorResponse: ApiErrorResponse = {
      success: false,
      error: {
        message: 'Internal server error',
        code: 'INTERNAL_ERROR',
      },
    };
    return new Response(JSON.stringify(errorResponse), {
      status: 500,
      headers: { 'Content-Type': 'application/json' },
    });
  }
};

/**
 * POST /api/notes
 * Creates a new note for the authenticated user
 */
export const POST: APIRoute = async ({ locals, request }) => {
  try {
    // Check if user is authenticated
    if (!locals.user) {
      const errorResponse: ApiErrorResponse = {
        success: false,
        error: {
          message: 'Unauthorized',
          code: 'UNAUTHORIZED',
        },
      };
      return new Response(JSON.stringify(errorResponse), {
        status: 401,
        headers: { 'Content-Type': 'application/json' },
      });
    }

    const userId = locals.user.id;

    // Parse and validate request body
    let body;
    try {
      body = await request.json();
    } catch {
      const errorResponse: ApiErrorResponse = {
        success: false,
        error: {
          message: 'Invalid JSON in request body',
          code: 'INVALID_JSON',
        },
      };
      return new Response(JSON.stringify(errorResponse), {
        status: 400,
        headers: { 'Content-Type': 'application/json' },
      });
    }

    // Validate with Zod schema
    const validation = CreateNoteSchema.safeParse(body);
    if (!validation.success) {
      const errorResponse: ApiErrorResponse = {
        success: false,
        error: {
          message: validation.error.errors[0].message,
          code: 'VALIDATION_ERROR',
        },
      };
      return new Response(JSON.stringify(errorResponse), {
        status: 400,
        headers: { 'Content-Type': 'application/json' },
      });
    }

    // Create note in database
    const newNote = await createNote(locals.supabase, userId, validation.data);

    // Return success response with 201 Created
    const successResponse: ApiSuccessResponse<NoteCreatedDTO> = {
      success: true,
      data: newNote,
    };

    return new Response(JSON.stringify(successResponse), {
      status: 201,
      headers: { 'Content-Type': 'application/json' },
    });
  } catch (error) {
    console.error('Error creating note:', error);

    const errorResponse: ApiErrorResponse = {
      success: false,
      error: {
        message: 'Internal server error',
        code: 'INTERNAL_ERROR',
      },
    };
    return new Response(JSON.stringify(errorResponse), {
      status: 500,
      headers: { 'Content-Type': 'application/json' },
    });
  }
};


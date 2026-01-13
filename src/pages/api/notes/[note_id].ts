import type { APIRoute } from 'astro';
import type {
  ApiSuccessResponse,
  ApiErrorResponse,
  ApiMessageResponse,
  NoteDTO,
  NoteUpdatedDTO,
} from '../../../types';
import { NoteIdParamSchema, UpdateNoteSchema } from '../../../lib/schemas/note.schema';
import {
  getNoteById,
  updateNoteContent,
  deleteNote,
} from '../../../lib/services/note.service';

export const prerender = false;

/**
 * GET /api/notes/{note_id}
 * Retrieves full details of a specific note
 */
export const GET: APIRoute = async ({ locals, params }) => {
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

    // Validate note_id parameter
    const validation = NoteIdParamSchema.safeParse({ note_id: params.note_id });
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

    // Fetch note from database
    const note = await getNoteById(locals.supabase, userId, validation.data.note_id);

    // Return success response
    const successResponse: ApiSuccessResponse<NoteDTO> = {
      success: true,
      data: note,
    };

    return new Response(JSON.stringify(successResponse), {
      status: 200,
      headers: { 'Content-Type': 'application/json' },
    });
  } catch (error) {
    console.error('Error fetching note:', error);

    // Handle specific error cases
    if (error instanceof Error && error.message === 'NOTE_NOT_FOUND') {
      const errorResponse: ApiErrorResponse = {
        success: false,
        error: {
          message: 'Note not found',
          code: 'NOT_FOUND',
        },
      };
      return new Response(JSON.stringify(errorResponse), {
        status: 404,
        headers: { 'Content-Type': 'application/json' },
      });
    }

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
 * PATCH /api/notes/{note_id}
 * Updates the content of a specific note
 */
export const PATCH: APIRoute = async ({ locals, params, request }) => {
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

    // Validate note_id parameter
    const paramValidation = NoteIdParamSchema.safeParse({ note_id: params.note_id });
    if (!paramValidation.success) {
      const errorResponse: ApiErrorResponse = {
        success: false,
        error: {
          message: paramValidation.error.errors[0].message,
          code: 'VALIDATION_ERROR',
        },
      };
      return new Response(JSON.stringify(errorResponse), {
        status: 400,
        headers: { 'Content-Type': 'application/json' },
      });
    }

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

    console.log('[PATCH /api/notes/:id] Request body:', JSON.stringify(body, null, 2));

    // Validate with Zod schema
    const bodyValidation = UpdateNoteSchema.safeParse(body);
    if (!bodyValidation.success) {
      console.log('[PATCH /api/notes/:id] Validation error:', bodyValidation.error);
      const errorResponse: ApiErrorResponse = {
        success: false,
        error: {
          message: bodyValidation.error.errors[0].message,
          code: 'VALIDATION_ERROR',
        },
      };
      return new Response(JSON.stringify(errorResponse), {
        status: 400,
        headers: { 'Content-Type': 'application/json' },
      });
    }

    console.log('[PATCH /api/notes/:id] Validated data:', JSON.stringify(bodyValidation.data, null, 2));
    console.log('[PATCH /api/notes/:id] User ID:', userId);
    console.log('[PATCH /api/notes/:id] Note ID:', paramValidation.data.note_id);

    // Update note in database
    const updatedNote = await updateNoteContent(
      locals.supabase,
      userId,
      paramValidation.data.note_id,
      bodyValidation.data
    );

    console.log('[PATCH /api/notes/:id] Updated note from service:', JSON.stringify(updatedNote, null, 2));

    // Return success response
    const successResponse: ApiSuccessResponse<NoteUpdatedDTO> = {
      success: true,
      data: updatedNote,
    };

    return new Response(JSON.stringify(successResponse), {
      status: 200,
      headers: { 'Content-Type': 'application/json' },
    });
  } catch (error) {
    console.error('Error updating note:', error);

    // Handle specific error cases
    if (error instanceof Error && error.message === 'NOTE_NOT_FOUND') {
      const errorResponse: ApiErrorResponse = {
        success: false,
        error: {
          message: 'Note not found',
          code: 'NOT_FOUND',
        },
      };
      return new Response(JSON.stringify(errorResponse), {
        status: 404,
        headers: { 'Content-Type': 'application/json' },
      });
    }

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
 * DELETE /api/notes/{note_id}
 * Deletes a specific note
 */
export const DELETE: APIRoute = async ({ locals, params }) => {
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

    // Validate note_id parameter
    const validation = NoteIdParamSchema.safeParse({ note_id: params.note_id });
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

    // Delete note from database
    await deleteNote(locals.supabase, userId, validation.data.note_id);

    // Return success response
    const successResponse: ApiMessageResponse = {
      success: true,
      message: 'Note deleted successfully.',
    };

    return new Response(JSON.stringify(successResponse), {
      status: 200,
      headers: { 'Content-Type': 'application/json' },
    });
  } catch (error) {
    console.error('Error deleting note:', error);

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


import type { APIRoute } from 'astro';
import type {
  ApiSuccessResponse,
  ApiErrorResponse,
  NoteUndoDTO,
} from '../../../../types';
import { NoteIdParamSchema } from '../../../../lib/schemas/note.schema';
import { undoNoteUpdate } from '../../../../lib/services/note.service';

export const prerender = false;

// TODO: Replace with actual authentication when implemented
const DEFAULT_USER_ID = '00000000-0000-0000-0000-000000000000';

/**
 * POST /api/notes/{note_id}/undo
 * Undoes the last edit by restoring the previous content
 */
export const POST: APIRoute = async ({ locals, params }) => {
  try {
    // Use default user ID (authentication skipped for now)
    const userId = DEFAULT_USER_ID;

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

    // Perform undo operation
    const restoredNote = await undoNoteUpdate(
      locals.supabase,
      userId,
      validation.data.note_id
    );

    // Return success response
    const successResponse: ApiSuccessResponse<NoteUndoDTO> = {
      success: true,
      data: restoredNote,
    };

    return new Response(JSON.stringify(successResponse), {
      status: 200,
      headers: { 'Content-Type': 'application/json' },
    });
  } catch (error) {
    console.error('Error undoing note update:', error);

    // Handle specific error cases
    if (error instanceof Error) {
      if (error.message === 'NOTE_NOT_FOUND') {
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

      if (error.message === 'NO_PREVIOUS_CONTENT') {
        const errorResponse: ApiErrorResponse = {
          success: false,
          error: {
            message: 'No previous content to restore',
            code: 'NO_PREVIOUS_CONTENT',
          },
        };
        return new Response(JSON.stringify(errorResponse), {
          status: 400,
          headers: { 'Content-Type': 'application/json' },
        });
      }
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


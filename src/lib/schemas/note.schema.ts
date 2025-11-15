import { z } from 'zod';

/**
 * Schema for validating query parameters for listing notes
 * Used by: GET /api/notes
 */
export const ListNotesQuerySchema = z.object({
  sort: z.enum(['title', 'created_at', 'updated_at']).optional().default('title'),
  order: z.enum(['asc', 'desc']).optional().default('asc'),
});

/**
 * Schema for validating note ID parameter
 * Used by: GET, PATCH, DELETE /api/notes/{note_id}
 * Used by: POST /api/notes/{note_id}/undo
 */
export const NoteIdParamSchema = z.object({
  note_id: z.string().uuid({ message: 'Invalid note ID format. Must be a valid UUID.' }),
});

/**
 * Schema for validating create note request body
 * Used by: POST /api/notes
 */
export const CreateNoteSchema = z.object({
  title: z.string().optional(),
  content: z.string().optional(),
});

/**
 * Schema for validating update note request body
 * Used by: PATCH /api/notes/{note_id}
 */
export const UpdateNoteSchema = z.object({
  title: z.string().optional(),
  content: z.string().optional(),
});

/**
 * Type exports for TypeScript inference
 */
export type ListNotesQuery = z.infer<typeof ListNotesQuerySchema>;
export type NoteIdParam = z.infer<typeof NoteIdParamSchema>;
export type CreateNoteInput = z.infer<typeof CreateNoteSchema>;
export type UpdateNoteInput = z.infer<typeof UpdateNoteSchema>;


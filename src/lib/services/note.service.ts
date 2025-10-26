import type { SupabaseClient } from '../../db/supabase.client';
import type {
  NoteEntity,
  NoteSummaryDTO,
  NoteDTO,
  NoteCreatedDTO,
  NoteUpdatedDTO,
  NoteUndoDTO,
  CreateNoteCommand,
  UpdateNoteCommand,
} from '../../types';
import type { ListNotesQuery } from '../schemas/note.schema';

/**
 * Extracts title from markdown content by finding the first H1 header
 * Returns empty string if no H1 header is found
 * 
 * @param content - Markdown content
 * @returns Extracted title or empty string
 */
function extractTitleFromContent(content: string): string {
  const h1Match = content.match(/^#\s+(.+)$/m);
  return h1Match ? h1Match[1].trim() : '';
}

/**
 * Lists all notes for a specific user with sorting
 * 
 * @param supabase - Supabase client instance
 * @param userId - User ID to fetch notes for
 * @param query - Query parameters for sorting
 * @returns Array of NoteSummaryDTO
 * @throws Error if database query fails
 */
export async function listNotes(
  supabase: SupabaseClient,
  userId: string,
  query: ListNotesQuery
): Promise<NoteSummaryDTO[]> {
  const { sort, order } = query;

  const { data, error } = await supabase
    .from('notes')
    .select('note_id, title, created_at, updated_at')
    .eq('user_id', userId)
    .order(sort, { ascending: order === 'asc' });

  if (error) {
    throw error;
  }

  return data.map(mapNoteToSummaryDTO);
}

/**
 * Creates a new note for a user
 * 
 * @param supabase - Supabase client instance
 * @param userId - User ID creating the note
 * @param command - Note creation data
 * @returns NoteCreatedDTO with the newly created note
 * @throws Error if database insert fails
 */
export async function createNote(
  supabase: SupabaseClient,
  userId: string,
  command: CreateNoteCommand
): Promise<NoteCreatedDTO> {
  const content = command.content ?? '';
  
  // Determine title: use provided title, or extract from content, or use empty string
  let title = command.title ?? '';
  if (!title && content) {
    title = extractTitleFromContent(content);
  }

  const { data, error } = await supabase
    .from('notes')
    .insert({
      user_id: userId,
      title,
      content,
      previous_content: null,
    })
    .select()
    .single();

  if (error) {
    throw error;
  }

  return mapNoteToCreatedDTO(data);
}

/**
 * Gets a single note by ID
 * Verifies that the note belongs to the requesting user
 * 
 * @param supabase - Supabase client instance
 * @param userId - User ID requesting the note
 * @param noteId - Note ID to retrieve
 * @returns NoteDTO if found and user is owner
 * @throws Error if note not found or user is not owner
 */
export async function getNoteById(
  supabase: SupabaseClient,
  userId: string,
  noteId: string
): Promise<NoteDTO> {
  const { data, error } = await supabase
    .from('notes')
    .select('note_id, user_id, title, content, created_at, updated_at')
    .eq('note_id', noteId)
    .eq('user_id', userId)
    .single();

  if (error) {
    // Note not found (or doesn't belong to user)
    if (error.code === 'PGRST116') {
      throw new Error('NOTE_NOT_FOUND');
    }
    throw error;
  }

  return mapNoteToDTO(data);
}

/**
 * Updates a note's content
 * Preserves the previous content for undo functionality
 * Automatically extracts title from content
 * 
 * @param supabase - Supabase client instance
 * @param userId - User ID updating the note
 * @param noteId - Note ID to update
 * @param command - Update command with new content
 * @returns NoteUpdatedDTO with updated fields
 * @throws Error if note not found or user is not owner
 */
export async function updateNoteContent(
  supabase: SupabaseClient,
  userId: string,
  noteId: string,
  command: UpdateNoteCommand
): Promise<NoteUpdatedDTO> {
  // First, get the current note to verify ownership and get current content
  const { data: currentNote, error: fetchError } = await supabase
    .from('notes')
    .select('note_id, user_id, content')
    .eq('note_id', noteId)
    .eq('user_id', userId)
    .single();

  if (fetchError) {
    // Note not found (or doesn't belong to user)
    if (fetchError.code === 'PGRST116') {
      throw new Error('NOTE_NOT_FOUND');
    }
    throw fetchError;
  }

  // Extract new title from content
  const newTitle = extractTitleFromContent(command.content);

  // Update the note, preserving previous content
  const { data, error } = await supabase
    .from('notes')
    .update({
      content: command.content,
      title: newTitle,
      previous_content: currentNote.content, // Save current content for undo
    })
    .eq('note_id', noteId)
    .eq('user_id', userId)
    .select('note_id, title, content, updated_at')
    .single();

  if (error) {
    throw error;
  }

  return mapNoteToUpdatedDTO(data);
}

/**
 * Deletes a note
 * Verifies that the note belongs to the requesting user
 * 
 * @param supabase - Supabase client instance
 * @param userId - User ID deleting the note
 * @param noteId - Note ID to delete
 * @throws Error if note not found or user is not owner
 */
export async function deleteNote(
  supabase: SupabaseClient,
  userId: string,
  noteId: string
): Promise<void> {
  const { error } = await supabase
    .from('notes')
    .delete()
    .eq('note_id', noteId)
    .eq('user_id', userId);

  if (error) {
    throw error;
  }
}

/**
 * Undoes the last edit by restoring previous content
 * 
 * @param supabase - Supabase client instance
 * @param userId - User ID requesting undo
 * @param noteId - Note ID to undo
 * @returns NoteUndoDTO with restored content
 * @throws Error if note not found, user is not owner, or no previous content exists
 */
export async function undoNoteUpdate(
  supabase: SupabaseClient,
  userId: string,
  noteId: string
): Promise<NoteUndoDTO> {
  // First, get the note to verify ownership and check for previous content
  const { data: currentNote, error: fetchError } = await supabase
    .from('notes')
    .select('note_id, user_id, previous_content')
    .eq('note_id', noteId)
    .eq('user_id', userId)
    .single();

  if (fetchError) {
    // Note not found (or doesn't belong to user)
    if (fetchError.code === 'PGRST116') {
      throw new Error('NOTE_NOT_FOUND');
    }
    throw fetchError;
  }

  // Check if there's previous content to restore
  if (!currentNote.previous_content) {
    throw new Error('NO_PREVIOUS_CONTENT');
  }

  // Extract title from the previous content
  const restoredTitle = extractTitleFromContent(currentNote.previous_content);

  // Restore the previous content and clear previous_content field
  const { data, error } = await supabase
    .from('notes')
    .update({
      content: currentNote.previous_content,
      title: restoredTitle,
      previous_content: null, // Clear previous_content after undo
    })
    .eq('note_id', noteId)
    .eq('user_id', userId)
    .select('note_id, content, updated_at')
    .single();

  if (error) {
    throw error;
  }

  return mapNoteToUndoDTO(data);
}

// ============================================================================
// Mapping Functions (Entity -> DTO)
// ============================================================================

/**
 * Maps NoteEntity to NoteSummaryDTO
 */
function mapNoteToSummaryDTO(entity: Pick<NoteEntity, 'note_id' | 'title' | 'created_at' | 'updated_at'>): NoteSummaryDTO {
  return {
    note_id: entity.note_id,
    title: entity.title,
    created_at: entity.created_at,
    updated_at: entity.updated_at,
  };
}

/**
 * Maps NoteEntity to NoteDTO
 */
function mapNoteToDTO(entity: Pick<NoteEntity, 'note_id' | 'title' | 'content' | 'created_at' | 'updated_at'>): NoteDTO {
  return {
    note_id: entity.note_id,
    title: entity.title,
    content: entity.content,
    created_at: entity.created_at,
    updated_at: entity.updated_at,
  };
}

/**
 * Maps NoteEntity to NoteCreatedDTO
 */
function mapNoteToCreatedDTO(entity: NoteEntity): NoteCreatedDTO {
  return {
    note_id: entity.note_id,
    user_id: entity.user_id,
    title: entity.title,
    content: entity.content,
    created_at: entity.created_at,
    updated_at: entity.updated_at,
  };
}

/**
 * Maps partial NoteEntity to NoteUpdatedDTO
 */
function mapNoteToUpdatedDTO(entity: Pick<NoteEntity, 'note_id' | 'title' | 'content' | 'updated_at'>): NoteUpdatedDTO {
  return {
    note_id: entity.note_id,
    title: entity.title,
    content: entity.content,
    updated_at: entity.updated_at,
  };
}

/**
 * Maps partial NoteEntity to NoteUndoDTO
 */
function mapNoteToUndoDTO(entity: Pick<NoteEntity, 'note_id' | 'content' | 'updated_at'>): NoteUndoDTO {
  return {
    note_id: entity.note_id,
    content: entity.content,
    updated_at: entity.updated_at,
  };
}


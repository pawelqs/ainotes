import { useState, useEffect, useCallback } from 'react';
import type {
  NoteSummaryDTO,
  NoteDTO,
  ActiveNoteState,
  ApiSuccessResponse,
  ApiErrorResponse,
  NoteCreatedDTO,
  NoteUpdatedDTO,
  NoteUndoDTO,
  CreateNoteCommand,
  UpdateNoteCommand,
} from '@/types';

/**
 * Custom hook for managing notes state and operations
 * Handles CRUD operations and integration with /notes API endpoints
 */
export function useNotes() {
  const [notes, setNotes] = useState<NoteSummaryDTO[]>([]);
  const [activeNote, setActiveNote] = useState<ActiveNoteState | null>(null);
  const [pristineNote, setPristineNote] = useState<Pick<NoteDTO, 'title' | 'content'> | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<ApiErrorResponse | null>(null);
  const [noteIdToDelete, setNoteIdToDelete] = useState<string | null>(null);

  /**
   * Fetch all notes from API
   */
  const fetchNotes = useCallback(async () => {
    setIsLoading(true);
    setError(null);

    try {
      const response = await fetch('/api/notes');
      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.error?.message || 'Failed to fetch notes');
      }

      const result = data as ApiSuccessResponse<NoteSummaryDTO[]>;
      setNotes(result.data);
    } catch (err) {
      const errorResponse: ApiErrorResponse = {
        success: false,
        error: {
          message: err instanceof Error ? err.message : 'Unknown error occurred',
        },
      };
      setError(errorResponse);
    } finally {
      setIsLoading(false);
    }
  }, []);

  /**
   * Select and load a specific note
   */
  const selectNote = useCallback(async (noteId: string) => {
    setIsLoading(true);
    setError(null);

    try {
      const response = await fetch(`/api/notes/${noteId}`);
      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.error?.message || 'Failed to fetch note');
      }

      const result = data as ApiSuccessResponse<NoteDTO>;
      const noteState: ActiveNoteState = {
        ...result.data,
        isDirty: false,
        isSaving: false,
        canUndo: false,
      };
      setActiveNote(noteState);
      
      // Store pristine state for comparison during save
      console.log('[useNotes] selectNote: Setting pristineNote:', { title: result.data.title, content: result.data.content });
      setPristineNote({
        title: result.data.title,
        content: result.data.content,
      });
    } catch (err) {
      const errorResponse: ApiErrorResponse = {
        success: false,
        error: {
          message: err instanceof Error ? err.message : 'Unknown error occurred',
        },
      };
      setError(errorResponse);
    } finally {
      setIsLoading(false);
    }
  }, []);

  /**
   * Create a new note
   */
  const createNewNote = useCallback(async () => {
    setIsLoading(true);
    setError(null);

    try {
      const command: CreateNoteCommand = {
        title: '',
        content: '',
      };

      const response = await fetch('/api/notes', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(command),
      });

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.error?.message || 'Failed to create note');
      }

      const result = data as ApiSuccessResponse<NoteCreatedDTO>;
      
      // Add to notes list
      const newSummary: NoteSummaryDTO = {
        note_id: result.data.note_id,
        title: result.data.title,
        created_at: result.data.created_at,
        updated_at: result.data.updated_at,
      };
      setNotes((prev) => [newSummary, ...prev]);

      // Set as active note
      const noteState: ActiveNoteState = {
        note_id: result.data.note_id,
        title: result.data.title,
        content: result.data.content,
        created_at: result.data.created_at,
        updated_at: result.data.updated_at,
        isDirty: false,
        isSaving: false,
        canUndo: false,
      };
      setActiveNote(noteState);
      
      // Store pristine state for comparison during save
      console.log('[useNotes] createNewNote: Setting pristineNote:', { title: result.data.title, content: result.data.content });
      setPristineNote({
        title: result.data.title,
        content: result.data.content,
      });

      return result.data.note_id;
    } catch (err) {
      const errorResponse: ApiErrorResponse = {
        success: false,
        error: {
          message: err instanceof Error ? err.message : 'Unknown error occurred',
        },
      };
      setError(errorResponse);
      return null;
    } finally {
      setIsLoading(false);
    }
  }, []);

  /**
   * Update active note title
   */
  const updateActiveNoteTitle = useCallback((title: string) => {
    console.log('[useNotes] updateActiveNoteTitle called with:', title);
    setActiveNote((prev) => {
      if (!prev) {
        console.error('[useNotes] updateActiveNoteTitle: no prev active note');
        return null;
      }
      console.log('[useNotes] updateActiveNoteTitle: setting isDirty=true');
      return {
        ...prev,
        title,
        isDirty: true,
        canUndo: false, // Manual edit disables undo
      };
    });
  }, []);

  /**
   * Update active note content
   */
  const updateActiveNoteContent = useCallback((content: string, isAIEdit = false) => {
    console.log('[useNotes] updateActiveNoteContent called, content length:', content.length, 'isAIEdit:', isAIEdit);
    setActiveNote((prev) => {
      if (!prev) {
        console.error('[useNotes] updateActiveNoteContent: no prev active note');
        return null;
      }
      console.log('[useNotes] updateActiveNoteContent: setting isDirty=true, prev content length:', prev.content.length);
      return {
        ...prev,
        content,
        isDirty: true,
        canUndo: isAIEdit, // Only AI edits can be undone
      };
    });
  }, []);

  /**
   * Save active note to API
   * Only sends fields that have changed since the last save
   * 
   * @param forcedTitle - Optional: force save with this title (bypasses state)
   * @param forcedContent - Optional: force save with this content (bypasses state)
   */
  const saveActiveNote = useCallback(async (forcedTitle?: string, forcedContent?: string) => {
    console.log('[useNotes] saveActiveNote called with forced params:', { forcedTitle, forcedContent: forcedContent?.substring(0, 50) });
    console.log('[useNotes] activeNote exists:', !!activeNote);
    console.log('[useNotes] activeNote?.note_id:', activeNote?.note_id);
    console.log('[useNotes] activeNote?.isDirty:', activeNote?.isDirty);
    console.log('[useNotes] pristineNote exists:', !!pristineNote);
    console.log('[useNotes] pristineNote:', pristineNote);
    
    if (!activeNote) {
      console.error('[useNotes] saveActiveNote: No active note!');
      return;
    }
    
    // If forced params provided, skip dirty check (used when state is not yet updated)
    const isForcedSave = forcedTitle !== undefined || forcedContent !== undefined;
    
    if (!isForcedSave && !activeNote.isDirty) {
      console.warn('[useNotes] saveActiveNote: Note is not dirty, skipping save');
      return;
    }
    if (!pristineNote) {
      console.error('[useNotes] saveActiveNote: No pristineNote! This is the problem!');
      return;
    }

    setActiveNote((prev) => (prev ? { ...prev, isSaving: true } : null));
    setError(null);

    try {
      // Use forced params if provided, otherwise use current state
      const titleToSave = forcedTitle !== undefined ? forcedTitle : activeNote.title;
      const contentToSave = forcedContent !== undefined ? forcedContent : activeNote.content;
      
      // Build command with only changed fields
      const command: UpdateNoteCommand = {};
      
      if (titleToSave !== pristineNote.title) {
        command.title = titleToSave;
        console.log('[useNotes] Title changed:', pristineNote.title, '->', titleToSave);
      }
      
      if (contentToSave !== pristineNote.content) {
        command.content = contentToSave;
        console.log('[useNotes] Content changed. Pristine length:', pristineNote.content.length, '-> New length:', contentToSave.length);
      }

      console.log('[useNotes] Sending PATCH request with command:', command);

      const response = await fetch(`/api/notes/${activeNote.note_id}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(command),
      });

      const data = await response.json();

      console.log('[useNotes] Response status:', response.status);
      console.log('[useNotes] Response data:', data);

      if (!response.ok || !data.success) {
        throw new Error(data.error?.message || 'Failed to save note');
      }

      const result = data as ApiSuccessResponse<NoteUpdatedDTO>;

      // Update active note with saved data
      setActiveNote((prev) => {
        if (!prev) return null;
        return {
          ...prev,
          title: result.data.title,
          content: result.data.content,
          updated_at: result.data.updated_at,
          isDirty: false,
          isSaving: false,
        };
      });
      
      // Update pristine state with saved data
      setPristineNote({
        title: result.data.title,
        content: result.data.content,
      });

      // Update in notes list
      setNotes((prev) =>
        prev.map((note) =>
          note.note_id === result.data.note_id
            ? {
                ...note,
                title: result.data.title,
                updated_at: result.data.updated_at,
              }
            : note
        )
      );
    } catch (err) {
      const errorResponse: ApiErrorResponse = {
        success: false,
        error: {
          message: err instanceof Error ? err.message : 'Unknown error occurred',
        },
      };
      setError(errorResponse);
      setActiveNote((prev) => (prev ? { ...prev, isSaving: false } : null));
    }
  }, [activeNote, pristineNote]);

  /**
   * Request to delete a note (opens confirmation dialog)
   */
  const requestDeleteNote = useCallback((noteId: string) => {
    setNoteIdToDelete(noteId);
  }, []);

  /**
   * Cancel delete operation
   */
  const cancelDelete = useCallback(() => {
    setNoteIdToDelete(null);
  }, []);

  /**
   * Confirm and execute note deletion
   */
  const confirmDeleteNote = useCallback(async () => {
    if (!noteIdToDelete) return;

    setIsLoading(true);
    setError(null);

    try {
      const response = await fetch(`/api/notes/${noteIdToDelete}`, {
        method: 'DELETE',
      });

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.error?.message || 'Failed to delete note');
      }

      // Remove from list
      setNotes((prev) => prev.filter((note) => note.note_id !== noteIdToDelete));

      // Clear active note if it was deleted
      if (activeNote?.note_id === noteIdToDelete) {
        setActiveNote(null);
        setPristineNote(null);
      }

      // Clear the noteIdToDelete state
      setNoteIdToDelete(null);
    } catch (err) {
      const errorResponse: ApiErrorResponse = {
        success: false,
        error: {
          message: err instanceof Error ? err.message : 'Unknown error occurred',
        },
      };
      setError(errorResponse);
    } finally {
      setIsLoading(false);
    }
  }, [noteIdToDelete, activeNote]);

  /**
   * Undo last AI edit
   */
  const undoLastAIEdit = useCallback(async () => {
    if (!activeNote || !activeNote.canUndo) return;

    setIsLoading(true);
    setError(null);

    try {
      const response = await fetch(`/api/notes/${activeNote.note_id}/undo`, {
        method: 'POST',
      });

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.error?.message || 'Failed to undo');
      }

      const result = data as ApiSuccessResponse<NoteUndoDTO>;

      // Update active note with restored content
      setActiveNote((prev) => {
        if (!prev) return null;
        return {
          ...prev,
          content: result.data.content,
          updated_at: result.data.updated_at,
          isDirty: false,
          canUndo: false,
        };
      });
    } catch (err) {
      const errorResponse: ApiErrorResponse = {
        success: false,
        error: {
          message: err instanceof Error ? err.message : 'Unknown error occurred',
        },
      };
      setError(errorResponse);
    } finally {
      setIsLoading(false);
    }
  }, [activeNote]);

  // Load notes on mount
  useEffect(() => {
    fetchNotes();
  }, [fetchNotes]);

  return {
    notes,
    activeNote,
    isLoading,
    error,
    noteIdToDelete,
    fetchNotes,
    selectNote,
    createNewNote,
    updateActiveNoteTitle,
    updateActiveNoteContent,
    saveActiveNote,
    requestDeleteNote,
    confirmDeleteNote,
    cancelDelete,
    undoLastAIEdit,
  };
}


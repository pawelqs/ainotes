import { describe, it, expect, vi, beforeEach } from 'vitest';
import {
  listNotes,
  createNote,
  getNoteById,
  updateNoteContent,
  deleteNote,
  undoNoteUpdate,
} from './note.service';
import type { SupabaseClient } from '../../db/supabase.client';
import type { ListNotesQuery } from '../schemas/note.schema';

// ============================================================================
// Mock Supabase Client Factory
// ============================================================================

/**
 * Creates a mock Supabase client with chainable query builder
 * Each method returns `this` to allow chaining, except terminal methods
 */
function createMockSupabaseClient(overrides?: {
  selectData?: unknown;
  selectError?: { code: string; message: string } | null;
  insertData?: unknown;
  insertError?: { code: string; message: string } | null;
  updateData?: unknown;
  updateError?: { code: string; message: string } | null;
  deleteError?: { code: string; message: string } | null;
}) {
  const mockQueryBuilder = {
    select: vi.fn().mockReturnThis(),
    insert: vi.fn().mockReturnThis(),
    update: vi.fn().mockReturnThis(),
    delete: vi.fn().mockReturnThis(),
    eq: vi.fn().mockReturnThis(),
    order: vi.fn().mockReturnThis(),
    single: vi.fn(),
  };

  // Default behavior - resolve with selectData
  mockQueryBuilder.single.mockResolvedValue({
    data: overrides?.selectData ?? null,
    error: overrides?.selectError ?? null,
  });

  // For list queries (no .single() call)
  mockQueryBuilder.order.mockResolvedValue({
    data: overrides?.selectData ?? [],
    error: overrides?.selectError ?? null,
  });

  // For insert operations
  mockQueryBuilder.insert.mockImplementation(() => {
    const insertBuilder = {
      select: vi.fn().mockReturnThis(),
      single: vi.fn().mockResolvedValue({
        data: overrides?.insertData ?? null,
        error: overrides?.insertError ?? null,
      }),
    };
    return insertBuilder;
  });

  // For update operations
  mockQueryBuilder.update.mockImplementation(() => {
    const updateBuilder = {
      eq: vi.fn().mockReturnThis(),
      select: vi.fn().mockReturnThis(),
      single: vi.fn().mockResolvedValue({
        data: overrides?.updateData ?? null,
        error: overrides?.updateError ?? null,
      }),
    };
    return updateBuilder;
  });

  // For delete operations
  mockQueryBuilder.delete.mockImplementation(() => {
    const deleteBuilder = {
      eq: vi.fn().mockReturnThis(),
    };
    // Make last eq() return the result
    deleteBuilder.eq.mockReturnValue({
      eq: vi.fn().mockResolvedValue({
        data: null,
        error: overrides?.deleteError ?? null,
      }),
    });
    return deleteBuilder;
  });

  const mockClient = {
    from: vi.fn().mockReturnValue(mockQueryBuilder),
  };

  return mockClient as unknown as SupabaseClient;
}

/**
 * Creates a more flexible mock that allows sequential responses
 */
function createSequentialMockSupabaseClient(
  responses: Array<{ data: unknown; error: { code: string; message: string } | null }>
) {
  let callIndex = 0;

  const mockQueryBuilder = {
    select: vi.fn().mockReturnThis(),
    insert: vi.fn().mockReturnThis(),
    update: vi.fn().mockReturnThis(),
    delete: vi.fn().mockReturnThis(),
    eq: vi.fn().mockReturnThis(),
    order: vi.fn().mockReturnThis(),
    single: vi.fn().mockImplementation(() => {
      const response = responses[callIndex] ?? { data: null, error: null };
      callIndex++;
      return Promise.resolve(response);
    }),
  };

  // For insert/update that need chaining
  mockQueryBuilder.insert.mockImplementation(() => ({
    select: vi.fn().mockReturnThis(),
    single: vi.fn().mockImplementation(() => {
      const response = responses[callIndex] ?? { data: null, error: null };
      callIndex++;
      return Promise.resolve(response);
    }),
  }));

  mockQueryBuilder.update.mockImplementation(() => {
    const builder = {
      eq: vi.fn().mockReturnThis(),
      select: vi.fn().mockReturnThis(),
      single: vi.fn().mockImplementation(() => {
        const response = responses[callIndex] ?? { data: null, error: null };
        callIndex++;
        return Promise.resolve(response);
      }),
    };
    return builder;
  });

  const mockClient = {
    from: vi.fn().mockReturnValue(mockQueryBuilder),
  };

  return mockClient as unknown as SupabaseClient;
}

// ============================================================================
// Test Data Fixtures
// ============================================================================

const TEST_USER_ID = '123e4567-e89b-12d3-a456-426614174000';
const TEST_NOTE_ID = '550e8400-e29b-41d4-a716-446655440000';
const TEST_TIMESTAMP = '2024-01-15T10:30:00.000Z';

const createNoteEntity = (overrides?: Partial<{
  note_id: string;
  user_id: string;
  title: string;
  content: string;
  previous_content: string | null;
  created_at: string;
  updated_at: string;
}>) => ({
  note_id: TEST_NOTE_ID,
  user_id: TEST_USER_ID,
  title: 'Test Note',
  content: '# Test Note\n\nThis is test content.',
  previous_content: null,
  created_at: TEST_TIMESTAMP,
  updated_at: TEST_TIMESTAMP,
  ...overrides,
});

// ============================================================================
// listNotes Tests
// ============================================================================

describe('listNotes', () => {
  const defaultQuery: ListNotesQuery = { sort: 'title', order: 'asc' };

  it('should return empty array when no notes exist', async () => {
    const mockClient = createMockSupabaseClient({ selectData: [] });

    const result = await listNotes(mockClient, TEST_USER_ID, defaultQuery);

    expect(result).toEqual([]);
    expect(mockClient.from).toHaveBeenCalledWith('notes');
  });

  it('should return mapped note summaries for existing notes', async () => {
    const notesData = [
      createNoteEntity({ note_id: 'note-1', title: 'Alpha Note' }),
      createNoteEntity({ note_id: 'note-2', title: 'Beta Note' }),
    ];
    const mockClient = createMockSupabaseClient({ selectData: notesData });

    const result = await listNotes(mockClient, TEST_USER_ID, defaultQuery);

    expect(result).toHaveLength(2);
    expect(result[0]).toEqual({
      note_id: 'note-1',
      title: 'Alpha Note',
      created_at: TEST_TIMESTAMP,
      updated_at: TEST_TIMESTAMP,
    });
    expect(result[1]).toEqual({
      note_id: 'note-2',
      title: 'Beta Note',
      created_at: TEST_TIMESTAMP,
      updated_at: TEST_TIMESTAMP,
    });
  });

  it('should apply sorting parameters from query', async () => {
    const mockQueryBuilder = {
      select: vi.fn().mockReturnThis(),
      eq: vi.fn().mockReturnThis(),
      order: vi.fn().mockResolvedValue({ data: [], error: null }),
    };
    const mockClient = {
      from: vi.fn().mockReturnValue(mockQueryBuilder),
    } as unknown as SupabaseClient;

    const query: ListNotesQuery = { sort: 'created_at', order: 'desc' };
    await listNotes(mockClient, TEST_USER_ID, query);

    expect(mockQueryBuilder.order).toHaveBeenCalledWith('created_at', { ascending: false });
  });

  it('should filter notes by user_id', async () => {
    const mockQueryBuilder = {
      select: vi.fn().mockReturnThis(),
      eq: vi.fn().mockReturnThis(),
      order: vi.fn().mockResolvedValue({ data: [], error: null }),
    };
    const mockClient = {
      from: vi.fn().mockReturnValue(mockQueryBuilder),
    } as unknown as SupabaseClient;

    await listNotes(mockClient, TEST_USER_ID, defaultQuery);

    expect(mockQueryBuilder.eq).toHaveBeenCalledWith('user_id', TEST_USER_ID);
  });

  it('should throw error when database query fails', async () => {
    const dbError = { code: 'INTERNAL', message: 'Database connection failed' };
    const mockQueryBuilder = {
      select: vi.fn().mockReturnThis(),
      eq: vi.fn().mockReturnThis(),
      order: vi.fn().mockResolvedValue({ data: null, error: dbError }),
    };
    const mockClient = {
      from: vi.fn().mockReturnValue(mockQueryBuilder),
    } as unknown as SupabaseClient;

    await expect(listNotes(mockClient, TEST_USER_ID, defaultQuery)).rejects.toEqual(dbError);
  });
});

// ============================================================================
// createNote Tests
// ============================================================================

describe('createNote', () => {
  it('should create note with provided title and content', async () => {
    const insertedNote = createNoteEntity({
      title: 'My New Note',
      content: 'Hello World',
    });
    const mockClient = createMockSupabaseClient({ insertData: insertedNote });

    const result = await createNote(mockClient, TEST_USER_ID, {
      title: 'My New Note',
      content: 'Hello World',
    });

    expect(result).toEqual({
      note_id: TEST_NOTE_ID,
      user_id: TEST_USER_ID,
      title: 'My New Note',
      content: 'Hello World',
      created_at: TEST_TIMESTAMP,
      updated_at: TEST_TIMESTAMP,
    });
  });

  it('should create note with empty title when not provided', async () => {
    const insertedNote = createNoteEntity({ title: '', content: 'Some content' });
    const mockClient = createMockSupabaseClient({ insertData: insertedNote });

    const result = await createNote(mockClient, TEST_USER_ID, { content: 'Some content' });

    expect(result.title).toBe('');
    expect(result.content).toBe('Some content');
  });

  it('should create note with empty content when not provided', async () => {
    const insertedNote = createNoteEntity({ title: 'Title Only', content: '' });
    const mockClient = createMockSupabaseClient({ insertData: insertedNote });

    const result = await createNote(mockClient, TEST_USER_ID, { title: 'Title Only' });

    expect(result.title).toBe('Title Only');
    expect(result.content).toBe('');
  });

  it('should create empty note when no command data provided', async () => {
    const insertedNote = createNoteEntity({ title: '', content: '' });
    const mockClient = createMockSupabaseClient({ insertData: insertedNote });

    const result = await createNote(mockClient, TEST_USER_ID, {});

    expect(result.title).toBe('');
    expect(result.content).toBe('');
  });

  it('should set previous_content to null for new notes', async () => {
    const mockQueryBuilder = {
      insert: vi.fn().mockReturnValue({
        select: vi.fn().mockReturnThis(),
        single: vi.fn().mockResolvedValue({
          data: createNoteEntity(),
          error: null,
        }),
      }),
    };
    const mockClient = {
      from: vi.fn().mockReturnValue(mockQueryBuilder),
    } as unknown as SupabaseClient;

    await createNote(mockClient, TEST_USER_ID, { title: 'Test' });

    expect(mockQueryBuilder.insert).toHaveBeenCalledWith({
      user_id: TEST_USER_ID,
      title: 'Test',
      content: '',
      previous_content: null,
    });
  });

  it('should throw error when database insert fails', async () => {
    const dbError = { code: 'UNIQUE_VIOLATION', message: 'Duplicate entry' };
    const mockClient = createMockSupabaseClient({ insertError: dbError });

    await expect(
      createNote(mockClient, TEST_USER_ID, { title: 'Test' })
    ).rejects.toEqual(dbError);
  });
});

// ============================================================================
// getNoteById Tests
// ============================================================================

describe('getNoteById', () => {
  it('should return note DTO when note exists and belongs to user', async () => {
    const noteEntity = createNoteEntity();
    const mockClient = createMockSupabaseClient({ selectData: noteEntity });

    const result = await getNoteById(mockClient, TEST_USER_ID, TEST_NOTE_ID);

    expect(result).toEqual({
      note_id: TEST_NOTE_ID,
      title: 'Test Note',
      content: '# Test Note\n\nThis is test content.',
      created_at: TEST_TIMESTAMP,
      updated_at: TEST_TIMESTAMP,
    });
  });

  it('should query with both note_id and user_id for ownership verification', async () => {
    const mockQueryBuilder = {
      select: vi.fn().mockReturnThis(),
      eq: vi.fn().mockReturnThis(),
      single: vi.fn().mockResolvedValue({ data: createNoteEntity(), error: null }),
    };
    const mockClient = {
      from: vi.fn().mockReturnValue(mockQueryBuilder),
    } as unknown as SupabaseClient;

    await getNoteById(mockClient, TEST_USER_ID, TEST_NOTE_ID);

    expect(mockQueryBuilder.eq).toHaveBeenCalledWith('note_id', TEST_NOTE_ID);
    expect(mockQueryBuilder.eq).toHaveBeenCalledWith('user_id', TEST_USER_ID);
  });

  it('should throw NOTE_NOT_FOUND when note does not exist', async () => {
    const notFoundError = { code: 'PGRST116', message: 'Row not found' };
    const mockClient = createMockSupabaseClient({ selectError: notFoundError });

    await expect(
      getNoteById(mockClient, TEST_USER_ID, TEST_NOTE_ID)
    ).rejects.toThrow('NOTE_NOT_FOUND');
  });

  it('should throw NOTE_NOT_FOUND when note belongs to different user', async () => {
    const notFoundError = { code: 'PGRST116', message: 'Row not found' };
    const mockClient = createMockSupabaseClient({ selectError: notFoundError });

    await expect(
      getNoteById(mockClient, 'different-user-id', TEST_NOTE_ID)
    ).rejects.toThrow('NOTE_NOT_FOUND');
  });

  it('should rethrow non-PGRST116 database errors', async () => {
    const dbError = { code: 'CONNECTION_ERROR', message: 'Database unavailable' };
    const mockClient = createMockSupabaseClient({ selectError: dbError });

    await expect(
      getNoteById(mockClient, TEST_USER_ID, TEST_NOTE_ID)
    ).rejects.toEqual(dbError);
  });
});

// ============================================================================
// updateNoteContent Tests
// ============================================================================

describe('updateNoteContent', () => {
  it('should update note with new content and preserve previous content', async () => {
    const currentNote = createNoteEntity({ content: 'Original content' });
    const updatedNote = {
      note_id: TEST_NOTE_ID,
      title: 'Test Note',
      content: 'Updated content',
      updated_at: '2024-01-15T11:00:00.000Z',
    };

    const mockClient = createSequentialMockSupabaseClient([
      { data: currentNote, error: null }, // First call: fetch current note
      { data: updatedNote, error: null }, // Second call: update note
    ]);

    const result = await updateNoteContent(
      mockClient,
      TEST_USER_ID,
      TEST_NOTE_ID,
      { content: 'Updated content' }
    );

    expect(result).toEqual({
      note_id: TEST_NOTE_ID,
      title: 'Test Note',
      content: 'Updated content',
      updated_at: '2024-01-15T11:00:00.000Z',
    });
  });

  it('should update only title when content not provided', async () => {
    const currentNote = createNoteEntity({ content: 'Keep this content' });
    const updatedNote = {
      note_id: TEST_NOTE_ID,
      title: 'New Title',
      content: 'Keep this content',
      updated_at: TEST_TIMESTAMP,
    };

    const mockClient = createSequentialMockSupabaseClient([
      { data: currentNote, error: null },
      { data: updatedNote, error: null },
    ]);

    const result = await updateNoteContent(
      mockClient,
      TEST_USER_ID,
      TEST_NOTE_ID,
      { title: 'New Title' }
    );

    expect(result.title).toBe('New Title');
    expect(result.content).toBe('Keep this content');
  });

  it('should update only content when title not provided', async () => {
    const currentNote = createNoteEntity({ title: 'Keep this title', content: 'Old content' });
    const updatedNote = {
      note_id: TEST_NOTE_ID,
      title: 'Keep this title',
      content: 'New content',
      updated_at: TEST_TIMESTAMP,
    };

    const mockClient = createSequentialMockSupabaseClient([
      { data: currentNote, error: null },
      { data: updatedNote, error: null },
    ]);

    const result = await updateNoteContent(
      mockClient,
      TEST_USER_ID,
      TEST_NOTE_ID,
      { content: 'New content' }
    );

    expect(result.title).toBe('Keep this title');
    expect(result.content).toBe('New content');
  });

  it('should update both title and content when both provided', async () => {
    const currentNote = createNoteEntity();
    const updatedNote = {
      note_id: TEST_NOTE_ID,
      title: 'Brand New Title',
      content: 'Brand New Content',
      updated_at: TEST_TIMESTAMP,
    };

    const mockClient = createSequentialMockSupabaseClient([
      { data: currentNote, error: null },
      { data: updatedNote, error: null },
    ]);

    const result = await updateNoteContent(
      mockClient,
      TEST_USER_ID,
      TEST_NOTE_ID,
      { title: 'Brand New Title', content: 'Brand New Content' }
    );

    expect(result.title).toBe('Brand New Title');
    expect(result.content).toBe('Brand New Content');
  });

  it('should throw NOTE_NOT_FOUND when note does not exist', async () => {
    const notFoundError = { code: 'PGRST116', message: 'Row not found' };
    const mockClient = createSequentialMockSupabaseClient([
      { data: null, error: notFoundError },
    ]);

    await expect(
      updateNoteContent(mockClient, TEST_USER_ID, TEST_NOTE_ID, { content: 'New' })
    ).rejects.toThrow('NOTE_NOT_FOUND');
  });

  it('should throw NOTE_NOT_FOUND when note belongs to different user', async () => {
    const notFoundError = { code: 'PGRST116', message: 'Row not found' };
    const mockClient = createSequentialMockSupabaseClient([
      { data: null, error: notFoundError },
    ]);

    await expect(
      updateNoteContent(mockClient, 'different-user', TEST_NOTE_ID, { content: 'New' })
    ).rejects.toThrow('NOTE_NOT_FOUND');
  });

  it('should rethrow fetch errors that are not PGRST116', async () => {
    const dbError = { code: 'TIMEOUT', message: 'Query timeout' };
    const mockClient = createSequentialMockSupabaseClient([
      { data: null, error: dbError },
    ]);

    await expect(
      updateNoteContent(mockClient, TEST_USER_ID, TEST_NOTE_ID, { content: 'New' })
    ).rejects.toEqual(dbError);
  });

  it('should rethrow update errors', async () => {
    const currentNote = createNoteEntity();
    const updateError = { code: 'VALIDATION', message: 'Invalid data' };

    const mockClient = createSequentialMockSupabaseClient([
      { data: currentNote, error: null },
      { data: null, error: updateError },
    ]);

    await expect(
      updateNoteContent(mockClient, TEST_USER_ID, TEST_NOTE_ID, { content: 'New' })
    ).rejects.toEqual(updateError);
  });
});

// ============================================================================
// deleteNote Tests
// ============================================================================

describe('deleteNote', () => {
  it('should delete note successfully', async () => {
    const mockClient = createMockSupabaseClient({ deleteError: null });

    await expect(
      deleteNote(mockClient, TEST_USER_ID, TEST_NOTE_ID)
    ).resolves.toBeUndefined();
  });

  it('should call delete with correct filters', async () => {
    const mockDeleteBuilder = {
      eq: vi.fn().mockReturnThis(),
    };
    mockDeleteBuilder.eq.mockReturnValue({
      eq: vi.fn().mockResolvedValue({ data: null, error: null }),
    });

    const mockQueryBuilder = {
      delete: vi.fn().mockReturnValue(mockDeleteBuilder),
    };
    const mockClient = {
      from: vi.fn().mockReturnValue(mockQueryBuilder),
    } as unknown as SupabaseClient;

    await deleteNote(mockClient, TEST_USER_ID, TEST_NOTE_ID);

    expect(mockClient.from).toHaveBeenCalledWith('notes');
    expect(mockDeleteBuilder.eq).toHaveBeenCalledWith('note_id', TEST_NOTE_ID);
  });

  it('should throw error when database delete fails', async () => {
    const dbError = { code: 'FK_VIOLATION', message: 'Foreign key constraint' };
    const mockClient = createMockSupabaseClient({ deleteError: dbError });

    await expect(
      deleteNote(mockClient, TEST_USER_ID, TEST_NOTE_ID)
    ).rejects.toEqual(dbError);
  });
});

// ============================================================================
// undoNoteUpdate Tests
// ============================================================================

describe('undoNoteUpdate', () => {
  it('should restore previous content and return undo DTO', async () => {
    const currentNote = {
      note_id: TEST_NOTE_ID,
      user_id: TEST_USER_ID,
      previous_content: 'Previous version of content',
    };
    const restoredNote = {
      note_id: TEST_NOTE_ID,
      content: 'Previous version of content',
      updated_at: '2024-01-15T12:00:00.000Z',
    };

    const mockClient = createSequentialMockSupabaseClient([
      { data: currentNote, error: null },
      { data: restoredNote, error: null },
    ]);

    const result = await undoNoteUpdate(mockClient, TEST_USER_ID, TEST_NOTE_ID);

    expect(result).toEqual({
      note_id: TEST_NOTE_ID,
      content: 'Previous version of content',
      updated_at: '2024-01-15T12:00:00.000Z',
    });
  });

  it('should throw NOTE_NOT_FOUND when note does not exist', async () => {
    const notFoundError = { code: 'PGRST116', message: 'Row not found' };
    const mockClient = createSequentialMockSupabaseClient([
      { data: null, error: notFoundError },
    ]);

    await expect(
      undoNoteUpdate(mockClient, TEST_USER_ID, TEST_NOTE_ID)
    ).rejects.toThrow('NOTE_NOT_FOUND');
  });

  it('should throw NOTE_NOT_FOUND when note belongs to different user', async () => {
    const notFoundError = { code: 'PGRST116', message: 'Row not found' };
    const mockClient = createSequentialMockSupabaseClient([
      { data: null, error: notFoundError },
    ]);

    await expect(
      undoNoteUpdate(mockClient, 'different-user', TEST_NOTE_ID)
    ).rejects.toThrow('NOTE_NOT_FOUND');
  });

  it('should throw NO_PREVIOUS_CONTENT when no previous content exists', async () => {
    const currentNote = {
      note_id: TEST_NOTE_ID,
      user_id: TEST_USER_ID,
      previous_content: null,
    };

    const mockClient = createSequentialMockSupabaseClient([
      { data: currentNote, error: null },
    ]);

    await expect(
      undoNoteUpdate(mockClient, TEST_USER_ID, TEST_NOTE_ID)
    ).rejects.toThrow('NO_PREVIOUS_CONTENT');
  });

  it('should throw NO_PREVIOUS_CONTENT when previous_content is empty string', async () => {
    const currentNote = {
      note_id: TEST_NOTE_ID,
      user_id: TEST_USER_ID,
      previous_content: '',
    };

    const mockClient = createSequentialMockSupabaseClient([
      { data: currentNote, error: null },
    ]);

    await expect(
      undoNoteUpdate(mockClient, TEST_USER_ID, TEST_NOTE_ID)
    ).rejects.toThrow('NO_PREVIOUS_CONTENT');
  });

  it('should rethrow fetch errors that are not PGRST116', async () => {
    const dbError = { code: 'PERMISSION', message: 'Access denied' };
    const mockClient = createSequentialMockSupabaseClient([
      { data: null, error: dbError },
    ]);

    await expect(
      undoNoteUpdate(mockClient, TEST_USER_ID, TEST_NOTE_ID)
    ).rejects.toEqual(dbError);
  });

  it('should rethrow update errors during restore', async () => {
    const currentNote = {
      note_id: TEST_NOTE_ID,
      user_id: TEST_USER_ID,
      previous_content: 'Previous content',
    };
    const updateError = { code: 'CONSTRAINT', message: 'Constraint violation' };

    const mockClient = createSequentialMockSupabaseClient([
      { data: currentNote, error: null },
      { data: null, error: updateError },
    ]);

    await expect(
      undoNoteUpdate(mockClient, TEST_USER_ID, TEST_NOTE_ID)
    ).rejects.toEqual(updateError);
  });

  it('should clear previous_content after successful undo', async () => {
    const currentNote = {
      note_id: TEST_NOTE_ID,
      user_id: TEST_USER_ID,
      previous_content: 'Old content to restore',
    };

    let capturedUpdatePayload: unknown = null;

    const mockQueryBuilder = {
      select: vi.fn().mockReturnThis(),
      eq: vi.fn().mockReturnThis(),
      single: vi.fn().mockResolvedValue({ data: currentNote, error: null }),
      update: vi.fn().mockImplementation((payload) => {
        capturedUpdatePayload = payload;
        return {
          eq: vi.fn().mockReturnThis(),
          select: vi.fn().mockReturnThis(),
          single: vi.fn().mockResolvedValue({
            data: {
              note_id: TEST_NOTE_ID,
              content: 'Old content to restore',
              updated_at: TEST_TIMESTAMP,
            },
            error: null,
          }),
        };
      }),
    };

    const mockClient = {
      from: vi.fn().mockReturnValue(mockQueryBuilder),
    } as unknown as SupabaseClient;

    await undoNoteUpdate(mockClient, TEST_USER_ID, TEST_NOTE_ID);

    expect(capturedUpdatePayload).toEqual({
      content: 'Old content to restore',
      previous_content: null,
    });
  });
});

// ============================================================================
// Mapping Functions Integration Tests
// ============================================================================

describe('Mapping Functions (via service calls)', () => {
  describe('mapNoteToSummaryDTO', () => {
    it('should map note entity to summary DTO with only required fields', async () => {
      const noteWithExtraFields = {
        note_id: TEST_NOTE_ID,
        user_id: TEST_USER_ID,
        title: 'Summary Test',
        content: 'Should not appear in summary',
        previous_content: 'Also should not appear',
        created_at: TEST_TIMESTAMP,
        updated_at: TEST_TIMESTAMP,
      };
      const mockClient = createMockSupabaseClient({ selectData: [noteWithExtraFields] });

      const result = await listNotes(mockClient, TEST_USER_ID, { sort: 'title', order: 'asc' });

      expect(result[0]).toEqual({
        note_id: TEST_NOTE_ID,
        title: 'Summary Test',
        created_at: TEST_TIMESTAMP,
        updated_at: TEST_TIMESTAMP,
      });
      expect(result[0]).not.toHaveProperty('content');
      expect(result[0]).not.toHaveProperty('previous_content');
      expect(result[0]).not.toHaveProperty('user_id');
    });
  });

  describe('mapNoteToDTO', () => {
    it('should map note entity to DTO excluding user_id and previous_content', async () => {
      const noteEntity = createNoteEntity();
      const mockClient = createMockSupabaseClient({ selectData: noteEntity });

      const result = await getNoteById(mockClient, TEST_USER_ID, TEST_NOTE_ID);

      expect(result).toEqual({
        note_id: TEST_NOTE_ID,
        title: 'Test Note',
        content: '# Test Note\n\nThis is test content.',
        created_at: TEST_TIMESTAMP,
        updated_at: TEST_TIMESTAMP,
      });
      expect(result).not.toHaveProperty('user_id');
      expect(result).not.toHaveProperty('previous_content');
    });
  });

  describe('mapNoteToCreatedDTO', () => {
    it('should map created note entity including user_id but excluding previous_content', async () => {
      const insertedNote = createNoteEntity();
      const mockClient = createMockSupabaseClient({ insertData: insertedNote });

      const result = await createNote(mockClient, TEST_USER_ID, { title: 'Created Note' });

      expect(result).toHaveProperty('user_id', TEST_USER_ID);
      expect(result).not.toHaveProperty('previous_content');
    });
  });

  describe('mapNoteToUpdatedDTO', () => {
    it('should map updated note entity with only relevant fields', async () => {
      const currentNote = createNoteEntity();
      const updatedNote = {
        note_id: TEST_NOTE_ID,
        title: 'Updated Title',
        content: 'Updated Content',
        updated_at: '2024-01-15T14:00:00.000Z',
      };

      const mockClient = createSequentialMockSupabaseClient([
        { data: currentNote, error: null },
        { data: updatedNote, error: null },
      ]);

      const result = await updateNoteContent(
        mockClient,
        TEST_USER_ID,
        TEST_NOTE_ID,
        { title: 'Updated Title', content: 'Updated Content' }
      );

      expect(result).toEqual({
        note_id: TEST_NOTE_ID,
        title: 'Updated Title',
        content: 'Updated Content',
        updated_at: '2024-01-15T14:00:00.000Z',
      });
      expect(result).not.toHaveProperty('user_id');
      expect(result).not.toHaveProperty('created_at');
      expect(result).not.toHaveProperty('previous_content');
    });
  });

  describe('mapNoteToUndoDTO', () => {
    it('should map undo response with only note_id, content, and updated_at', async () => {
      const currentNote = {
        note_id: TEST_NOTE_ID,
        user_id: TEST_USER_ID,
        previous_content: 'Restored content',
      };
      const restoredNote = {
        note_id: TEST_NOTE_ID,
        content: 'Restored content',
        updated_at: '2024-01-15T15:00:00.000Z',
      };

      const mockClient = createSequentialMockSupabaseClient([
        { data: currentNote, error: null },
        { data: restoredNote, error: null },
      ]);

      const result = await undoNoteUpdate(mockClient, TEST_USER_ID, TEST_NOTE_ID);

      expect(result).toEqual({
        note_id: TEST_NOTE_ID,
        content: 'Restored content',
        updated_at: '2024-01-15T15:00:00.000Z',
      });
      expect(result).not.toHaveProperty('user_id');
      expect(result).not.toHaveProperty('title');
      expect(result).not.toHaveProperty('previous_content');
    });
  });
});


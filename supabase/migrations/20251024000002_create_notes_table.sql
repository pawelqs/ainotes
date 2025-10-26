-- Migration: Create notes table
-- Purpose: Store user-created notes with versioning support
-- Affected tables: notes
-- Dependencies: Requires auth.users table and public.profiles table

-- Create notes table
-- This table stores all notes created by users with support for content versioning
create table public.notes (
  -- Primary key with auto-generated UUID
  note_id uuid primary key default gen_random_uuid(),
  
  -- Foreign key to auth.users
  -- ON DELETE CASCADE ensures all user notes are deleted when user is deleted
  user_id uuid not null references auth.users(id) on delete cascade,
  
  -- Note content fields
  title text not null default '',
  content text not null default '',
  
  -- Version tracking: stores previous version of content for undo functionality
  previous_content text,
  
  -- Timestamp tracking
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Create index on user_id for efficient queries filtering by user
-- This optimizes queries like: SELECT * FROM notes WHERE user_id = ?
create index idx_notes_user_id on public.notes(user_id);

-- Create index on title for efficient search operations
-- This optimizes queries like: SELECT * FROM notes WHERE title ILIKE ?
create index idx_notes_title on public.notes(title);

-- Row Level Security (RLS) - DISABLED for development
-- TODO: Enable RLS and configure proper policies for production
-- alter table public.notes enable row level security;

-- RLS Policy: Allow authenticated users to view their own notes
-- Policy applies to SELECT operations only
-- DISABLED
-- create policy "Users can view their own notes"
--   on public.notes
--   for select
--   to authenticated
--   using (auth.uid() = user_id);

-- RLS Policy: Allow authenticated users to insert their own notes
-- Policy applies to INSERT operations only
-- DISABLED
-- create policy "Users can insert their own notes"
--   on public.notes
--   for insert
--   to authenticated
--   with check (auth.uid() = user_id);

-- RLS Policy: Allow authenticated users to update their own notes
-- Policy applies to UPDATE operations only
-- DISABLED
-- create policy "Users can update their own notes"
--   on public.notes
--   for update
--   to authenticated
--   using (auth.uid() = user_id)
--   with check (auth.uid() = user_id);

-- RLS Policy: Allow authenticated users to delete their own notes
-- Policy applies to DELETE operations only
-- Note: This is permanent deletion as per MVP requirements (no soft deletes)
-- DISABLED
-- create policy "Users can delete their own notes"
--   on public.notes
--   for delete
--   to authenticated
--   using (auth.uid() = user_id);

-- Create trigger to automatically update updated_at on note modifications
-- Trigger fires BEFORE each UPDATE operation on the notes table
-- Reuses the handle_updated_at() function created in the profiles migration
create trigger set_updated_at
  before update on public.notes
  for each row
  execute function public.handle_updated_at();

-- Add comments to table and columns for documentation
comment on table public.notes is 'User-created notes with content versioning support';
comment on column public.notes.note_id is 'Unique identifier for the note, used in API responses';
comment on column public.notes.previous_content is 'Stores previous version of content for undo functionality';
comment on column public.notes.title is 'Note title, defaults to empty string for new notes';
comment on column public.notes.content is 'Main note content in text format';


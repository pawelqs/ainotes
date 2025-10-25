-- Migration: Create profiles table
-- Purpose: Store user-specific application settings with one-to-one relationship to auth.users
-- Affected tables: profiles
-- Dependencies: Requires auth.users table from Supabase Auth

-- Create profiles table
-- This table extends the auth.users table with application-specific settings
create table public.profiles (
  -- Primary key and foreign key to auth.users
  -- ON DELETE CASCADE ensures profile is deleted when user is deleted
  user_id uuid primary key references auth.users(id) on delete cascade,
  
  -- LLM configuration settings
  llm_model varchar(255) not null default '',
  llm_temperature numeric(2, 1) not null default 1.0 
    check (llm_temperature >= 0.0 and llm_temperature <= 2.0),
  
  -- Timestamp tracking
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Row Level Security (RLS) - DISABLED for development
-- TODO: Enable RLS and configure proper policies for production
-- alter table public.profiles enable row level security;

-- RLS Policy: Allow authenticated users to view their own profile
-- Policy applies to SELECT operations only
-- DISABLED
-- create policy "Users can view their own profile"
--   on public.profiles
--   for select
--   to authenticated
--   using (auth.uid() = user_id);

-- RLS Policy: Allow authenticated users to insert their own profile
-- Policy applies to INSERT operations only
-- DISABLED
-- create policy "Users can insert their own profile"
--   on public.profiles
--   for insert
--   to authenticated
--   with check (auth.uid() = user_id);

-- RLS Policy: Allow authenticated users to update their own profile
-- Policy applies to UPDATE operations only
-- DISABLED
-- create policy "Users can update their own profile"
--   on public.profiles
--   for update
--   to authenticated
--   using (auth.uid() = user_id)
--   with check (auth.uid() = user_id);

-- RLS Policy: Allow authenticated users to delete their own profile
-- Policy applies to DELETE operations only
-- Note: In practice, profiles are typically deleted via cascade when user is deleted
-- DISABLED
-- create policy "Users can delete their own profile"
--   on public.profiles
--   for delete
--   to authenticated
--   using (auth.uid() = user_id);

-- Create function to automatically update updated_at timestamp
-- This function will be called by trigger on UPDATE operations
create or replace function public.handle_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- Create trigger to automatically update updated_at on profile modifications
-- Trigger fires BEFORE each UPDATE operation on the profiles table
create trigger set_updated_at
  before update on public.profiles
  for each row
  execute function public.handle_updated_at();

-- Create function to automatically create profile for new users
-- This function will be called by trigger when a new user signs up
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
as $$
begin
  insert into public.profiles (user_id)
  values (new.id);
  return new;
end;
$$;

-- Create trigger to automatically create profile when user signs up
-- Trigger fires AFTER each INSERT operation on auth.users table
create trigger on_auth_user_created
  after insert on auth.users
  for each row
  execute function public.handle_new_user();

-- Add comment to table for documentation
comment on table public.profiles is 'User-specific application settings with one-to-one relationship to auth.users';
comment on column public.profiles.llm_model is 'Default LLM model for user interactions';
comment on column public.profiles.llm_temperature is 'Temperature setting for LLM responses (0.0-2.0)';


import { createClient } from '@supabase/supabase-js';

import type { Database } from './database.types.ts';

// Server client - używany w middleware, API endpoints i stronach Astro
// Używa zmiennych bez prefiksu PUBLIC_ (dostępne tylko server-side)

const supabaseUrl = import.meta.env.SUPABASE_URL;
const supabaseAnonKey = import.meta.env.SUPABASE_KEY;

if (!supabaseUrl || !supabaseAnonKey) {
  throw new Error(
    'Missing Supabase environment variables. Please check SUPABASE_URL and SUPABASE_KEY in your .env file.',
  );
}

export const supabaseClient = createClient<Database>(supabaseUrl, supabaseAnonKey);

export type SupabaseClient = typeof supabaseClient;

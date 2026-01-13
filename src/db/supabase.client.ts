import { createClient } from "@supabase/supabase-js";

import type { Database } from "./database.types.ts";

// Browser client - używany wyłącznie w komponentach React po stronie klienta.
// Nie używaj tego klienta w middleware ani w endpointach API.
// Do zapytań serwerowych użyj klienta z `supabase.server.ts`.
//
const supabaseUrl = import.meta.env.SUPABASE_URL;
const supabaseAnonKey = import.meta.env.SUPABASE_KEY;

if (!supabaseUrl || !supabaseAnonKey) {
  throw new Error(
    "Missing Supabase environment variables. Please check SUPABASE_URL and SUPABASE_KEY in your .env file."
  );
}

export const supabaseClient = createClient<Database>(supabaseUrl, supabaseAnonKey);

export type SupabaseClient = typeof supabaseClient;

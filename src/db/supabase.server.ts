import { createServerClient } from "@supabase/ssr";

import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "./database.types.ts";

const supabaseUrl = import.meta.env.SUPABASE_URL;
const supabaseAnonKey = import.meta.env.SUPABASE_KEY;

if (!supabaseUrl || !supabaseAnonKey) {
  throw new Error(
    "Missing Supabase environment variables. Please check SUPABASE_URL and SUPABASE_KEY in your .env file."
  );
}

export function createSupabaseServerClient(cookies: any, request: Request) {
  return createServerClient<Database>(supabaseUrl, supabaseAnonKey, {
    cookies: {
      getAll() {
        // Astro's cookies API doesn't have getAll(), so we parse from raw Cookie header
        const cookieHeader = request.headers.get('Cookie');
        if (!cookieHeader) {
          return [];
        }
        
        // Parse cookie header string into array of {name, value} objects
        return cookieHeader.split(';').map(cookie => {
          const [name, ...rest] = cookie.trim().split('=');
          const value = rest.join('='); // Handle values with '=' in them
          return { name, value };
        }).filter(cookie => cookie.name && cookie.value);
      },
      setAll(cookiesToSet) {
        cookiesToSet.forEach(({ name, value, options }) => {
          cookies.set(name, value, options ?? {});
        });
      },
    },
  });
}

export type SupabaseServerClient = SupabaseClient<Database>;

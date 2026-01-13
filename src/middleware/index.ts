import { defineMiddleware } from "astro:middleware";

import { createSupabaseServerClient } from "../db/supabase.server.ts";

// Trasy publiczne dostępne bez logowania
const PUBLIC_PATHS = ["/login", "/register"];

// Trasy które wymagają braku sesji (przekierowanie do /notes jeśli zalogowany)
const GUEST_ONLY_PATHS = ["/login", "/register"];

export const onRequest = defineMiddleware(async (context, next) => {
  const { url, redirect, locals, cookies, request } = context;

  // Utwórz klienta Supabase dla bieżącego żądania i udostępnij go w locals
  const supabase = createSupabaseServerClient(cookies, request);
  locals.supabase = supabase;

  // Pobierz aktualnego użytkownika z Supabase (na podstawie ciasteczek JWT)
  const {
    data: { user },
  } = await supabase.auth.getUser();

  // Jeśli użytkownik jest zalogowany, zapisz dane w locals
  if (user) {
    locals.user = {
      id: user.id,
      email: user.email,
    };
  }

  // API endpoints są zawsze publiczne (zarządzają własną autentykacją)
  const isApiRoute = url.pathname.startsWith("/api/");
  const isPublicPath = isApiRoute || PUBLIC_PATHS.includes(url.pathname);
  const isGuestOnlyPath = GUEST_ONLY_PATHS.includes(url.pathname);

  // Jeśli użytkownik jest zalogowany i próbuje dostać się do strony tylko dla gości
  if (user && isGuestOnlyPath) {
    return redirect("/notes");
  }

  // Jeśli użytkownik nie jest zalogowany i próbuje dostać się do chronionej trasy
  if (!user && !isPublicPath) {
    return redirect("/login");
  }

  return next();
});

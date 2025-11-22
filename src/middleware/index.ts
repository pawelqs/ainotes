import { defineMiddleware } from 'astro:middleware';

import { supabaseClient } from '../db/supabase.client.ts';

// Trasy publiczne dostępne bez logowania
const PUBLIC_PATHS = ['/login', '/register'];

// Trasy które wymagają braku sesji (przekierowanie do /notes jeśli zalogowany)
const GUEST_ONLY_PATHS = ['/login', '/register'];

export const onRequest = defineMiddleware(async (context, next) => {
  const { url, redirect, locals, cookies } = context;

  // Udostępnij klienta Supabase w locals
  locals.supabase = supabaseClient;

  // Odczytaj access token z cookie
  const accessToken = cookies.get('sb-access-token')?.value;
  const refreshToken = cookies.get('sb-refresh-token')?.value;

  let session = null;

  // Jeśli mamy access token, ustaw sesję w Supabase client
  if (accessToken && refreshToken) {
    const { data, error } = await supabaseClient.auth.setSession({
      access_token: accessToken,
      refresh_token: refreshToken,
    });

    if (!error && data.session) {
      session = data.session;

      // Jeśli token został odświeżony, zaktualizuj cookie
      if (data.session.access_token !== accessToken) {
        cookies.set('sb-access-token', data.session.access_token, {
          path: '/',
          httpOnly: true,
          secure: import.meta.env.PROD,
          sameSite: 'lax',
          maxAge: data.session.expires_in,
        });
      }
    }
  }

  // Jeśli użytkownik jest zalogowany, zapisz dane w locals
  if (session?.user) {
    locals.user = {
      id: session.user.id,
      email: session.user.email,
    };
  }

  // API endpoints są zawsze publiczne (zarządzają własną autentykacją)
  const isApiRoute = url.pathname.startsWith('/api/');
  const isPublicPath = isApiRoute || PUBLIC_PATHS.includes(url.pathname);
  const isGuestOnlyPath = GUEST_ONLY_PATHS.includes(url.pathname);

  // Jeśli użytkownik jest zalogowany i próbuje dostać się do strony tylko dla gości
  if (session && isGuestOnlyPath) {
    return redirect('/notes');
  }

  // Jeśli użytkownik nie jest zalogowany i próbuje dostać się do chronionej trasy
  if (!session && !isPublicPath) {
    return redirect('/login');
  }

  return next();
});


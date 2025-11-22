import type { APIRoute } from 'astro';
import { z } from 'zod';

const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(6),
});

export const POST: APIRoute = async ({ request, locals, cookies }) => {
  try {
    const body = await request.json();
    const { email, password } = loginSchema.parse(body);

    const supabase = locals.supabase;

    // Wywołaj Supabase Auth server-side
    const { data, error } = await supabase.auth.signInWithPassword({
      email,
      password,
    });

    if (error) {
      console.error('Login error:', error);
      return new Response(
        JSON.stringify({
          error: error.message.includes('Invalid login credentials')
            ? 'Nieprawidłowy email lub hasło'
            : error.message,
          type: 'auth_error',
        }),
        { status: 400, headers: { 'Content-Type': 'application/json' } },
      );
    }

    if (!data.session) {
      return new Response(
        JSON.stringify({
          error: 'Nie udało się utworzyć sesji',
          type: 'session_error',
        }),
        { status: 400, headers: { 'Content-Type': 'application/json' } },
      );
    }

    // Ustaw cookie z access_token i refresh_token
    cookies.set('sb-access-token', data.session.access_token, {
      path: '/',
      httpOnly: true,
      secure: import.meta.env.PROD,
      sameSite: 'lax',
      maxAge: data.session.expires_in,
    });

    cookies.set('sb-refresh-token', data.session.refresh_token, {
      path: '/',
      httpOnly: true,
      secure: import.meta.env.PROD,
      sameSite: 'lax',
      maxAge: 60 * 60 * 24 * 7, // 7 dni
    });

    return new Response(
      JSON.stringify({
        user: {
          id: data.user.id,
          email: data.user.email,
        },
      }),
      {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      },
    );
  } catch (error) {
    console.error('Login endpoint error:', error);

    if (error instanceof z.ZodError) {
      return new Response(
        JSON.stringify({
          error: 'Nieprawidłowe dane wejściowe',
          type: 'validation_error',
        }),
        { status: 400, headers: { 'Content-Type': 'application/json' } },
      );
    }

    return new Response(
      JSON.stringify({
        error: 'Wystąpił błąd serwera',
        type: 'server_error',
      }),
      { status: 500, headers: { 'Content-Type': 'application/json' } },
    );
  }
};


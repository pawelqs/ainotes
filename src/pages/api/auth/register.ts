import type { APIRoute } from 'astro';
import { z } from 'zod';

const registerSchema = z
  .object({
    email: z.string().email(),
    password: z.string().min(6),
    confirmPassword: z.string(),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: 'Hasła muszą być identyczne',
    path: ['confirmPassword'],
  });

export const POST: APIRoute = async ({ request, locals, cookies }) => {
  try {
    const body = await request.json();
    const validationResult = registerSchema.safeParse(body);

    if (!validationResult.success) {
      return new Response(
        JSON.stringify({
          error: validationResult.error.errors[0]?.message || 'Nieprawidłowe dane wejściowe',
          type: 'validation_error',
        }),
        { status: 400, headers: { 'Content-Type': 'application/json' } },
      );
    }

    const { email, password } = validationResult.data;
    const supabase = locals.supabase;

    // Rejestracja w Supabase Auth server-side
    const { data, error } = await supabase.auth.signUp({
      email,
      password,
    });

    if (error) {
      console.error('Registration error:', error);
      return new Response(
        JSON.stringify({
          error: error.message.includes('User already registered')
            ? 'Użytkownik z tym adresem email już istnieje'
            : error.message,
          type: 'auth_error',
        }),
        { status: 400, headers: { 'Content-Type': 'application/json' } },
      );
    }

    if (!data.session) {
      return new Response(
        JSON.stringify({
          error: 'Nie udało się utworzyć sesji po rejestracji',
          type: 'session_error',
        }),
        { status: 400, headers: { 'Content-Type': 'application/json' } },
      );
    }

    // Ustaw cookie z access_token i refresh_token (automatyczne logowanie po rejestracji)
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
    console.error('Registration endpoint error:', error);

    return new Response(
      JSON.stringify({
        error: 'Wystąpił błąd serwera',
        type: 'server_error',
      }),
      { status: 500, headers: { 'Content-Type': 'application/json' } },
    );
  }
};


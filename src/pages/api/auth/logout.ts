import type { APIRoute} from 'astro';

export const POST: APIRoute = async ({ locals, cookies }) => {
  try {
    const supabase = locals.supabase;

    // Wyloguj z Supabase Auth server-side
    const { error } = await supabase.auth.signOut();

    if (error) {
      console.error('Logout error:', error);
      return new Response(
        JSON.stringify({
          error: error.message,
          type: 'auth_error',
        }),
        { status: 400, headers: { 'Content-Type': 'application/json' } },
      );
    }

    // Usuń cookies sesji
    cookies.delete('sb-access-token', { path: '/' });
    cookies.delete('sb-refresh-token', { path: '/' });

    return new Response(JSON.stringify({ success: true }), {
      status: 200,
      headers: { 'Content-Type': 'application/json' },
    });
  } catch (error) {
    console.error('Logout endpoint error:', error);

    return new Response(
      JSON.stringify({
        error: 'Wystąpił błąd serwera',
        type: 'server_error',
      }),
      { status: 500, headers: { 'Content-Type': 'application/json' } },
    );
  }
};


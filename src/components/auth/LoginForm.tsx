import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useAuth } from '@/components/hooks/useAuth';

// Schema walidacji
const loginSchema = z.object({
  email: z.string().email('Nieprawidłowy format adresu e-mail'),
  password: z.string().min(6, 'Hasło musi mieć co najmniej 6 znaków'),
});

type LoginFormData = z.infer<typeof loginSchema>;

export default function LoginForm() {
  const { login, error, isLoading } = useAuth();

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<LoginFormData>({
    resolver: zodResolver(loginSchema),
  });

  const onSubmit = async (data: LoginFormData) => {
    try {
      await login(data);
      // Przekierowanie po pomyślnym logowaniu
      window.location.href = '/notes';
    } catch (err) {
      // Błąd jest już obsługiwany przez useAuth
      console.error('Login failed:', err);
    }
  };

  return (
    <div className="w-full space-y-6">
      <div className="space-y-2 text-center">
        <h2 className="text-2xl font-semibold tracking-tight text-foreground">
          Zaloguj się
        </h2>
        <p className="text-sm text-muted-foreground">
          Wprowadź swoje dane, aby uzyskać dostęp do aplikacji
        </p>
      </div>

      <form
        method="POST"
        onSubmit={handleSubmit(onSubmit)}
        className="space-y-4"
        data-testid="login-form"
      >
        {error && (
          <div
            className="rounded-md bg-destructive/10 border border-destructive/20 p-3 text-sm text-destructive"
            data-testid="login-error"
          >
            {error}
          </div>
        )}

        <div className="space-y-2">
          <Label htmlFor="email">Adres e-mail</Label>
          <Input
            id="email"
            type="email"
            placeholder="twoj@email.com"
            {...register('email')}
            aria-invalid={!!errors.email}
            disabled={isLoading}
          />
          {errors.email && (
            <p className="text-sm text-destructive" data-testid="login-email-error">
              {errors.email.message}
            </p>
          )}
        </div>

        <div className="space-y-2">
          <Label htmlFor="password">Hasło</Label>
          <Input
            id="password"
            type="password"
            placeholder="••••••••"
            {...register('password')}
            aria-invalid={!!errors.password}
            disabled={isLoading}
          />
          {errors.password && (
            <p className="text-sm text-destructive" data-testid="login-password-error">
              {errors.password.message}
            </p>
          )}
        </div>

        <Button type="submit" className="w-full" disabled={isLoading}>
          {isLoading ? 'Logowanie...' : 'Zaloguj się'}
        </Button>
      </form>

      <div className="text-center text-sm text-muted-foreground">
        Nie masz konta?{' '}
        <a href="/register" className="text-primary hover:underline">
          Zarejestruj się
        </a>
      </div>
    </div>
  );
}


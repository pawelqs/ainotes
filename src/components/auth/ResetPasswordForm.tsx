// Reset Password - nie jest dostępny w MVP
// Ta funkcjonalność zostanie dodana w przyszłych wersjach

export default function ResetPasswordForm() {
  return (
    <div className="w-full space-y-6">
      <div className="space-y-2 text-center">
        <h2 className="text-2xl font-semibold tracking-tight text-foreground">
          Resetowanie hasła
        </h2>
        <p className="text-sm text-muted-foreground">
          Ta funkcjonalność jest obecnie niedostępna w wersji MVP
        </p>
      </div>

      <div className="rounded-md bg-muted border p-4 text-sm">
        <p className="text-center text-muted-foreground">
          Jeśli potrzebujesz zresetować hasło, skontaktuj się z administratorem.
        </p>
      </div>

      <div className="text-center text-sm text-muted-foreground">
        <a href="/login" className="text-primary hover:underline">
          Powrót do logowania
        </a>
      </div>
    </div>
  );
}

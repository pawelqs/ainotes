// Update Password - nie jest dostępny w MVP
// Ta funkcjonalność zostanie dodana w przyszłych wersjach (reset hasła flow)

export default function UpdatePasswordForm() {
  return (
    <div className="w-full space-y-6">
      <div className="space-y-2 text-center">
        <h2 className="text-2xl font-semibold tracking-tight text-foreground">
          Zmiana hasła
        </h2>
        <p className="text-sm text-muted-foreground">
          Ta funkcjonalność jest obecnie niedostępna w wersji MVP
        </p>
      </div>

      <div className="rounded-md bg-muted border p-4 text-sm">
        <p className="text-center text-muted-foreground">
          Funkcja zmiany hasła zostanie dodana w przyszłych wersjach aplikacji.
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

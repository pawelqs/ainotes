# Specyfikacja Techniczna - Moduł Uwierzytelniania dla Aplikacji ainotes

## 1. Wprowadzenie

Niniejszy dokument opisuje architekturę i szczegóły implementacyjne modułu uwierzytelniania, autoryzacji oraz zarządzania kontem użytkownika w aplikacji `ainotes`. Rozwiązanie opiera się na wymaganiach `US-001a` - `US-001d` z dokumentu PRD oraz wykorzystuje `Supabase Auth` jako dostawcę usług autentykacji, zintegrowanego z frameworkiem `Astro` w trybie renderowania po stronie serwera (SSR).

### Architektura Server-Side Auth

```
React Components → Auth Service → API Endpoints → Supabase Auth
                                        ↓
                                   HTTP Cookies
                                        ↓
                                   Middleware
```

## 2. Architektura Interfejsu Użytkownika (Frontend)

Interfejs użytkownika zostanie podzielony na dwie główne strefy: publiczną (dla niezalogowanych użytkowników) i prywatną (dla zalogowanych).

### 2.1. Układy (Layouts)

-   **`src/layouts/AuthLayout.astro` (nowy)**
    -   **Opis:** Minimalistyczny layout przeznaczony dla stron publicznych (logowanie, rejestracja, odzyskiwanie hasła). Będzie zawierał logo aplikacji i centrowany kontener na formularze, bez elementów nawigacyjnych charakterystycznych dla zalogowanego użytkownika (np. lista notatek).
    -   **Komponenty:** Będzie renderował przekazane w slocie komponenty formularzy React.

-   **`src/layouts/Layout.astro` (modyfikacja istniejącego)**
    -   **Opis:** Istniejący główny layout aplikacji, używany po zalogowaniu na stronie `/notes`.
    -   **Zmiany:** Zostanie do niego dodany komponent `LogoutButton.tsx` w widocznym miejscu (np. w nagłówku lub menu użytkownika), który pozwoli na zakończenie sesji. Layout będzie otrzymywał dane o zalogowanym użytkowniku z `Astro.locals` i renderował przycisk wylogowania tylko dla zalogowanych użytkowników.

### 2.2. Strony (Pages)

Nowe strony związane z uwierzytelnianiem będą wykorzystywać `AuthLayout.astro`.

-   **`src/pages/index.astro` (modyfikacja istniejącej)**
    -   **Opis:** Strona główna aplikacji. Powinna przekierowywać zalogowanych użytkowników do `/notes`, a niezalogowanych do `/login`.
    -   **Logika:** W części serwerowej strony (frontmatter) sprawdzi czy użytkownik jest zalogowany poprzez `Astro.locals.session` i wykona odpowiednie przekierowanie za pomocą `Astro.redirect()`.

-   **`src/pages/login.astro` (nowa)**
    -   **Opis:** Strona logowania, domyślna dla niezalogowanych użytkowników próbujących uzyskać dostęp do chronionych zasobów.
    -   **Zawartość:** Będzie renderować komponent `LoginForm.tsx` (`client:load`). Zawierać będzie również link do strony rejestracji (`/register`) i resetowania hasła (`/reset-password`).

-   **`src/pages/register.astro` (nowa)**
    -   **Opis:** Strona rejestracji nowego użytkownika.
    -   **Zawartość:** Będzie renderować komponent `RegisterForm.tsx` (`client:load`) oraz link powrotny do strony logowania (`/login`).

-   **`src/pages/reset-password.astro` (nowa)**
    -   **Opis:** Strona umożliwiająca zainicjowanie procesu odzyskiwania hasła.
    -   **Zawartość:** Będzie renderować komponent `ResetPasswordForm.tsx` (`client:load`).

-   **`src/pages/update-password.astro` (nowa)**
    -   **Opis:** Strona, na którą użytkownik jest przekierowywany z linku w mailu resetującym hasło. Umożliwi ustawienie nowego hasła.
    -   **Zawartość:** Będzie renderować komponent `UpdatePasswordForm.tsx` (`client:load`).

-   **`src/pages/notes.astro` (modyfikacja istniejącej)**
    -   **Opis:** Główna strona aplikacji dla zalogowanych użytkowników, zawierająca interfejs do zarządzania notatkami.
    -   **Ochrona:** Middleware zapewni, że tylko zalogowani użytkownicy mają dostęp do tej strony.

-   **`src/pages/api/auth/callback.ts` (nowy endpoint API)**
    -   **Opis:** Endpoint API po stronie serwera, który obsłuży przekierowanie zwrotne z Supabase po potwierdzeniu adresu e-mail lub resecie hasła. Jego zadaniem będzie wymiana kodu autoryzacyjnego na sesję użytkownika.
    -   **Format:** Standardowy endpoint API Astro z eksportowaną funkcją `GET`.
    -   **Status:** Do implementacji w post-MVP (reset hasła).

-   **`src/pages/api/auth/login.ts` (nowy endpoint API)**
    -   **Opis:** POST endpoint do logowania użytkownika.
    -   **Logika:** Wywołuje `supabase.auth.signInWithPassword()`, ustawia HTTPOnly cookies (`sb-access-token`, `sb-refresh-token`), zwraca dane użytkownika.

-   **`src/pages/api/auth/register.ts` (nowy endpoint API)**
    -   **Opis:** POST endpoint do rejestracji użytkownika.
    -   **Logika:** Wywołuje `supabase.auth.signUp()`, ustawia HTTPOnly cookies, automatyczne logowanie po rejestracji.

-   **`src/pages/api/auth/logout.ts` (nowy endpoint API)**
    -   **Opis:** POST endpoint do wylogowania użytkownika.
    -   **Logika:** Wywołuje `supabase.auth.signOut()`, usuwa cookies, zwraca sukces.

### 2.3. Komponenty (React)

Komponenty formularzy będą umieszczone w `src/components/auth/`. Zostaną zbudowane przy użyciu `shadcn/ui` (dla `Input`, `Button`, `Label`) oraz bibliotek `react-hook-form` i `zod` do zarządzania stanem i walidacji.

-   **`src/components/auth/LoginForm.tsx`**
    -   **Pola:** `email`, `password`.
    -   **Logika:** Hook `useAuth` wywołuje `authService.login()`, który wysyła request do `/api/auth/login` (server-side). Po pomyślnym logowaniu wykonuje przekierowanie do `/notes`. W przypadku błędu, wyświetli komunikat (np. "Nieprawidłowe dane logowania").

-   **`src/components/auth/RegisterForm.tsx`**
    -   **Pola:** `email`, `password`, `confirmPassword`.
    -   **Logika:** Hook `useAuth` wywołuje `authService.register()`, który wysyła request do `/api/auth/register`. Email confirmation jest **wyłączony** (MVP). Po rejestracji następuje automatyczne logowanie i przekierowanie do `/notes`.

-   **`src/components/auth/ResetPasswordForm.tsx`**
    -   **Pola:** `email`.
    -   **Logika:** Placeholder (nie aktywny w MVP). Wywołuje `supabase.auth.resetPasswordForEmail()`. Po wysłaniu formularza wyświetli komunikat o wysłaniu linku resetującego na podany adres.
    -   **Status:** Do implementacji w post-MVP.

-   **`src/components/auth/UpdatePasswordForm.tsx`**
    -   **Pola:** `password`, `confirmPassword`.
    -   **Logika:** Placeholder (nie aktywny w MVP). Komponent nasłuchuje na zmiany stanu autentykacji. Po załadowaniu strony, Supabase SDK automatycznie przetworzy token z URL. Po pomyślnym zalogowaniu, komponent umożliwi wywołanie `supabase.auth.updateUser()` z nowym hasłem.
    -   **Status:** Do implementacji w post-MVP.

-   **`src/components/auth/LogoutButton.tsx`**
    -   **Logika:** Hook `useAuth` wywołuje `authService.logout()`, który wysyła request do `/api/auth/logout`. Endpoint wywołuje `supabase.auth.signOut()`, usuwa cookies i wykonuje przekierowanie do `/login`.

### 2.4. Logika Auth (Client-side)

-   **`src/components/hooks/useAuth.ts`** - Hook zarządzania stanem autentykacji
    -   Zarządza stanem logowania/rejestracji/wylogowania
    -   Wywołuje metody z `auth.service.ts`
    -   Obsługuje błędy i komunikaty

-   **`src/lib/services/auth.service.ts`** - Service komunikacji z API
    -   `login(email, password)` → POST `/api/auth/login`
    -   `register(email, password)` → POST `/api/auth/register`
    -   `logout()` → POST `/api/auth/logout`

### 2.5. Walidacja i Obsługa Błędów

-   **Walidacja po stronie klienta:**
    -   `zod` zostanie użyty do zdefiniowania schematów walidacji dla każdego formularza (np. poprawność formatu e-mail, minimalna długość hasła, zgodność haseł).
    -   `react-hook-form` zintegrowany z `zod` będzie wyświetlał komunikaty o błędach w czasie rzeczywistym pod odpowiednimi polami.
-   **Obsługa błędów z API:**
    -   Błędy zwracane przez Supabase Auth (np. "User already registered", "Invalid login credentials") będą przechwytywane w blokach `try...catch` i wyświetlane użytkownikowi w czytelnej formie nad formularzem.

## 3. Logika Backendowa

Logika po stronie serwera zostanie zaimplementowana głównie w Astro Middleware, aby zapewnić ochronę tras i zarządzanie sesją w kontekście SSR.

### 3.1. Astro Middleware (`src/middleware/index.ts`)

Plik middleware jest kluczowym elementem systemu autentykacji.

-   **Odpowiedzialności:**
    1.  Na każdym żądaniu odczytuje cookies: `sb-access-token`, `sb-refresh-token`
    2.  Wywołuje `supabase.auth.setSession()` aby zrekonstruować sesję
    3.  Zapisuje dane użytkownika w `Astro.locals.user`
    4.  Zaimplementuje logikę ochrony tras:
        -   **`/api/*`** - zawsze publiczne (własna autentykacja w endpointach)
        -   **`/login`, `/register`** - publiczne, przekierowanie do `/notes` jeśli użytkownik jest zalogowany
        -   **`/reset-password`, `/update-password`** - publiczne (do post-MVP)
        -   **Wszystkie pozostałe trasy** (w tym `/`, `/notes`) wymagają zalogowania - jeśli użytkownik nie ma sesji, zostanie przekierowany do `/login`.
    5.  Przechwyci odpowiedź i zaktualizuje ciasteczka sesji, jeśli Supabase je zmodyfikował.

**UWAGA:** Middleware NIE może przekierowywać API endpoints przed ich wykonaniem - to powoduje błąd "Unexpected token '<', "<!DOCTYPE "... is not valid JSON".

### 3.2. Struktura Danych i Endpointy

-   **Model użytkownika:** Korzystamy bezpośrednio z modelu użytkownika dostarczanego przez Supabase Auth (typ `User` z `@supabase/supabase-js`). Nie ma potrzeby tworzenia dodatkowych tabel na potrzeby samego uwierzytelniania. Dane użytkownika są dostępne przez `Astro.locals.user`.

-   **Endpointy API:**
    -   `POST /api/auth/login` - logowanie użytkownika
    -   `POST /api/auth/register` - rejestracja użytkownika
    -   `POST /api/auth/logout` - wylogowanie użytkownika
    -   `GET /api/auth/callback` - wymiana kodu na sesję (do post-MVP)

Wszystkie endpointy ustawiają HTTPOnly cookies (`sb-access-token`, `sb-refresh-token`) do zarządzania sesją.

## 4. System Autentykacji (Supabase Auth)

### 4.1. Konfiguracja

-   **Pakiet:** Wykorzystany zostanie pakiet `@supabase/ssr`, który jest dedykowany do integracji z frameworkami SSR/SSG jak Astro, Next.js czy SvelteKit. Zapewnia on prawidłowe i bezpieczne zarządzanie sesją w oparciu o ciasteczka.

-   **Zmienne środowiskowe:**
    ```env
    # Supabase (server-side tylko)
    SUPABASE_URL=https://your-project.supabase.co
    SUPABASE_KEY=your_anon_key
    
    # Inne
    OPENROUTER_API_KEY=...
    OPENAI_API_KEY=...
    ```
    **UWAGA:** Nie używamy zmiennych `PUBLIC_*` - wszystko dzieje się server-side dla bezpieczeństwa.

-   **Klient Supabase (`src/db/supabase.client.ts`)**
    -   Eksportuje funkcję do tworzenia serwerowego klienta Supabase
    -   Używany tylko po stronie serwera (API endpoints, middleware)
    -   Wykorzystuje pakiet `@supabase/ssr` do prawidłowego zarządzania sesjami przez cookies

### 4.2. Konfiguracja Supabase Dashboard

-   **Authentication → Providers → Email**
    -   **Włącz** "Enable email provider"
    -   **Wyłącz** "Confirm email" (dla MVP)
    
-   **Row Level Security (RLS)**
    -   Zostanie skonfigurowany po MVP
    -   Każda tabela powinna mieć polityki bazujące na `auth.uid()`

### 4.3. Przepływ Code Exchange (Callback Endpoint)

Endpoint `/api/auth/callback` jest kluczowym elementem bezpiecznego procesu uwierzytelniania przez e-mail:

1. **Rejestracja/Reset hasła:** Supabase wysyła e-mail z linkiem zawierającym kod autoryzacyjny
2. **Kliknięcie w link:** Użytkownik jest przekierowywany na `/api/auth/callback?code=...&next=/update-password`
3. **Wymiana kodu:** Endpoint serwerowy wymienia kod na pełną sesję i ustawia odpowiednie ciasteczka
4. **Przekierowanie:** Użytkownik jest przekierowywany na stronę docelową (domyślnie `/notes`, lub wartość z parametru `next`)


### 4.4. Kluczowe wywołania API Supabase (Server-side)

Wszystkie operacje autentykacji wykonywane są po stronie serwera w API endpoints:

-   **Rejestracja (w `/api/auth/register`):**
    ```typescript
    await supabase.auth.signUp({
      email,
      password,
      // Email confirmation wyłączony w MVP
    });
    ```
    
-   **Logowanie (w `/api/auth/login`):**
    ```typescript
    await supabase.auth.signInWithPassword({ email, password });
    ```
    
-   **Wylogowanie (w `/api/auth/logout`):**
    ```typescript
    await supabase.auth.signOut();
    ```
    
-   **Rekonstrukcja sesji (w middleware):**
    ```typescript
    await supabase.auth.setSession({
      access_token: cookies.get('sb-access-token'),
      refresh_token: cookies.get('sb-refresh-token'),
    });
    ```

#### Do implementacji w post-MVP:

-   **Reset hasła (inicjacja):**
    ```typescript
    await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: `${location.origin}/api/auth/callback?next=/update-password`,
    });
    ```
    
-   **Aktualizacja hasła:**
    ```typescript
    await supabase.auth.updateUser({ password: newPassword });
    ```

## 5. Podsumowanie Tras i Przepływów

### 5.1. Matryca Dostępu do Tras

| Trasa | Niezalogowany | Zalogowany | Opis |
|-------|---------------|------------|------|
| `/` | Przekierowanie do `/login` | Przekierowanie do `/notes` | Strona główna - zawsze przekierowuje |
| `/login` | ✅ Dostęp | Przekierowanie do `/notes` | Formularz logowania |
| `/register` | ✅ Dostęp | Przekierowanie do `/notes` | Formularz rejestracji |
| `/reset-password` | ✅ Dostęp | ✅ Dostęp | Formularz resetu hasła |
| `/update-password` | ✅ Dostęp | ✅ Dostęp | Formularz zmiany hasła (po kliknięciu w link) |
| `/notes` | Przekierowanie do `/login` | ✅ Dostęp | Główna aplikacja z notatkami |
| `/api/auth/callback` | ✅ Dostęp | ✅ Dostęp | Endpoint wymiany kodu na sesję |

### 5.2. Przepływy Użytkownika

**Przepływ rejestracji (MVP):**
1. Użytkownik wchodzi na `/register`
2. Wypełnia formularz (`RegisterForm.tsx`)
3. Hook `useAuth` wywołuje `authService.register()`
4. Request trafia do `/api/auth/register` (server-side)
5. Endpoint wywołuje `supabase.auth.signUp()`
6. Przy sukcesie ustawiane są HTTPOnly cookies: `sb-access-token`, `sb-refresh-token`
7. Automatyczne logowanie i przekierowanie do `/notes`

**Przepływ logowania:**
1. Użytkownik wchodzi na `/login`
2. Wypełnia formularz (`LoginForm.tsx`)
3. Hook `useAuth` wywołuje `authService.login()`
4. Request trafia do `/api/auth/login` (server-side)
5. Endpoint wywołuje `supabase.auth.signInWithPassword()`
6. Przy sukcesie ustawiane są HTTPOnly cookies: `sb-access-token`, `sb-refresh-token`
7. Przekierowanie do `/notes`

**Przepływ wylogowania:**
1. Zalogowany użytkownik klika przycisk "Wyloguj" (`LogoutButton.tsx`)
2. Hook `useAuth` wywołuje `authService.logout()`
3. Request trafia do `/api/auth/logout` (server-side)
4. Endpoint wywołuje `supabase.auth.signOut()`
5. Usunięcie cookies
6. Przekierowanie do `/login`

**Przepływ middleware (przy każdym żądaniu):**
1. Middleware odczytuje cookies: `sb-access-token`, `sb-refresh-token`
2. Wywołuje `supabase.auth.setSession()` aby zrekonstruować sesję
3. Zapisuje dane użytkownika w `Astro.locals.user`
4. Chroni trasy zgodnie z logiką opisaną w sekcji 3.1

**Przepływ resetu hasła (post-MVP):**
1. Użytkownik wchodzi na `/reset-password`
2. Podaje e-mail i wysyła formularz
3. Otrzymuje komunikat o wysłaniu linku
4. Klika w link w e-mailu → `/api/auth/callback?code=...&next=/update-password`
5. Callback wymienia kod na sesję i przekierowuje do `/update-password`
6. Użytkownik ustawia nowe hasło
7. Po zapisaniu zostaje przekierowany do `/notes`

## 6. Bezpieczeństwo

### ✅ Implementowane w MVP
- HTTPOnly cookies (niedostępne dla JavaScript)
- Server-side sesja (middleware weryfikuje przy każdym żądaniu)
- API endpoints chronione przez Supabase Auth
- Walidacja danych (Zod schemas)
- Wszystkie operacje auth po stronie serwera

### ⏳ Do implementacji (post-MVP)
- Row Level Security (RLS) w Supabase
- Rate limiting
- CSRF protection
- Email verification
- Password reset flow

## 7. Testowanie

### Lokalne
```bash
npm run dev
```

### Scenariusze testowe MVP
1. **Rejestracja:** `/register` → automatyczne logowanie → `/notes`
2. **Logowanie:** `/login` → weryfikacja danych → `/notes`
3. **Wylogowanie:** Przycisk w `/notes` → `/login`
4. **Ochrona tras:** Próba dostępu do `/notes` bez logowania → `/login`
5. **Przekierowania:** Zalogowany użytkownik na `/login` → `/notes`

## 8. Rozwiązywanie Problemów

### Problem: "Unexpected token '<', "<!DOCTYPE "... is not valid JSON"
**Przyczyna:** Middleware przekierowuje API endpoints przed ich wykonaniem.  
**Rozwiązanie:** Dodaj `url.pathname.startsWith('/api/')` do wykluczeń w middleware.

### Problem: Sesja nie jest widoczna po zalogowaniu
**Przyczyna:** Cookies nie są ustawiane lub odczytywane prawidłowo.  
**Rozwiązanie:** Sprawdź czy endpoint ustawia cookies (`sb-access-token`, `sb-refresh-token`) i czy middleware je odczytuje.

### Problem: Infinite redirect loop
**Przyczyna:** Middleware i strony mają konflikty w logice przekierowań.  
**Rozwiązanie:** Upewnij się że trasy publiczne i guest-only są prawidłowo skonfigurowane w middleware.

## 9. Zgodność z Wymaganiami PRD

### Pokrycie User Stories

| User Story | Status | Implementacja |
|------------|--------|---------------|
| US-001a: Logowanie użytkownika | ✅ MVP | `login.astro` + `LoginForm.tsx` + API + middleware |
| US-001b: Przejście do rejestracji | ✅ MVP | Link w `login.astro` → `register.astro` |
| US-001c: Wylogowanie użytkownika | ✅ MVP | `LogoutButton.tsx` w layout + API |
| US-001d: Resetowanie hasła | ⏳ Post-MVP | `reset-password.astro` + `update-password.astro` + callback flow |

Wszystkie wymagania funkcjonalne związane z uwierzytelnianiem (FW-002) oraz wszystkie User Stories z grupy US-001 są pokryte przez przedstawioną architekturę.

## 10. Referencias

Implementacja wzorowana na:
- https://github.com/przeprogramowani/ai-rules-builder
- Supabase Auth dokumentacja
- Astro SSR best practices

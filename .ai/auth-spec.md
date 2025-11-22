# Specyfikacja Techniczna - Moduł Uwierzytelniania dla Aplikacji ainotes


## 1. Wprowadzenie

Niniejszy dokument opisuje architekturę i szczegóły implementacyjne modułu uwierzytelniania, autoryzacji oraz zarządzania kontem użytkownika w aplikacji `ainotes`. Rozwiązanie opiera się na wymaganiach `US-001a` - `US-001d` z dokumentu PRD oraz wykorzystuje `Supabase Auth` jako dostawcę usług autentykacji, zintegrowanego z frameworkiem `Astro` w trybie renderowania po stronie serwera (SSR).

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

### 2.3. Komponenty (React)

Komponenty formularzy będą umieszczone w `src/components/auth/`. Zostaną zbudowane przy użyciu `shadcn/ui` (dla `Input`, `Button`, `Label`) oraz bibliotek `react-hook-form` i `zod` do zarządzania stanem i walidacji.

-   **`src/components/auth/LoginForm.tsx` (nowy)**
    -   **Pola:** `email`, `password`.
    -   **Logika:** Wywołuje metodę `supabase.auth.signInWithPassword()` po stronie klienta. Po pomyślnym logowaniu (potwierdzonym przez sprawdzenie `data.session`), komponent wykona przekierowanie za pomocą `window.location.href = '/notes'`. W przypadku błędu, wyświetli komunikat (np. "Nieprawidłowe dane logowania").

-   **`src/components/auth/RegisterForm.tsx` (nowy)**
    -   **Pola:** `email`, `password`, `confirmPassword`.
    -   **Logika:** Wywołuje `supabase.auth.signUp()`. Po pomyślnej rejestracji wyświetli komunikat informujący o konieczności potwierdzenia adresu e-mail.

-   **`src/components/auth/ResetPasswordForm.tsx` (nowy)**
    -   **Pola:** `email`.
    -   **Logika:** Wywołuje `supabase.auth.resetPasswordForEmail()`. Po wysłaniu formularza wyświetli komunikat o wysłaniu linku resetującego na podany adres.

-   **`src/components/auth/UpdatePasswordForm.tsx` (nowy)**
    -   **Pola:** `password`, `confirmPassword`.
    -   **Logika:** Komponent nasłuchuje na zmiany stanu autentykacji. Po załadowaniu strony, Supabase SDK automatycznie przetworzy token z URL. Po pomyślnym zalogowaniu, komponent umożliwi wywołanie `supabase.auth.updateUser()` z nowym hasłem.

-   **`src/components/auth/LogoutButton.tsx` (nowy)**
    -   **Logika:** Prosty przycisk, który po kliknięciu wywołuje `supabase.auth.signOut()`, a następnie przekierowuje użytkownika do `/login`.

### 2.4. Walidacja i Obsługa Błędów

-   **Walidacja po stronie klienta:**
    -   `zod` zostanie użyty do zdefiniowania schematów walidacji dla każdego formularza (np. poprawność formatu e-mail, minimalna długość hasła, zgodność haseł).
    -   `react-hook-form` zintegrowany z `zod` będzie wyświetlał komunikaty o błędach w czasie rzeczywistym pod odpowiednimi polami.
-   **Obsługa błędów z API:**
    -   Błędy zwracane przez Supabase Auth (np. "User already registered", "Invalid login credentials") będą przechwytywane w blokach `try...catch` i wyświetlane użytkownikowi w czytelnej formie nad formularzem.

## 3. Logika Backendowa

Logika po stronie serwera zostanie zaimplementowana głównie w Astro Middleware, aby zapewnić ochronę tras i zarządzanie sesją w kontekście SSR.

### 3.1. Astro Middleware (`src/middleware/index.ts`)

Plik middleware będzie kluczowym elementem systemu autentykacji.

-   **Odpowiedzialności:**
    1.  Na każdym żądaniu, stworzy serwerowego klienta Supabase przy użyciu ciasteczek z żądania.
    2.  Pobierze aktualną sesję użytkownika (`await supabase.auth.getSession()`).
    3.  Udostępni sesję i klienta Supabase w globalnym obiekcie `Astro.locals`, aby były dostępne w endpointach i stronach renderowanych serwerowo.
    4.  Zaimplementuje logikę ochrony tras:
        -   **Trasy publiczne** (dostępne bez logowania): `/login`, `/register`, `/reset-password`, `/update-password`, `/api/auth/callback`
        -   **Trasy wymagające braku sesji** (przekierowanie do `/notes` jeśli użytkownik jest zalogowany): `/login`, `/register`
        -   **Wszystkie pozostałe trasy** (w tym `/`, `/notes`) wymagają zalogowania - jeśli użytkownik nie ma sesji, zostanie przekierowany do `/login`.
    5.  Przechwyci odpowiedź i zaktualizuje ciasteczka sesji, jeśli Supabase je zmodyfikował.

### 3.2. Struktura Danych i Endpointy

-   **Model użytkownika:** Będziemy korzystać bezpośrednio z modelu użytkownika dostarczanego przez Supabase Auth (typ `User` z `@supabase/supabase-js`). Nie ma potrzeby tworzenia dodatkowych tabel na potrzeby samego uwierzytelniania. Dane użytkownika będą dostępne przez `Astro.locals.session?.user`.
-   **Endpointy API:** Jedynym dedykowanym endpointem uwierzytelniania będzie `src/pages/api/auth/callback.ts`, który obsługuje przepływ wymiany kodu autoryzacyjnego na sesję (code exchange flow). Ten endpoint jest wymagany przez `@supabase/ssr` do bezpiecznej obsługi przekierowań z e-maili potwierdzających (rejestracja, reset hasła).

## 4. System Autentykacji (Supabase Auth)

### 4.1. Konfiguracja

-   **Pakiet:** Wykorzystany zostanie pakiet `@supabase/ssr`, który jest dedykowany do integracji z frameworkami SSR/SSG jak Astro, Next.js czy SvelteKit. Zapewnia on prawidłowe i bezpieczne zarządzanie sesją w oparciu o ciasteczka.
-   **Zmienne środowiskowe:**
    -   W pliku `.env` zostaną zdefiniowane klucze: `PUBLIC_SUPABASE_URL` i `PUBLIC_SUPABASE_ANON_KEY`. Prefiks `PUBLIC_` jest wymagany przez Astro, aby zmienne były dostępne po stronie klienta.
-   **Klient Supabase (`src/db/supabase.ts`) (nowy lub modyfikacja istniejącego)**
    -   Zostanie utworzony lub zmodyfikowany plik, który eksportuje funkcje do tworzenia klienta Supabase:
        -   `createBrowserClient()` - do tworzenia klienta po stronie klienta (przeglądarki), używana w komponentach React.
        -   `createServerClient(context)` - do tworzenia klienta po stronie serwera (w middleware, na stronach Astro), która przyjmuje obiekt Astro context z dostępem do cookies.
    -   Obie funkcje będą wykorzystywać pakiet `@supabase/ssr` do prawidłowego zarządzania sesjami.

### 4.2. Przepływ Code Exchange (Callback Endpoint)

Endpoint `/api/auth/callback` jest kluczowym elementem bezpiecznego procesu uwierzytelniania przez e-mail:

1. **Rejestracja/Reset hasła:** Supabase wysyła e-mail z linkiem zawierającym kod autoryzacyjny
2. **Kliknięcie w link:** Użytkownik jest przekierowywany na `/api/auth/callback?code=...&next=/update-password`
3. **Wymiana kodu:** Endpoint serwerowy wymienia kod na pełną sesję i ustawia odpowiednie ciasteczka
4. **Przekierowanie:** Użytkownik jest przekierowywany na stronę docelową (domyślnie `/notes`, lub wartość z parametru `next`)


### 4.3. Kluczowe wywołania API Supabase

-   **Rejestracja:**
    ```typescript
    await supabase.auth.signUp({
      email,
      password,
      options: {
        // Przekierowanie po kliknięciu w link w mailu potwierdzającym
        emailRedirectTo: `${location.origin}/api/auth/callback`,
      },
    });
    ```
-   **Logowanie:**
    ```typescript
    await supabase.auth.signInWithPassword({ email, password });
    ```
-   **Wylogowanie:**
    ```typescript
    await supabase.auth.signOut();
    ```
-   **Reset hasła (inicjacja):**
    ```typescript
    await supabase.auth.resetPasswordForEmail(email, {
      // Użytkownik zostanie przekierowany najpierw na callback, a następnie na update-password
      redirectTo: `${location.origin}/api/auth/callback?next=/update-password`,
    });
    ```
-   **Aktualizacja hasła:**
    ```typescript
    await supabase.auth.updateUser({ password: newPassword });
    ```
-   **Nasłuchiwanie na zmiany:**
    ```typescript
    supabase.auth.onAuthStateChange((event, session) => {
      // Logika reagująca na zalogowanie, wylogowanie, aktualizację hasła
    });
    ```
    Ten listener będzie kluczowy w `UpdatePasswordForm.tsx` do wykrycia, kiedy użytkownik jest gotowy do zmiany hasła oraz do globalnego zarządzania stanem sesji w aplikacji.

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

**Przepływ rejestracji:**
1. Użytkownik wchodzi na `/register`
2. Wypełnia formularz i wysyła
3. Otrzymuje komunikat o wysłaniu e-maila
4. Klika w link w e-mailu → `/api/auth/callback?code=...`
5. Callback wymienia kod na sesję i przekierowuje do `/notes`

**Przepływ logowania:**
1. Użytkownik wchodzi na `/login`
2. Wypełnia formularz i wysyła
3. Po pomyślnym logowaniu zostaje przekierowany do `/notes` (przez JavaScript)

**Przepływ resetu hasła:**
1. Użytkownik wchodzi na `/reset-password`
2. Podaje e-mail i wysyła formularz
3. Otrzymuje komunikat o wysłaniu linku
4. Klika w link w e-mailu → `/api/auth/callback?code=...&next=/update-password`
5. Callback wymienia kod na sesję i przekierowuje do `/update-password`
6. Użytkownik ustawia nowe hasło
7. Po zapisaniu zostaje przekierowany do `/notes`

**Przepływ wylogowania:**
1. Zalogowany użytkownik klika przycisk "Wyloguj" w `/notes`
2. Sesja jest usuwana
3. Użytkownik zostaje przekierowany do `/login`

## 6. Zgodność z Wymaganiami PRD

### Pokrycie User Stories

| User Story | Status | Implementacja |
|------------|--------|---------------|
| US-001a: Logowanie użytkownika | ✅ Pokryte | `login.astro` + `LoginForm.tsx` + middleware |
| US-001b: Przejście do rejestracji | ✅ Pokryte | Link w `login.astro` → `register.astro` |
| US-001c: Wylogowanie użytkownika | ✅ Pokryte | `LogoutButton.tsx` w `Layout.astro` |
| US-001d: Resetowanie hasła | ✅ Pokryte | `reset-password.astro` + `update-password.astro` + callback flow |

Wszystkie wymagania funkcjonalne związane z uwierzytelnianiem (FW-002) oraz wszystkie User Stories z grupy US-001 są w pełni pokryte przez przedstawioną architekturę.

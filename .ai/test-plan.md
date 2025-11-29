# Plan Testów - AI Notes

## 1. Wprowadzenie i cele testowania
Celem niniejszego planu jest zdefiniowanie strategii zapewnienia jakości dla aplikacji "AI Notes". Aplikacja służy do inteligentnego zarządzania notatkami z wykorzystaniem AI. Głównym celem testów jest weryfikacja poprawności kluczowych funkcjonalności (CRUD notatek, interakcje AI), bezpieczeństwa danych użytkowników oraz stabilności integracji z usługami zewnętrznymi (Supabase, OpenRouter).

## 2. Zakres testów
Testy obejmować będą:
*   **Frontend:** Komponenty React (interfejs użytkownika), formularze, widoki Astro.
*   **Backend/API:** Endpointy API w `src/pages/api` (logika biznesowa, walidacja danych).
*   **Integracje:** Komunikacja z Supabase (baza danych, auth) oraz OpenRouter (AI).
*   **Logika biznesowa:** Serwisy w `src/lib/services`.

Z zakresu wyłączone są:
*   Testy wydajnościowe infrastruktury OpenRouter (zewnętrzny dostawca).
*   Testy penetracyjne (w tej fazie).

## 3. Typy testów do przeprowadzenia

### 3.1. Testy Statyczne (Static Analysis)
*   Wykorzystanie **TypeScript** do weryfikacji typów.
*   **ESLint** i **Prettier** do zachowania standardów kodu.
*   Walidacja schematów danych za pomocą **Zod**.

### 3.2. Testy Jednostkowe (Unit Testing)
*   **Cel:** Weryfikacja izolowanych fragmentów logiki (funkcje pomocnicze, serwisy, proste komponenty).
*   **Obszary:** `src/lib/services`, `src/lib/utils`, `src/lib/schemas`, hooki (`src/components/hooks`).
*   **Narzędzia:** Vitest.

### 3.3. Testy Integracyjne (Integration Testing)
*   **Cel:** Weryfikacja współpracy między modułami (np. Komponent React <-> API, API <-> Serwis <-> Mock Bazy).
*   **Obszary:** Endpointy API (`src/pages/api`), złożone komponenty (`ChatPanel`, `NotesView`).
*   **Strategia:** Mockowanie zapytań HTTP (MSW) lub klienta Supabase.

### 3.4. Testy End-to-End (E2E)
*   **Cel:** Weryfikacja pełnych ścieżek użytkownika w działającej aplikacji.
*   **Obszary:** Logowanie, Pełny cykl życia notatki, Podstawowa rozmowa z AI.
*   **Narzędzia:** Playwright.

## 4. Scenariusze testowe dla kluczowych funkcjonalności

### 4.1. Autentykacja
1.  Użytkownik może się zarejestrować podając poprawne dane.
2.  Użytkownik nie może się zarejestrować, jeśli email już istnieje.
3.  Użytkownik może się zalogować i otrzymać sesję.
4.  Użytkownik nie może uzyskać dostępu do chronionych zasobów bez logowania (Middleware check).
5.  Wylogowanie poprawnie niszczy sesję.

### 4.2. Zarządzanie Notatkami
1.  Utworzenie nowej notatki – weryfikacja zapisu w bazie.
2.  Edycja treści notatki – weryfikacja aktualizacji (auto-save lub save button).
3.  Usunięcie notatki – weryfikacja zniknięcia z listy i bazy.
4.  Pobranie listy notatek – weryfikacja filtrowania po użytkowniku.

### 4.3. AI Agent & Chat
1.  Wysłanie wiadomości do czatu wywołuje zapytanie do serwisu LLM.
2.  Odpowiedź AI jest poprawnie wyświetlana w strumieniu (streaming).
3.  Agent potrafi wykonać akcję na notatkach (np. "podsumuj notatkę", "stwórz nową notatkę") – weryfikacja wywołania odpowiedniego narzędzia (tool call).
4.  Obsługa błędów API OpenRouter (np. brak środków, timeout).

## 5. Środowisko testowe
*   **Lokalne (Dev):** Uruchamiane na maszynie dewelopera. Baza danych lokalna lub projekt "Dev" w Supabase.
*   **CI (Github Actions):** Uruchamiane przy każdym Pull Request. Wykorzystuje konteneryzowane środowisko.
*   **Mocki:**
    *   **Supabase:** `supabase-js` mockowany w testach jednostkowych. W E2E dedykowana instancja testowa lub seedowana baza.
    *   **OpenRouter:** Całkowicie mockowany w testach automatycznych, aby uniknąć kosztów.

## 6. Narzędzia do testowania
*   **Framework testowy:** Vitest (kompatybilny z Vite/Astro).
*   **Biblioteka asercji:** Vitest (wbudowana), `expect`.
*   **Testy komponentów:** `@testing-library/react`.
*   **Testy E2E:** Playwright.
*   **Mockowanie:** MSW (Mock Service Worker) lub `vi.mock` (Vitest).

## 7. Harmonogram testów
*   **Testy jednostkowe:** Pisane na bieżąco przez programistów wraz z nowym kodem (TDD lub tuż po implementacji).
*   **Testy E2E:** Tworzone po ustabilizowaniu kluczowych funkcjonalności (MVP).
*   **Regresja:** Uruchamiana automatycznie w CI przed każdym merge'em.

## 8. Kryteria akceptacji testów
*   **Pokrycie kodu (Code Coverage):**
    *   Unit: > 70% dla logiki biznesowej (`src/lib/services`).
*   **Status:** 100% testów przechodzi w pipeline CI.
*   **Błędy krytyczne:** Brak otwartych błędów o priorytecie "Krytyczny" lub "Wysoki".


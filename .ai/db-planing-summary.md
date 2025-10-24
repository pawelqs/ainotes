<conversation_summary>
<decisions>
1.  Kluczowe encje to users (obsługiwane przez Supabase), profiles oraz notes.
2.  Relacje: jeden użytkownik ma jeden profile i wiele notatek
3.  Tabela `notes` będzie zawierać następujące kolumny 
  - `user_id` UUID
  - `note_id` UUID
  - `title` typu `text` do przechowywania tytułu notatki, co ułatwi sortowanie. Wartość domyślna: "Bex tytułu"
  - `content`, typu `text`, domyślnie ""
  - `previous_content` typu `text` z atrybutem `NULLABLE`, przechowująca poprzedni stan notatki na potrzeby funkcji "Cofnij".
  - `created_at` z domyślną wartością `NOW()` typu `timestamptz`
  - `updated_at` aktualizowana automatycznie przez generyczną funkcję i trigger
4.  Tabela `profiles` będzie zawierać następujące kolumny:
  - `user_id` UUID 
  - `llm_name` (domyślnie claude_4_sonet)
  - `llm_temperature` (domyślnie 1.0)
  - `created_at` z domyślną wartością `NOW()` typu `timestamptz`
  - `updated_at` aktualizowana automatycznie przez generyczną funkcję i trigger
5.  Dla tabel `profiles` i `notes` zostaną wdrożone polityki bezpieczeństwa na poziomie wiersza (RLS), zezwalające użytkownikom na dostęp wyłącznie do własnych danych. Polityka `INSERT` dla tabeli `notes` będzie zawierać klauzulę `WITH CHECK`.
6.  Zostanie utworzona funkcja i trigger, które automatycznie stworzą nowy profil w tabeli `profiles` po zarejestrowaniu nowego użytkownika.
7.  Zostaną utworzone indeksy na kolumnach `title` i `user_id` w tabeli `notes` w celu optymalizacji wydajności zapytań.
8.  Zostanie zdefiniowana relacja z `notes.user_id` do `profiles.user_id` z opcją `ON DELETE CASCADE`.
9.  Ustandaryzowano nazewnictwo pól związanych z AI, używając prefiksu `llm_` (np. `llm_model`, `llm_temperature`).
10. W ramach MVP kontekst rozmowy z AI będzie zarządzany po stronie klienta, bez zapisu do bazy danych.
</decisions>

<matched_recommendations>
1.  **Tabela `profiles`**: Zalecono utworzenie tabeli `profiles` z relacją 1-do-1 do `users` w celu przechowywania danych aplikacji.
2.  **Automatyzacja tworzenia profilu**: Zalecono stworzenie funkcji i triggera w celu automatycznego tworzenia profilu dla nowego użytkownika.
3.  **Tabela `notes`**: Zalecono dodanie kolumn `title` (dla wydajności), `previous_content` (dla funkcji "Cofnij") oraz użycie typu `text` dla treści notatki.
4.  **Klucze główne**: Zalecono użycie `UUID` jako kluczy głównych, co jest standardem w Supabase.
5.  **Śledzenie zmian**: Zalecono dodanie kolumn `created_at` i `updated_at` oraz automatyzację ich aktualizacji za pomocą generycznej funkcji i triggera.
6.  **Bezpieczeństwo (RLS)**: Zalecono wdrożenie polityk RLS dla wszystkich tabel z danymi użytkowników, w tym użycie klauzuli `WITH CHECK` przy operacji `INSERT`.
7.  **Wydajność (Indeksy)**: Zalecono utworzenie indeksów na kolumnach `notes.title` i `notes.user_id` w celu przyspieszenia operacji sortowania i filtrowania.
8.  **Integralność danych**: Zalecono użycie relacji z `ON DELETE CASCADE` w celu zapewnienia spójności danych po usunięciu użytkownika.
9.  **Domyślne wartości i ograniczenia**: Zalecono zdefiniowanie domyślnych wartości dla nowych profili i notatek oraz zastosowanie ograniczeń `CHECK` dla kolumny `llm_temperature`.
10. **Spójność nazewnictwa**: Zalecono standaryzację nazewnictwa kolumn związanych z LLM.
</matched_recommendations>

<database_planning_summary>
Na podstawie analizy wymagań produktu i dyskusji, zaplanowano schemat bazy danych PostgreSQL dla MVP aplikacji `ainotes`, oparty na dwóch głównych encjach: `profiles` i `notes`.

**Kluczowe encje i ich relacje:**
1.  **`profiles`**: Tabela ta będzie miała relację jeden-do-jednego z tabelą `auth.users` dostarczaną przez Supabase. Kluczem głównym i jednocześnie obcym będzie `user_id` typu `UUID` referujący do tabeli users zarządzanej przez Supabase. Tabela będzie przechowywać konfigurację specyficzną dla użytkownika, taką jak `llm_model` (`text`) i `llm_temperature` (`numeric` z ograniczeniem `CHECK` do wartości 0.0-2.0).
2.  **`notes`**: Tabela przechowująca notatki użytkowników. Każda notatka będzie powiązana z użytkownikiem poprzez klucz obcy `user_id` (`UUID`) referujący do `profiles.user_id`. Relacja ta będzie miała ustawioną opcję `ON DELETE CASCADE`. Tabela będzie zawierać kolumny: `id` (`UUID`, klucz główny), `title` (`text`), `content` (`text`) oraz `previous_content` (`text`, `NULLABLE`).

**Bezpieczeństwo i Skalowalność:**
-   **Bezpieczeństwo**: Dostęp do danych będzie chroniony przez polityki Row-Level Security (RLS) włączone dla obu tabel. Polityki te zapewnią, że użytkownicy mogą wykonywać operacje CRUD wyłącznie na własnych danych. Dla operacji `INSERT` w tabeli `notes` zastosowana zostanie klauzula `WITH CHECK`, aby uniemożliwić przypisanie notatki do innego użytkownika.
-   **Skalowalność i Wydajność**: W celu zapewnienia wysokiej wydajności zapytań, zostaną utworzone indeksy na kluczowych kolumnach: `notes.title` (dla szybkiego sortowania alfabetycznego) oraz `notes.user_id` (dla szybkiego pobierania notatek zalogowanego użytkownika).

**Automatyzacja i Użyteczność:**
-   Proces tworzenia profilu użytkownika zostanie zautomatyzowany za pomocą funkcji i triggera `AFTER INSERT` na tabeli users.
-   Kolumny `created_at` i `updated_at` w obu tabelach zapewnią audytowalność danych, przy czym `updated_at` będzie aktualizowane automatycznie.
-   Zdefiniowano spójną konwencję nazewniczą (`llm_*`) oraz wartości domyślne dla kluczowych pól, co ułatwi rozwój i utrzymanie aplikacji.

</database_planning_summary>

<unresolved_issues>
Rozważania, takie jak implementacja "miękkiego usuwania" (soft delete), zostały świadomie odłożone na etapy po MVP.
</unresolved_issues>
</conversation_summary>
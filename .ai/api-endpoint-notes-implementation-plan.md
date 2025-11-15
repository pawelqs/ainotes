# API Endpoint Implementation Plan: Notes Resource

## 1. Przegląd punktu końcowego

Ten dokument opisuje plan wdrożenia dla zasobu REST API `/notes`. Zasób ten zarządza notatkami użytkowników i obejmuje pełen zakres operacji CRUD (Create, Read, Update, Delete) oraz funkcję cofania ostatniej zmiany. Wszystkie punkty końcowe wymagają uwierzytelnienia użytkownika.

- **Zasób**: `/notes`
- **Główne funkcje**:
    - Listowanie notatek z sortowaniem.
    - Tworzenie nowej notatki.
    - Pobieranie szczegółów pojedynczej notatki.
    - Aktualizacja treści notatki.
    - Usuwanie notatki.
    - Przywracanie poprzedniej wersji notatki.

## 2. Architektura i Struktura Plików

Implementacja zostanie zrealizowana w oparciu o architekturę warstwową, oddzielającą obsługę żądań HTTP, logikę biznesową i dostęp do danych.

- **Routing (Astro)**: `src/pages/api/notes/`
    - `index.ts`: Obsługa `GET` i `POST` na `/notes`.
    - `[note_id].ts`: Obsługa `GET`, `PATCH`, `DELETE` na `/notes/{note_id}`.
    - `[note_id]/undo.ts`: Obsługa `POST` na `/notes/{note_id}/undo`.
- **Walidacja (Zod)**: `src/lib/schemas/note.schema.ts`
    - Schematy Zod do walidacji parametrów zapytań i ciał żądań.
- **Logika Biznesowa (Serwis)**: `src/lib/services/note.service.ts`
    - Cała logika biznesowa i interakcje z bazą danych Supabase.
- **Typy (TypeScript)**: `src/types.ts`
    - DTOs i Command Models używane w całym zasobie.

---

## 3. Szczegóły Endpointów

### 3.1. List Notes (`GET /notes`)

- **Metoda HTTP**: `GET`
- **Struktura URL**: `/api/notes`
- **Parametry (Query)**:
    - Opcjonalne:
        - `sort` (string): Pole do sortowania. Domyślnie `title`. Dozwolone wartości: `title`, `created_at`, `updated_at`.
        - `order` (string): Kierunek sortowania. Domyślnie `asc`. Dozwolone wartości: `asc`, `desc`.
- **Szczegóły odpowiedzi**:
    - **200 OK**:
        ```json
        {
          "success": true,
          "data": [NoteSummaryDTO]
        }
        ```
    - **401 Unauthorized**: Użytkownik nie jest zalogowany.
    - **500 Internal Server Error**: Błąd serwera.

### 3.2. Create Note (`POST /notes`)

- **Metoda HTTP**: `POST`
- **Struktura URL**: `/api/notes`
- **Request Body**: (Opcjonalne)
    ```json
    {
      "title": "string",
      "content": "string"
    }
    ```
- **Szczegóły odpowiedzi**:
    - **201 Created**:
        ```json
        {
          "success": true,
          "data": NoteCreatedDTO
        }
        ```
    - **400 Bad Request**: Nieprawidłowe ciało żądania.
    - **401 Unauthorized**: Użytkownik nie jest zalogowany.
    - **500 Internal Server Error**: Błąd serwera.

### 3.3. Get Note Details (`GET /notes/{note_id}`)

- **Metoda HTTP**: `GET`
- **Struktura URL**: `/api/notes/{note_id}`
- **Parametry (Path)**:
    - Wymagane: `note_id` (UUID)
- **Szczegóły odpowiedzi**:
    - **200 OK**:
        ```json
        {
          "success": true,
          "data": NoteDTO
        }
        ```
    - **401 Unauthorized**: Użytkownik nie jest zalogowany.
    - **403 Forbidden**: Użytkownik nie jest właścicielem notatki.
    - **404 Not Found**: Notatka nie istnieje.
    - **500 Internal Server Error**: Błąd serwera.

### 3.4. Update Note (`PATCH /notes/{note_id}`)

- **Metoda HTTP**: `PATCH`
- **Struktura URL**: `/api/notes/{note_id}`
- **Parametry (Path)**:
    - Wymagane: `note_id` (UUID)
- **Request Body**:
    ```json
    {
      "title": "string", // Opcjonalne
      "content": "string" // Opcjonalne
    }
    ```
- **Szczegóły odpowiedzi**:
    - **200 OK**:
        ```json
        {
          "success": true,
          "data": NoteUpdatedDTO
        }
        ```
    - **400 Bad Request**: Nieprawidłowe ciało żądania.
    - **401 Unauthorized**: Użytkownik nie jest zalogowany.
    - **403 Forbidden**: Użytkownik nie jest właścicielem notatki.
    - **404 Not Found**: Notatka nie istnieje.
    - **500 Internal Server Error**: Błąd serwera.

### 3.5. Delete Note (`DELETE /notes/{note_id}`)

- **Metoda HTTP**: `DELETE`
- **Struktura URL**: `/api/notes/{note_id}`
- **Parametry (Path)**:
    - Wymagane: `note_id` (UUID)
- **Szczegóły odpowiedzi**:
    - **200 OK**:
        ```json
        {
          "success": true,
          "message": "Note deleted successfully."
        }
        ```
    - **401 Unauthorized**: Użytkownik nie jest zalogowany.
    - **403 Forbidden**: Użytkownik nie jest właścicielem notatki.
    - **404 Not Found**: Notatka nie istnieje.
    - **500 Internal Server Error**: Błąd serwera.

### 3.6. Undo Last AI Edit (`POST /notes/{note_id}/undo`)

- **Metoda HTTP**: `POST`
- **Struktura URL**: `/api/notes/{note_id}/undo`
- **Parametry (Path)**:
    - Wymagane: `note_id` (UUID)
- **Szczegóły odpowiedzi**:
    - **200 OK**:
        ```json
        {
          "success": true,
          "data": NoteUndoDTO
        }
        ```
    - **400 Bad Request**: Brak poprzedniej treści do przywrócenia.
    - **401 Unauthorized**: Użytkownik nie jest zalogowany.
    - **403 Forbidden**: Użytkownik nie jest właścicielem notatki.
    - **404 Not Found**: Notatka nie istnieje.
    - **500 Internal Server Error**: Błąd serwera.

## 4. Przepływ Danych

1.  **Żądanie**: Przychodzące żądanie jest przechwytywane przez middleware Astro (`src/middleware/index.ts`).
2.  **Uwierzytelnianie**: Middleware weryfikuje sesję użytkownika Supabase. Jeśli sesja jest nieprawidłowa, zwraca `401 Unauthorized`. W przeciwnym razie, dołącza sesję i klienta Supabase do `context.locals`.
3.  **Routing**: Astro kieruje żądanie do odpowiedniego handlera w `src/pages/api/notes/`.
4.  **Walidacja**: Handler API używa schematów Zod (`note.schema.ts`) do walidacji parametrów ścieżki, zapytań i ciała żądania. W przypadku błędu walidacji zwraca `400 Bad Request`.
5.  **Wywołanie serwisu**: Handler wywołuje odpowiednią metodę w `note.service.ts`, przekazując zweryfikowane dane oraz ID użytkownika i klienta Supabase z `context.locals`.
6.  **Logika biznesowa i dostęp do danych**: Serwis wykonuje logikę biznesową:
    - Sprawdza autoryzację (czy `user_id` notatki pasuje do ID zalogowanego użytkownika).
    - Wykonuje operacje na bazie danych Supabase (SELECT, INSERT, UPDATE, DELETE).
    - Mapuje wyniki z bazy danych (`NoteEntity`) na odpowiednie DTO (`NoteDTO`, `NoteSummaryDTO` itd.).
7.  **Obsługa Błędów w Serwisie**: Jeśli operacja się nie powiedzie (np. notatka nie znaleziona, brak uprawnień), serwis zgłasza błąd.
8.  **Odpowiedź**: Handler API przechwytuje wynik (dane lub błąd) z serwisu i formatuje go w standardową strukturę `ApiSuccessResponse`, `ApiMessageResponse` lub `ApiErrorResponse`, ustawiając odpowiedni kod statusu HTTP.

## 5. Względy Bezpieczeństwa

- **Uwierzytelnianie**: Każde żądanie do `/api/notes` będzie weryfikowane przez middleware Astro, który sprawdzi ważność tokenu sesji Supabase.
- **Autoryzacja**: Kluczowym elementem jest weryfikacja własności zasobu. Każda funkcja w `note.service.ts` musi bezwzględnie filtrować zapytania do bazy danych po `user_id` zalogowanego użytkownika. Zapobiegnie to atakom typu IDOR (Insecure Direct Object Reference). Próba dostępu do cudzych zasobów zwróci `403 Forbidden`.
- **Walidacja danych wejściowych**: Użycie Zod dla wszystkich danych wejściowych (parametry, ciało żądania) jest obowiązkowe, aby zapobiec nieprawidłowym lub złośliwym danym.
- **CSRF**: Astro domyślnie zapewnia pewną ochronę przed CSRF. Należy upewnić się, że żądania modyfikujące stan (`POST`, `PATCH`, `DELETE`) są prawidłowo obsługiwane.

## 6. Obsługa Błędów

- **Błędy klienta (4xx)**:
    - `400 Bad Request`: Błędy walidacji Zod; brak `previous_content` przy operacji `undo`.
    - `401 Unauthorized`: Brak lub nieważna sesja użytkownika.
    - `403 Forbidden`: Próba dostępu do notatki innego użytkownika.
    - `404 Not Found`: Notatka o podanym ID nie istnieje.
- **Błędy serwera (5xx)**:
    - `500 Internal Server Error`: Wszelkie nieoczekiwane błędy, takie jak problemy z połączeniem z bazą danych lub błędy w kodzie. Błędy te powinny być logowane na serwerze za pomocą `console.error` w celu ułatwienia debugowania.

Każda odpowiedź błędna będzie zgodna ze zdefiniowanym typem `ApiErrorResponse`.

## 7. Rozważania dotyczące Wydajności

- **Paginacja**: Endpoint `GET /notes` obecnie jej nie posiada. Jeśli liczba notatek na użytkownika może być duża, należy w przyszłości rozważyć dodanie paginacji (np. za pomocą parametrów `limit` i `offset`).
- **Indeksy bazy danych**: Należy upewnić się, że kolumna `user_id` w tabeli `notes` jest zindeksowana, aby przyspieszyć wyszukiwanie notatek dla konkretnego użytkownika. Supabase automatycznie tworzy indeks dla kluczy obcych, co powinno być wystarczające.
- **Rozmiar odpowiedzi**: Endpoint `GET /notes` zwraca `NoteSummaryDTO`, co jest dobrą praktyką, ponieważ nie przesyła pełnej `content` notatek, minimalizując rozmiar odpowiedzi.

## 8. Etapy Wdrożenia

1.  **Konfiguracja struktury plików**:
    - Utwórz plik `src/pages/api/notes/index.ts`.
    - Utwórz plik `src/pages/api/notes/[note_id].ts`.
    - Utwórz plik `src/pages/api/notes/[note_id]/undo.ts`.
2.  **Definicja schematów walidacji**:
    - Utwórz plik `src/lib/schemas/note.schema.ts`.
    - Zdefiniuj w nim schematy Zod dla: `ListNotesQuerySchema`, `CreateNoteSchema`, `UpdateNoteSchema`, `NoteIdParamSchema`.
3.  **Implementacja serwisu**:
    - Utwórz plik `src/lib/services/note.service.ts`.
    - Zaimplementuj wszystkie metody serwisu (`listNotes`, `createNote`, `getNoteById`, `updateNoteContent`, `deleteNote`, `undoNoteUpdate`), uwzględniając logikę biznesową i interakcje z Supabase. Każda metoda musi przyjmować `userId` i klienta Supabase.
4.  **Implementacja handlerów API**:
    - W plikach z kroku 1, zaimplementuj handlery dla każdej metody HTTP (`GET`, `POST`, `PATCH`, `DELETE`).
    - W każdym handlerze:
        - Pobierz dane z żądania (query, params, body).
        - Zwaliduj dane przy użyciu schematów Zod.
        - Wywołaj odpowiednią metodę serwisu.
        - Sformatuj odpowiedź (sukces lub błąd) i zwróć ją z odpowiednim kodem statusu.
5.  **Testowanie**:
    - Napisz testy jednostkowe dla logiki serwisu `note.service.ts`, mockując klienta Supabase.
    - Przeprowadź testy integracyjne dla każdego endpointu API, używając narzędzi takich jak Postman lub pisząc testy end-to-end, aby zweryfikować przepływ, uwierzytelnianie, autoryzację i obsługę błędów.
6.  **Dokumentacja**:
    - Upewnij się, że kod jest czytelny i dobrze skomentowany, zwłaszcza w warstwie serwisowej.
    - Zaktualizuj dokumentację API (np. w Postmanie lub Swaggerze), jeśli jest używana w projekcie.

# API Endpoint Implementation Plan: `/profile`

## 1. Przegląd punktu końcowego

Ten dokument opisuje plan wdrożenia punktu końcowego API `/profile`, który zarządza profilami konfiguracyjnymi AI dla użytkowników. Punkt końcowy umożliwia uwierzytelnionym użytkownikom pobieranie i aktualizowanie swoich ustawień, takich jak preferowany model językowy (LLM) i jego temperatura.

## 2. Szczegóły żądania

### GET /profile

- **Metoda HTTP**: `GET`
- **Struktura URL**: `/api/profile`
- **Opis**: Pobiera profil konfiguracji AI dla aktualnie uwierzytelnionego użytkownika.
- **Parametry**:
  - Wymagane: Nagłówek `Authorization: Bearer <SUPABASE_JWT>` w celu uwierzytelnienia użytkownika.
  - Opcjonalne: Brak.
- **Request Body**: Brak.

### PATCH /profile

- **Metoda HTTP**: `PATCH`
- **Struktura URL**: `/api/profile`
- **Opis**: Aktualizuje profil konfiguracji AI dla aktualnie uwierzytelnionego użytkownika. Dozwolone są częściowe aktualizacje.
- **Parametry**:
  - Wymagane: Nagłówek `Authorization: Bearer <SUPABASE_JWT>`.
  - Opcjonalne: Brak.
- **Request Body**:
    ```json
    {
      "llm_name": "claude-4-opus",
      "llm_temperature": 0.8
    }
    ```
  - `llm_name` (string, opcjonalny): Nazwa modelu językowego.
  - `llm_temperature` (number, opcjonalny): Temperatura modelu, musi być w zakresie `0.0` - `2.0`.

## 3. Wykorzystywane typy

Do implementacji zostaną wykorzystane następujące, predefiniowane typy z `src/types.ts`:

- **Odpowiedzi (DTOs)**:
    - `ProfileDTO`: Struktura danych profilu zwracana do klienta.
    - `ApiSuccessResponse<ProfileDTO>`: Wrapper dla pomyślnych odpowiedzi.
    - `ApiErrorResponse`: Wrapper dla odpowiedzi błędów.
- **Żądania (Command Models)**:
    - `UpdateProfileCommand`: Struktura danych dla ciała żądania `PATCH`.
- **Typy bazodanowe**:
    - `ProfileEntity`: Reprezentacja wiersza w tabeli `profiles`.

## 4. Szczegóły odpowiedzi

### Pomyślna odpowiedź (200 OK)

Zarówno `GET`, jak i `PATCH` w przypadku sukcesu zwracają kod `200 OK` z ciałem odpowiedzi w formacie `ApiSuccessResponse<ProfileDTO>`:

```json
{
  "success": true,
  "data": {
    "user_id": "c3d4e5f6-a7b8-9012-3456-7890abcdef12",
    "llm_name": "claude-3-sonnet-20240229",
    "llm_temperature": 1.0,
    "updated_at": "2025-10-25T09:00:00Z"
  }
}
```

### Odpowiedzi błędów

Błędy są zwracane w formacie `ApiErrorResponse`:

```json
{
  "success": false,
  "error": {
    "message": "Error message description."
  }
}
```

- **`400 Bad Request`**: Błąd walidacji danych wejściowych.
- **`401 Unauthorized`**: Brak lub nieprawidłowy token uwierzytelniający.
- **`404 Not Found`**: Profil dla danego użytkownika nie został znaleziony.
- **`500 Internal Server Error`**: Ogólny błąd serwera.

## 5. Przepływ danych

### GET /profile

1.  Middleware Astro (`src/middleware/index.ts`) przechwytuje żądanie i weryfikuje token JWT. Jeśli jest poprawny, dołącza sesję użytkownika i klienta Supabase do `context.locals`.
2.  Handler `GET` w `src/pages/api/profile.ts` jest wywoływany.
3.  Handler sprawdza obecność użytkownika w `context.locals.user`.
4.  Wywoływana jest metoda serwisu `ProfileService.getProfile(userId)`.
5.  Serwis wykonuje zapytanie do bazy Supabase: `SELECT * FROM profiles WHERE user_id = :userId`.
6.  Dane z bazy (`ProfileEntity`) są mapowane na `ProfileDTO` (w szczególności `llm_model` na `llm_name`).
7.  Handler zwraca odpowiedź `200 OK` z `ApiSuccessResponse<ProfileDTO>`.

### PATCH /profile

1.  Proces uwierzytelniania przebiega identycznie jak w `GET`.
2.  Handler `PATCH` w `src/pages/api/profile.ts` jest wywoływany.
3.  Ciało żądania jest odczytywane i walidowane przy użyciu predefiniowanej schemy Zod.
4.  Jeśli walidacja się powiedzie, wywoływana jest metoda serwisu `ProfileService.updateProfile(userId, validatedData)`.
5.  Serwis mapuje `llm_name` z `UpdateProfileCommand` na `llm_model` i wykonuje zapytanie `UPDATE` do bazy Supabase.
6.  Zaktualizowane dane są pobierane i mapowane na `ProfileDTO`.
7.  Handler zwraca odpowiedź `200 OK` z `ApiSuccessResponse<ProfileDTO>`.

## 6. Względy bezpieczeństwa

- **Uwierzytelnianie**: Wszystkie operacje na punkcie końcowym `/profile` wymagają ważnego tokena JWT, który jest weryfikowany przez middleware.
- **Autoryzacja**: Użytkownicy mogą modyfikować tylko i wyłącznie własny profil. ID użytkownika jest pobierane z zaufanego źródła (sesji na serwerze), a nie z parametrów żądania.
- **Walidacja danych**: Dane wejściowe dla `PATCH` są ściśle walidowane za pomocą `zod`, aby zapobiec zapisywaniu niepoprawnych wartości w bazie danych (np. temperatury poza dozwolonym zakresem).
- **Ochrona przed SQL Injection**: Użycie klienta Supabase ORM/Query Builder zapewnia ochronę przed atakami typu SQL Injection.

## 7. Obsługa błędów

- **Try-Catch**: Cała logika w handlerach API będzie opakowana w bloki `try...catch` w celu przechwytywania nieoczekiwanych wyjątków.
- **Logowanie**: W przypadku wystąpienia błędu `500`, szczegóły błędu zostaną zalogowane na serwerze w celu analizy.
- **Scenariusze błędów**:
  - **Brak sesji użytkownika**: Middleware lub handler zwraca `401 Unauthorized`.
  - **Błąd walidacji Zod**: Handler zwraca `400 Bad Request` z komunikatem o błędzie.
  - **Profil nie znaleziony w `getProfile`**: Serwis zwraca `null`, a handler `404 Not Found`.
  - **Błąd zapytania do Supabase**: Handler łapie błąd i zwraca `500 Internal Server Error`.

## 8. Rozważania dotyczące wydajności

- **Zapytania do bazy danych**: Operacje na tym punkcie końcowym generują proste, indeksowane zapytania (`SELECT` i `UPDATE` po kluczu głównym `user_id`), co zapewnia wysoką wydajność.
- **Rozmiar payloadu**: Zarówno żądania, jak i odpowiedzi mają mały rozmiar, co minimalizuje opóźnienia sieciowe.
- **Brak wąskich gardeł**: Ze względu na prostotę operacji, nie przewiduje się znaczących wąskich gardeł wydajnościowych.

## 9. Etapy wdrożenia

1.  **Utworzenie schemy walidacji**:
    - W nowym pliku `src/lib/schemas/profile.schema.ts` zdefiniować schemę Zod dla `UpdateProfileCommand`.

2.  **Implementacja serwisu profilu**:
    - Utworzyć plik `src/lib/services/profile.service.ts`.
    - Zaimplementować funkcję `getProfileByUserId(supabase: SupabaseClient, userId: string)`:
        - Pobiera profil z bazy danych.
        - Zwraca `ProfileEntity` lub `null`.
    - Zaimplementować funkcję `updateProfile(supabase: SupabaseClient, userId: string, data: UpdateProfileCommand)`:
        - Aktualizuje profil w bazie danych.
        - Zwraca zaktualizowany `ProfileEntity`.
    - Dodać funkcję pomocniczą do mapowania `ProfileEntity` na `ProfileDTO`.

3.  **Implementacja punktu końcowego API**:
    - Utworzyć plik `src/pages/api/profile.ts`.
    - Zaimplementować handler `GET`:
        - Sprawdzić uwierzytelnienie.
        - Wywołać `getProfileByUserId`.
        - Obsłużyć przypadek `404 Not Found`.
        - Zmapować encję na DTO i zwrócić `ApiSuccessResponse`.
    - Zaimplementować handler `PATCH`:
        - Sprawdzić uwierzytelnienie.
        - Zwalidować ciało żądania przy użyciu schemy Zod.
        - Wywołać `updateProfile`.
        - Zmapować encję na DTO i zwrócić `ApiSuccessResponse`.
    - Dodać globalną obsługę błędów `try...catch` w obu handlerach, aby zwracać `ApiErrorResponse` w przypadku niepowodzenia.

4.  **Aktualizacja Middleware (w razie potrzeby)**:
    - Upewnić się, że middleware w `src/middleware/index.ts` poprawnie obsługuje uwierzytelnianie i dołącza `user` oraz `supabase` do `context.locals`.

5.  **Testowanie**:
    - Przygotować testy manualne (np. przy użyciu cURL lub klienta API) dla wszystkich scenariuszy:
        - Pomyślne `GET` i `PATCH`.
        - Żądanie bez uwierzytelnienia (`401`).
        - `GET` dla użytkownika bez profilu (`404`).
        - `PATCH` z niepoprawnymi danymi (`400`).
        - Symulacja błędu bazy danych (`500`).

### Podsumowanie Decyzji Projektowych: Agent AI dla Aplikacji "ainotes"

Poniższy dokument zbiera wszystkie kluczowe decyzje dotyczące architektury, implementacji i zachowania agenta AI, który będzie sercem aplikacji.

#### 1. Architektura i Struktura Plików

-   **Komunikacja z LLM:** Za komunikację z modelami językowymi odpowiada modułowy `LLMService`. Został on zaimplementowany jako klasa abstrakcyjna (`src/lib/services/llm/llm.service.ts`), która definiuje jednolity interfejs. Pierwszą konkretną implementacją jest `OpenRouterService` (`src/lib/services/llm/openrouter.service.ts`), która komunikuje się z API OpenRouter.
-   **Logika Agenta:** Główna logika orkiestracji, zarządzanie konwersacją i wywoływanie narzędzi zostaną zaimplementowane w `agent.service.ts`. Agent będzie wchodził w interakcję z aplikacją poprzez jej wewnętrzne API (znajdujące się w `src/pages/api`), wykonując żądania HTTP w celu modyfikacji danych, takich jak notatki czy profil użytkownika.
-   **Struktura plików** w katalogu `src/lib` będzie następująca:
    ```
    src/lib/
    ├── services/
    │   ├── agent.service.ts
    │   ├── note.service.ts
    │   ├── profile.service.ts
    │   └── llm/
    │       ├── index.ts
    │       ├── llm.service.ts
    │       └── openrouter.service.ts
    └── prompts.ts
    ```

#### 2. Persona i Zachowanie Agenta

-   **Persona:** Agentka przyjmie postać **młodej, pełnej życia i pasji dziewczyny z Teksasu. Jest aktywna, lubi podróże - te małe i te duże. Ciekawi ją historia i duchowość. Czasem sie boi, ale i tak idzie na przód**.
-   **Zasięg Persony:** Jej unikalny charakter będzie widoczny **tylko w odpowiedziach tekstowych w czacie**. Wszystkie inne elementy UI (np. toasty, komunikaty systemowe) pozostaną neutralne i zwięzłe.
-   **Interakcja:** Agentka zawsze **prosi o doprecyzowanie** niejednoznacznych poleceń. Nie przeszkadzają jej pytania **"off-topic"** - chętnie na nie odpowiada bo życie to nie tylko praca.

#### 3. Implementacja Techniczna LLM

-   **Function Calling:** Wykorzystamy standard **Tool Use / Function Calling** oferowany przez OpenRouter do wywoływania zdefiniowanych narzędzi.
-   **Prompt Systemowy:** W pliku `src/lib/prompts.ts` znajdzie się prompt systemowy, który będzie zawierał:
    1.  Opis persony agentki.
    2.  Definicje dostępnych narzędzi i instrukcje ich użycia.
    3.  Miejsce na wygenerowane przez LLM podsumowanie wcześniejszej konwersacji.
    Do promptu systemowego będzie dodawana treść aktywnej notatki.
-   **Streaming:** Odpowiedzi tekstowe od agentki będą **streamowane** do interfejsu użytkownika w czasie rzeczywistym.
-   **Klucz API:** W fazie MVP klucz do API OpenRouter będzie przechowywany w pliku `.env` i używany po stronie serwera (przez proxy API w Astro), aby nie był publicznie dostępny w kodzie front-endowym.
-   **Konfiguracja Domyślna:** Nowy użytkownik startuje z domyślną temperaturą `1.0` i pierwszym modelem ze statycznej listy predefiniowanych modeli.

#### 4. Zarządzanie Konwersacją i Kontekstem

-   **Podsumowanie Kontekstu:** Użytkownik może w dowolnym momencie poprosić o podsumowanie rozmowy. Nowe podsumowanie będzie uwzględniać treść poprzedniego oraz dalszą konwersację, a następnie **zastąpi stare podsumowanie** w prompcie systemowym.
-   **Obsługa Błędów:** W przypadku błędu wykonania narzędzia (np. błąd walidacji, błąd serwera 500), informacja o błędzie zostanie przekazana z powrotem do LLM. Agentka sformułuje wtedy zrozumiałą dla użytkownika wiadomość o niepowodzeniu.
-   **Kolejność Operacji:** Wiadomość potwierdzająca wykonanie akcji (np. "Gotowe, notatka zmieniona!") pojawi się w czacie **dopiero po pomyślnym zwróceniu odpowiedzi z API**, aby uniknąć dezinformacji.

#### 5. Możliwości Agenta (Narzędzia)

Agent będzie miał do dyspozycji następujące narzędzia, realizowane przez wywołanie odpowiednich endpointów API aplikacji:

**`add_text_to_note(text_to_add: string)`**
-   **Cel:** Dodawanie tekstu na końcu aktywnej notatki.
-   **Implementacja:** Agent zna aktualną treść notatki, dołącza do niej nowy tekst, a następnie wysyła zaktualizowaną treść (`PATCH /api/notes/[note_id]`).

**`replace_note_content(new_title: string, new_content: string)`**
-   **Cel:** Zastąpienie całej treści i tytułu notatki.
-   **Implementacja:** Agent wysyła żądanie `PATCH /api/notes/[note_id]` z nowym tytułem i treścią.

**`undo_last_ai_edit()`**
-   **Cel:** Cofnięcie ostatniej zmiany w notatce.
-   **Implementacja:** Agent wysyła żądanie `POST /api/notes/[note_id]/undo`.

**`update_profile(llm_name: string | null, llm_temperature: number | null)`**
-   **Cel:** Aktualizacja konfiguracji AI dla użytkownika.
-   **Implementacja:** Agent wysyła żądanie `PATCH /api/profile` z nowymi ustawieniami.

**`find_model(approx_model_name: string)`**
-   **Cel:** Wyszukanie prawidłowej nazwy modelu na podstawie przybliżonej nazwy podanej przez użytkownika.
-   **Implementacja:** Agent wywołuje bezpośrednio metodę `recognizeModel` z `LLMService`, ponieważ obie usługi działają po stronie serwera. Ta operacja nie wymaga żądania API.

**`create_new_note()`**
-   **Cel:** Utworzenie nowej notatki.
-   **Implementacja:** Agent wysyła żądanie `POST /api/notes`.

**`delete_note()`**
-   **Cel:** Usunięcie aktywnej notatki.
-   **Implementacja:** Agent wysyła żądanie `DELETE /api/notes/[note_id]`.

**`summarize_conversation()`**
-   **Cel:** Podsumowanie rozmowy, zapisanie podsumowania do `conversation_summary`, które będzie dodawane do promptu systemowego.

Funkcje te będą zaimplementowane w src/lib/llm/tools.ts

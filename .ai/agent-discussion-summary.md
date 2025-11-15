### Podsumowanie Decyzji Projektowych: Agent AI dla Aplikacji "ainotes"

Poniższy dokument zbiera wszystkie kluczowe decyzje dotyczące architektury, implementacji i zachowania agenta AI, który będzie sercem aplikacji.

#### 1. Architektura i Struktura Plików

-   **Komunikacja z LLM:** Za komunikację z API OpenRouter będzie odpowiadał dedykowany `LLMService`.
-   **Logika Agenta:** Główna logika orkiestracji, zarządzanie konwersacją i wywoływanie narzędzi zostaną zaimplementowane w `AgentService`.
-   **Struktura plików** w katalogu `src/lib` będzie następująca:
    ```
    src/lib/
    ├── services/
    │   ├── AgentService.ts
    │   └── LLMService.ts
    ├── tools/
    │   ├── add_text_to_note.ts
    │   ├── find_model.ts
    │   ├── replace_note_content.ts
    │   ├── undo_last_ai_edit.ts
    │   └── update_profile.ts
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

#### 5. Zdefiniowane Narzędzia (Tools)

Agent będzie miał do dyspozycji następujące narzędzia:

**`add_text_to_note(text_to_add: string)`**
-   **Cel:** Dodawanie tekstu na końcu notatki. Używane głównie do obsługi dyktowania (np. po komendzie "Dopisz do notatki...").

**`replace_note_content(new_title: string, new_content: string)`**
-   **Cel:** Zastąpienie całej treści i tytułu notatki nową wersją. Używane do wszystkich poleceń modyfikujących istniejącą treść (formatowanie, usuwanie, przeredagowywanie).

**`undo_last_ai_edit()`**
-   **Cel:** Cofnięcie ostatniej zmiany w notatce wykonanej przez AI.

**`update_profile(llm_model: string | null, llm_temperature: number | null)`**
-   **Cel:** Aktualizacja konfiguracji AI dla użytkownika (model i temperatura).

**`find_model(approx_model_name: string)`**
-   **Cel:** Wyszukanie prawidłowej nazwy modelu na podstawie przybliżonej nazwy podanej przez użytkownika.
-   **Implementacja:** Narzędzie będzie przeszukiwać **statyczną listę kilkunastu modeli** zdefiniowaną w kodzie. W przypadku wieloznaczności agentka sama wybierze najlepszą opcję i poinformuje o tym użytkownika.

**`create_new_note()`**
-   **Cel:** Utworzenie nowej notatki.

**`delete_note()`**
-   **Cel:** Usunięcie notatki.

**`symmarize_conversation()`**
-   **Cel:** Podsumowanie rozmowy, zapisanie podsumowania do conversation_summary które będzie dodawane do prompty systemowego.

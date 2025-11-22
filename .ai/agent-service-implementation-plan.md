# Przewodnik Implementacji: AgentService

## 1. Opis Usługi

`AgentService` jest centralnym elementem logiki AI w aplikacji. Jego zadaniem jest orkiestracja interakcji między użytkownikiem, modelem językowym (LLM) a usługami aplikacji (np. `NoteService`, `ProfileService`). Usługa zarządza cyklem życia konwersacji, konstruuje prompty, interpretuje odpowiedzi LLM, wywołuje odpowiednie narzędzia i obsługuje błędy.

## 2. Opis Konstruktora

Konstruktor `AgentService` inicjalizuje wszystkie niezbędne zależności. Kluczową zmianą jest usunięcie bezpośrednich referencji do `NoteService` i `ProfileService`. Zamiast tego, serwis przyjmuje `APIContext` z Astro, co umożliwia mu wykonywanie uwierzytelnionych zapytań do wewnętrznego API aplikacji.

```typescript
import { LLMService } from './llm/llm.service';
import type { APIContext } from 'astro';

export class AgentService {
  private llmService: LLMService;
  private apiContext: APIContext;
  private conversationHistory: Message[]; // Definicja typu Message z OpenRouter
  private conversationSummary: string;

  constructor(
    llmService: LLMService,
    apiContext: APIContext
  ) {
    this.llmService = llmService;
    this.apiContext = apiContext;
    this.conversationHistory = [];
    this.conversationSummary = ''; // Początkowo puste podsumowanie
  }
}
```

-   **`llmService`**: Instancja serwisu do komunikacji z LLM (np. `OpenRouterService`).
-   **`apiContext`**: Kontekst żądania API z Astro. Umożliwia dostęp do ciasteczek (uwierzytelnianie) oraz konstruowanie pełnych adresów URL do wewnętrznego API.
-   **`conversationHistory`**: Prywatne pole do przechowywania historii wiadomości w bieżącej sesji.
-   **`conversationSummary`**: Prywatne pole przechowujące wygenerowane przez AI podsumowanie rozmowy.

## 3. Metody i Pola Publiczne

### `handleUserMessage(message: string, activeNote: Note): Promise<ReadableStream>`

Główna metoda publiczna, która przyjmuje wiadomość od użytkownika i zwraca strumień z odpowiedzią od agenta.

-   **Kroki:**
    1.  Pobiera profil użytkownika (`llm_name`, `llm_temperature`) za pomocą `profileService`.
    2.  Konstruuje prompt systemowy, używając `conversationSummary` i treści `activeNote`.
    3.  Dodaje nową wiadomość użytkownika do `conversationHistory`.
    4.  Wywołuje `this.llmService.chatStream()` z pełną historią wiadomości, konfiguracją modelu i definicjami narzędzi.
    5.  Przetwarza strumień odpowiedzi:
        -   Jeśli odpowiedź zawiera wywołanie narzędzia (`tool_use`), przerywa strumień, wykonuje narzędzie i wywołuje `llmService` ponownie z wynikiem działania narzędzia.
        -   Jeśli odpowiedź jest wiadomością tekstową, przekazuje strumień bezpośrednio do klienta.
    6.  Zwraca finalny `ReadableStream` do dalszego przetwarzania przez API Astro.

## 4. Metody i Pola Prywatne

### `buildSystemPrompt(activeNoteContent: string): string`

Prywatna metoda do dynamicznego tworzenia promptu systemowego.

-   **Logika:**
    1.  Łączy statyczny opis persony agentki (z `src/lib/prompts.ts`).
    2.  Dołącza `this.conversationSummary`, jeśli nie jest pusty.
    3.  Dołącza instrukcje dotyczące użycia narzędzi.
    4.  Dołącza treść aktywnej notatki (`activeNoteContent`), aby zapewnić kontekst.
    5.  Zwraca finalny ciąg znaków.

### `executeTool(toolCall: ToolCall): Promise<ToolResult>`

Metoda odpowiedzialna za wykonanie narzędzia, którego zażądał LLM.

-   **Logika:**
    1.  Używa instrukcji `switch` na `toolCall.name`, aby zidentyfikować, które narzędzie wywołać.
    2.  Dla każdego przypadku (`case`):
        -   **Zamiast wywoływać metody serwisów**, konstruuje i wykonuje żądanie `fetch` do odpowiedniego endpointu API (np. `PATCH /api/notes/[note_id]`).
        -   Pobiera bazowy URL z `this.apiContext.url.origin`.
        -   Przekazuje nagłówki (w tym ciasteczka) z przychodzącego żądania (`this.apiContext.request.headers`), aby zachować kontekst uwierzytelniania użytkownika.
        -   Używa bloku `try...catch` do obsługi błędów sieciowych i odpowiedzi API.
    3.  W przypadku sukcesu, zwraca obiekt `ToolResult` z wynikiem operacji.
    4.  W przypadku błędu, zwraca obiekt `ToolResult` z informacją o błędzie. Ta informacja zostanie przekazana z powrotem do LLM.
    5.  **Wyjątek**: Narzędzie `find_model` nadal wywołuje bezpośrednio metodę `this.llmService.recognizeModel`, ponieważ obie operacje odbywają się w logice serwerowej i nie wymagają API.

### `getToolDefinitions(): Tool[]`

Zwraca tablicę definicji narzędzi w formacie JSON Schema, wymaganym przez API OpenRouter. Te definicje będą przechowywane w `src/lib/llm/tools.ts`.

## 5. Obsługa Błędów

-   **Błędy API LLM**: `LLMService` jest odpowiedzialny za obsługę błędów sieciowych i błędów API (np. 401, 429, 500). `AgentService` powinien być przygotowany na przechwycenie tych błędów i zwrócenie użytkownikowi zrozumiałej wiadomości.
-   **Błędy Wykonania Narzędzi**: Metoda `executeTool` musi posiadać robustną obsługę błędów. Jeśli `noteService.deleteNote()` zwróci błąd, informacja o nim musi zostać opakowana i wysłana z powrotem do LLM, aby agentka mogła poinformować użytkownika o niepowodzeniu.
-   **Błędne Wywołanie Narzędzia przez LLM**: Jeśli LLM spróbuje wywołać nieistniejące narzędzie lub poda nieprawidłowe argumenty, `executeTool` powinien to wykryć, zwrócić błąd, który zostanie przekazany do LLM w następnym kroku.

## 6. Kwestie Bezpieczeństwa

-   **Walidacja Danych Wejściowych**: Każde narzędzie, które przyjmuje dane wejściowe (np. `add_text_to_note`), musi walidować i sanityzować te dane przed ich przetworzeniem, aby zapobiec atakom typu injection.
-   **Zarządzanie Kluczami API**: Klucz API do OpenRouter musi być przechowywany wyłącznie po stronie serwera w zmiennych środowiskowych i nigdy nie może być eksponowany na frontendzie.


## 7. Plan Wdrożenia Krok po Kroku

### ✅ UKOŃCZONE

1.  **✅ Stworzenie Plików i Podstawowej Struktury:**
    -   ✅ Utworzono plik `src/lib/services/agent.service.ts`.
    -   ✅ Zdefiniowano klasę `AgentService` z konstruktorem i wymaganymi polami prywatnymi (w tym `apiContext`).
    -   ✅ Utworzono plik `src/lib/tools.ts` do przechowywania definicji narzędzi.
    -   ✅ Utworzono plik `src/lib/prompts.ts` do przechowywania persony i logiki budowania promptu.

2.  **✅ Implementacja Logiki Promptów i Narzędzi:**
    -   ✅ W `src/lib/prompts.ts`, zdefiniowano stałą `AGENT_PERSONA` z personą agentki i funkcję `buildSystemPrompt`.
    -   ✅ W `src/lib/tools.ts`, zdefiniowano tablicę z 8 narzędziami zgodnie ze schematem OpenRouter (JSON Schema).
    -   ✅ Dodano funkcję pomocniczą `isValidToolName()` do walidacji.

3.  **✅ Implementacja `executeTool` (z refaktoryzacją Registry Pattern):**
    -   ✅ W `agent.service.ts`, zaimplementowano prywatną metodę `executeTool` z wzorcem Registry.
    -   ✅ Utworzono osobne handlery dla każdego narzędzia (`handleAddTextToNote`, `handleReplaceNoteContent`, itp.).
    -   ✅ Zarejestrowano wszystkie narzędzia w `toolRegistry` (Map).
    -   ✅ Dla każdego wywołania narzędzia, zaimplementowano logikę opartą o `fetch` do odpowiedniego endpointu API z przekazywaniem nagłówków.
    -   ✅ Dodano bloki `try...catch` dla każdego żądania `fetch`.
    -   ✅ Narzędzie `find_model` wywołuje `llmService.recognizeModel` bezpośrednio.

4.  **✅ Implementacja Głównej Metody `handleUserMessage`:**
    -   ✅ Pobieranie danych profilu użytkownika za pomocą `fetchUserProfile()`.
    -   ✅ Budowanie tablicy `messages` z promptem systemowym, historią i nową wiadomością.
    -   ✅ Zaimplementowano pętlę agentyczną (`agenticLoop`):
        -   ✅ Wywołanie LLM z narzędziami.
        -   ✅ Sprawdzanie, czy odpowiedź zawiera `tool_calls`.
        -   ✅ Wykonywanie narzędzi za pomocą `executeTool`.
        -   ✅ Dodawanie wyników narzędzi do historii wiadomości.
        -   ✅ Ponowne wywołanie LLM z zaktualizowaną historią.
        -   ✅ Zwracanie finalnej odpowiedzi tekstowej.
    -   ✅ Dodano metodę `createStreamingResponse()` do streamingu odpowiedzi.

5.  **✅ Konfiguracja Komunikacji z OpenRouter API:**
    -   ✅ Rozszerzono `LLMService` o abstrakcyjną metodę `sendMessagesWithTools`.
    -   ✅ Zaimplementowano `sendMessagesWithTools` w `OpenRouterService`.
    -   ✅ Metoda obsługuje przekazywanie `tools` do API OpenRouter.
    -   ✅ Poprawnie formatuje odpowiedzi z `tool_calls` i `content`.
    -   ✅ Zwraca `LLMResponse` z informacją o `finish_reason`.
    -   ✅ Metoda `recognizeModel` już istniała i działa poprawnie.

6.  **✅ Stworzenie API Endpointu w Astro:**
    -   ✅ Utworzono plik `src/pages/api/agent.ts`.
    -   ✅ Endpoint obsługuje żądania `POST`.
    -   ✅ Inicjalizuje `OpenRouterService` z kluczem API z zmiennych środowiskowych.
    -   ✅ Tworzy instancję `AgentService`, przekazując `llmService` oraz kontekst `APIContext`.
    -   ✅ Wywołuje `agentService.handleUserMessage` z wiadomością z ciała żądania.
    -   ✅ Zwraca `ReadableStream` otrzymany z serwisu jako odpowiedź.
    -   ✅ Dodano pełną walidację danych wejściowych i obsługę błędów.

### 🔜 DO ZROBIENIA

7.  **Testowanie i Iteracja:**
    -   ⏳ Napisać testy jednostkowe dla `AgentService`, mockując jego zależności.
    -   ⏳ Przetestować ręcznie działanie każdego narzędzia poprzez interfejs czatu.
    -   ⏳ Sprawdzić działanie obsługi błędów, symulując awarie w mockowanych serwisach.
    -   ⏳ Zintegrować frontend z endpointem `/api/agent`.

## 8. Uwagi Implementacyjne

### Zaimplementowane Wzorce Projektowe

1. **Registry Pattern** - Użyty w `AgentService` do zarządzania handlerami narzędzi:
   - Każde narzędzie ma dedykowany handler
   - Handlery są rejestrowane w konstruktorze w `toolRegistry` (Map)
   - `executeTool` deleguje wykonanie do odpowiedniego handlera
   - Łatwe dodawanie nowych narzędzi bez modyfikacji głównej logiki

2. **Agentic Loop Pattern** - Pętla orkiestracyjna w `agenticLoop`:
   - Wywołuje LLM → sprawdza tool calls → wykonuje narzędzia → wywołuje ponownie
   - Maksymalna liczba iteracji zapobiega nieskończonym pętlom
   - Pętla kończy się, gdy LLM zwróci finalną odpowiedź tekstową

3. **Dependency Injection** - AgentService przyjmuje zależności przez konstruktor:
   - `LLMService` - abstrakcja komunikacji z LLM
   - `APIContext` - kontekst Astro do wykonywania uwierzytelnionych żądań API

### Bezpieczeństwo

- ✅ Klucz API OpenRouter przechowywany wyłącznie po stronie serwera
- ✅ Wszystkie wywołania narzędzi zachowują kontekst uwierzytelniania użytkownika
- ✅ Walidacja danych wejściowych na poziomie endpointu
- ✅ Obsługa błędów z użytecznymi komunikatami bez ujawniania szczegółów wewnętrznych

### Dalsze Usprawnienia (Opcjonalne)

- 🔮 Dodać streaming w czasie rzeczywistym (zamiast bufora w `createStreamingResponse`)
- 🔮 Dodać rate limiting dla endpointu `/api/agent`
- 🔮 Zapisywanie historii konwersacji do bazy danych
- 🔮 Metryki i monitoring wywołań LLM

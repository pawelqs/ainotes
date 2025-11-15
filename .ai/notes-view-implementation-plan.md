# Plan implementacji widoku Głównego

## 1. Przegląd
Celem tego dokumentu jest szczegółowe zaplanowanie implementacji głównego widoku aplikacji `/notes`. Widok ten stanowi centrum interakcji użytkownika, umożliwiając zarządzanie notatkami (tworzenie, edycja, usuwanie) oraz interakcję z asystentem AI za pomocą głosu. Składa się z trójpanelowego layoutu: listy notatek, edytora aktywnej notatki oraz panelu czatu z AI. Plan uwzględnia wymagania PRD, historyjki użytkowników oraz specyfikację techniczną.

## 2. Routing widoku
Widok będzie dostępny pod chronioną ścieżką `/notes`. Dostęp do tej ścieżki powinien być zabezpieczony przez middleware weryfikujący autentykację użytkownika (np. token Supabase).

## 3. Struktura komponentów
Komponenty zostaną zaimplementowane w React i osadzone na stronie Astro. Główna logika stanu i interakcji będzie zarządzana po stronie klienta.

```
/src/pages/notes.astro
└── Layout.astro
    └── NotesView.tsx (client:load)
        ├── NotesListPanel.tsx
        │   ├── Button (shadcn/ui - "Nowa notatka")
        │   ├── ScrollArea (shadcn/ui)
        │   │   └── NoteListItem.tsx[]
        │   │       └── Button (shadcn/ui - Ikona usunięcia)
        │   └── Button (shadcn/ui - "Ustawienia")
        ├── NoteEditorPanel.tsx
        │   ├── ActionButtons.tsx
        │   │   ├── Button (shadcn/ui - "Kopiuj")
        │   │   ├── Button (shadcn/ui - "Usuń")
        │   │   └── Button (shadcn/ui - "Cofnij")
        │   ├── Input (shadcn/ui - Tytuł notatki)
        │   ├── Textarea (shadcn/ui - Treść notatki)
        │   └── MicrophoneButton.tsx
        ├── ChatPanel.tsx
        │   ├── ScrollArea (shadcn/ui)
        │   │   └── ChatMessage.tsx[]
        │   └── Input (shadcn/ui - Pole do wpisywania wiadomości)
        ├── AISettingsDialog.tsx (Dialog z shadcn/ui)
        └── DeleteConfirmationDialog.tsx (AlertDialog z shadcn/ui)
```

## 4. Szczegóły komponentów

### `NotesView.tsx` (Komponent Główny)
- **Opis**: Główny kontener aplikacji, który zarządza stanem globalnym widoku, takim jak lista notatek, aktywna notatka, stan ładowania i błędy. Renderuje poszczególne panele i modale.
- **Główne elementy**: `div` (kontener CSS Grid), `NotesListPanel`, `NoteEditorPanel`, `ChatPanel`, `AISettingsDialog`, `DeleteConfirmationDialog`, `Sonner` (dla powiadomień).
- **Obsługiwane interakcje**: Zarządza przekazywaniem zdarzeń z komponentów dzieci do hooka `useNotes` (np. wybór notatki, tworzenie nowej).
- **Typy**: `NoteSummaryDTO`, `NoteDTO`, `ProfileDTO`.
- **Propsy**: Brak.

### `NotesListPanel.tsx`
- **Opis**: Lewy panel wyświetlający listę notatek użytkownika oraz przyciski akcji ("Nowa notatka", "Ustawienia").
- **Główne elementy**: `Button` ("Nowa notatka"), `ScrollArea` z listą komponentów `NoteListItem`, `Button` ("Ustawienia").
- **Obsługiwane interakcje**:
    - Kliknięcie "Nowa notatka": Wywołuje funkcję `onCreateNewNote`.
    - Kliknięcie na element listy (`NoteListItem`): Wywołuje funkcję `onSelectNote` z `note_id`.
    - Kliknięcie przycisku usunięcia na `NoteListItem`: Wywołuje funkcję `onDeleteNote` z `note_id`.
    - Kliknięcie "Ustawienia": Wywołuje `onSettingsClick`.
- **Typy**: `NoteSummaryDTO`.
- **Propsy**:
    - `notes: NoteSummaryDTO[]`
    - `activeNoteId: string | null`
    - `onSelectNote: (noteId: string) => void`
    - `onCreateNewNote: () => void`
    - `onDeleteNote: (noteId: string) => void`
    - `isLoading: boolean`
    - `onSettingsClick: () => void`

### `NoteListItem.tsx`
- **Opis**: Komponent wyświetlający pojedynczy element na liście notatek, zawierający tytuł, datę ostatniej aktualizacji oraz przycisk usunięcia.
- **Główne elementy**: Główny przycisk `button` dla selekcji notatki, tytuł notatki (`div`), data aktualizacji (`div`), mały przycisk ikony `Button` (np. ikona kosza z `lucide-react`) do usunięcia notatki.
- **Obsługiwane interakcje**:
    - Kliknięcie w główny obszar elementu: Wywołuje `onClick` (selekcja notatki).
    - Kliknięcie w przycisk usunięcia: Wywołuje `onDelete` z propagacją zdarzenia zatrzymaną (`stopPropagation`), aby nie wywołać selekcji notatki.
- **UX**:
    - Przycisk usunięcia powinien być dyskretny (np. pokazywany tylko przy hover lub zawsze widoczny, ale z mniejszym rozmiarem).
    - Przycisk usunięcia powinien być wyraźnie oddzielony wizualnie od obszaru wyboru notatki.
    - Element powinien mieć wizualne oznaczenie, gdy jest aktywny/wybrany.
- **Dostępność**:
    - Oba przyciski (selekcja i usunięcie) muszą mieć odpowiednie `aria-label`.
    - Przycisk usunięcia powinien mieć `aria-label` w stylu "Usuń notatkę [tytuł notatki]".
- **Typy**: `NoteSummaryDTO`.
- **Propsy**:
    - `note: NoteSummaryDTO`
    - `isSelected: boolean`
    - `onClick: () => void`
    - `onDelete: () => void`

### `NoteEditorPanel.tsx`
- **Opis**: Centralny panel, w którym użytkownik może edytować treść aktywnej notatki i interagować z nią.
- **Główne elementy**: `ActionButtons`, `Input` do edycji tytułu, `Textarea` do edycji treści, `MicrophoneButton`.
- **Obsługiwane interakcje**:
    - Zmiana tytułu w `Input`: Wywołuje `onTitleChange`.
    - Zmiana treści w `Textarea`: Wywołuje `onContentChange`.
    - Interakcje z `ActionButtons` (kopiuj, usuń, cofnij).
    - Interakcje z `MicrophoneButton` (przytrzymanie, podwójne kliknięcie).
- **Typy**: `NoteDTO`, `ActiveNoteState` (ViewModel).
- **Propsy**:
    - `activeNote: ActiveNoteState | null`
    - `onTitleChange: (title: string) => void`
    - `onContentChange: (content: string) => void`
    - `onSave: () => void`
    - `onCopy: () => void`
    - `onDelete: () => void`
    - `onUndo: () => void`
    - `onMicrophoneClick: () => void`
    - `onMicrophoneDoubleClick: () => void`

### `AISettingsDialog.tsx`
- **Opis**: Modal do manualnej konfiguracji ustawień AI (model, temperatura).
- **Główne elementy**: `Dialog`, `Input` (dla `llm_name`), `Slider` (dla `llm_temperature`).
- **Obsługiwane interakcje**:
    - Zmiana wartości w polach formularza.
    - Zapisanie zmian: Wywołuje `onSave` z nowymi ustawieniami.
- **Warunki walidacji**:
    - `llm_name`: Nie może być puste.
    - `llm_temperature`: Wartość musi być w zakresie od 0.0 do 2.0.
- **Typy**: `ProfileDTO`, `UpdateProfileCommand`.
- **Propsy**:
    - `profile: ProfileDTO`
    - `isOpen: boolean`
    - `onOpenChange: (isOpen: boolean) => void`
    - `onSave: (newSettings: UpdateProfileCommand) => void`

### `ChatPanel.tsx`
- **Opis**: Prawy panel wyświetlający historię konwersacji z asystentem AI i umożliwiający interakcję tekstową.
- **Główne elementy**: `ScrollArea` z listą komponentów `ChatMessage`, `Input` do wpisywania wiadomości.
- **Obsługiwane interakcje**:
    - Wysłanie wiadomości: Wywołuje `onSendMessage` po zatwierdzeniu.
- **Typy**: `Message`.
- **Propsy**:
    - `messages: Message[]`
    - `onSendMessage: (content: string) => void`
    - `isLoading: boolean`

### `ChatMessage.tsx`
- **Opis**: Komponent wyświetlający pojedynczą wiadomość w czacie, rozróżniający wizualnie wiadomości od użytkownika i asystenta.
- **Główne elementy**: `div` z odpowiednią stylizacją w zależności od roli.
- **Typy**: `Message`.
- **Propsy**:
    - `message: Message`

## 5. Typy
Oprócz typów DTO z `src/types.ts` (`NoteSummaryDTO`, `NoteDTO`, `ProfileDTO`), wprowadzimy następujące typy `ViewModel` dla lepszego zarządzania stanem UI.

```typescript
// ViewModel dla aktywnej notatki w edytorze
export type ActiveNoteState = NoteDTO & {
  isDirty: boolean;       // Czy treść została zmieniona od ostatniego zapisu
  isSaving: boolean;      // Czy trwa proces zapisu
  canUndo: boolean;       // Czy ostatnia operacja AI może być cofnięta
};

// ViewModel dla elementu na liście notatek
export type NoteViewItem = NoteSummaryDTO & {
  isSelected: boolean;    // Czy notatka jest aktualnie wybrana
};

// ViewModel dla wiadomości w czacie
export type Message = {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: string;
};
```

## 6. Zarządzanie stanem
Zarządzanie stanem zostanie scentralizowane w dedykowanych hookach React, aby zapewnić separację logiki i czytelność.

- **`useNotes`**:
  - **Cel**: Zarządzanie stanem notatek (lista, aktywna notatka), obsługa operacji CRUD, interakcji z API `/notes`.
  - **Zarządzany stan**:
    - `notes: NoteSummaryDTO[]`
    - `activeNote: ActiveNoteState | null`
    - `isLoading: boolean`
    - `error: ApiErrorResponse | null`
  - **Udostępniane akcje**:
    - `fetchNotes()`
    - `selectNote(noteId: string)`
    - `createNewNote()`
    - `updateActiveNoteTitle(title: string)`
    - `updateActiveNoteContent(content: string)`
    - `saveActiveNote()`
    - `deleteNote(noteId: string)`
    - `undoLastAIEdit()`

- **`useProfile`**:
  - **Cel**: Zarządzanie profilem konfiguracyjnym AI.
  - **Zarządzany stan**: `profile: ProfileDTO | null`.
  - **Udostępniane akcje**: `fetchProfile()`, `updateProfile(data: UpdateProfileCommand)`.

- **`useSpeechRecognition`**:
  - **Cel**: Zarządzanie procesem nagrywania audio z mikrofonu przy użyciu `MediaRecorder` API.
  - **Zarządzany stan**: `isRecording: boolean`.
  - **Udostępniane akcje**: `startRecording()`, `stopRecording()`.
  - **Dodatkowe**: Akcja `stopRecording` powinna wywołać callback `onRecordingComplete(audioBlob: Blob)` z nagranym dźwiękiem.

- **`useChat`**:
  - **Cel**: Centralny punkt zarządzania interakcją z AI. Odpowiada za wysyłanie poleceń (zarówno tekstowych, jak i nagrań audio) do endpointu `/api/chat`.
  - **Zarządzany stan**: `messages: Message[]`, `isLoading: boolean`.
  - **Udostępniane akcje**: `sendMessage(data: string | Blob)`. Akcja ta formatuje dane (`string` do formatu OpenAI, `Blob` do `FormData`) i (w przyszłości) wysyła je do API. W odpowiedzi aktualizuje notatkę.

## 7. Integracja API
Integracja z API będzie realizowana wewnątrz hooków `useNotes`, `useProfile` i `useChat` przy użyciu `fetch`.

- **`GET /notes`**: Wywoływane przy inicjalizacji `useNotes` do pobrania listy notatek.
  - Typ odpowiedzi: `ApiSuccessResponse<NoteSummaryDTO[]>`
- **`POST /notes`**: Wywoływane przez `createNewNote`.
  - Typ odpowiedzi: `ApiSuccessResponse<NoteCreatedDTO>`
- **`GET /notes/{note_id}`**: Wywoływane przez `selectNote`.
  - Typ odpowiedzi: `ApiSuccessResponse<NoteDTO>`
- **`PATCH /notes/{note_id}`**: Wywoływane przez `saveActiveNote`.
  - Typ żądania: `UpdateNoteCommand`
  - Typ odpowiedzi: `ApiSuccessResponse<NoteUpdatedDTO>`
- **`DELETE /notes/{note_id}`**: Wywoływane przez `deleteNote`.
  - Typ odpowiedzi: `ApiMessageResponse`
- **`POST /notes/{note_id}/undo`**: Wywoływane przez `undoLastAIEdit`.
  - Typ odpowiedzi: `ApiSuccessResponse<NoteUndoDTO>`
- **`GET /profile`**: Wywoływane przy inicjalizacji `useProfile`.
  - Typ odpowiedzi: `ApiSuccessResponse<ProfileDTO>`
- **`PATCH /profile`**: Wywoływane przez `updateProfile`.
  - Typ żądania: `UpdateProfileCommand`
  - Typ odpowiedzi: `ApiSuccessResponse<ProfileDTO>`

- **`POST /api/chat` (Mocked)**:
  - **Opis**: Wysyła polecenie użytkownika (tekst lub nagranie audio) do przetworzenia przez AI. W przyszłości endpoint będzie obsługiwał oba formaty.
  - **Typ żądania**: `{ message: string, noteId: string }` lub `FormData` z plikiem audio.
  - **Mockowana odpowiedź**: Dla celów implementacji UI, hook `useChat` będzie wysyłał tylko transkrypcję tekstową (`message`). Nie będzie faktycznie wykonywał wywołania sieciowego. Zamiast tego, po wywołaniu `sendMessage`, natychmiast wywoła akcję z `useNotes`, aby dołączyć do treści notatki stały tekst, np. "\n\n---\n*To jest przykładowy tekst dodany przez AI.*".

## 8. Interakcje użytkownika
- **Tworzenie notatki**: Kliknięcie "Nowa notatka" -> wywołanie `POST /notes` -> dodanie nowej notatki do listy i jej aktywacja -> ustawienie fokusu na edytorze.
- **Zmiana notatki**: Kliknięcie na notatkę na liście -> wywołanie `GET /notes/{id}` -> wyświetlenie treści w edytorze.
- **Edycja manualna**: Użytkownik pisze w `Textarea` -> stan `isDirty` ustawiany na `true`, przycisk "Cofnij" jest deaktywowany. Zapis następuje po `Ctrl+S`.
- **Edycja przez AI (z użyciem mikrofonu)**: Użytkownik przytrzymuje mikrofon -> `useSpeechRecognition.startRecording()` -> po zwolnieniu przycisku, `stopRecording()` zwraca `Blob` z nagraniem -> `Blob` jest przekazywany do `useChat.sendMessage()` -> mockowana logika `useChat` wywołuje `useNotes.updateActiveNoteContent()`, dodając stały tekst do bieżącej notatki -> stan `canUndo` jest ustawiany na `true`.
- **Edycja przez AI (z użyciem czatu)**: Użytkownik wpisuje wiadomość w `ChatPanel` -> wiadomość (`string`) jest przekazywana do `useChat.sendMessage()` -> mockowana logika `useChat` wywołuje `useNotes.updateActiveNoteContent()`, dodając stały tekst do bieżącej notatki -> stan `canUndo` jest ustawiany na `true`.
- **Usuwanie notatki z listy**: Kliknięcie przycisku usunięcia na `NoteListItem` -> pokazanie `DeleteConfirmationDialog` -> po potwierdzeniu wywołanie `DELETE /notes/{id}` -> usunięcie z listy -> jeśli usunięta notatka była aktywna, dezaktywacja edytora lub wybór innej notatki.
- **Usuwanie notatki z edytora**: Kliknięcie "Usuń" w `ActionButtons` -> pokazanie `DeleteConfirmationDialog` -> po potwierdzeniu wywołanie `DELETE /notes/{id}` -> usunięcie z listy -> dezaktywacja edytora lub wybór innej notatki.
- **Zmiana ustawień AI**: Podwójne kliknięcie w mikrofon -> otwarcie `AISettingsDialog` -> zapisanie zmian -> wywołanie `PATCH /profile`.

## 9. Warunki i walidacja
- **Przycisk "Cofnij" (`canUndo`)**: Aktywny tylko wtedy, gdy ostatnia zmiana została wykonana przez AI. Każda manualna edycja przez użytkownika (`onContentChange`) ustawia `canUndo` na `false`.
- **Formularz `AISettingsDialog`**:
  - `llm_name`: Pole wymagane, walidacja po stronie klienta przed wysłaniem.
  - `llm_temperature`: Wartość musi należeć do przedziału [0.0, 2.0]. Walidacja za pomocą atrybutów `min` i `max` komponentu `Slider` oraz dodatkowa weryfikacja przed wysłaniem.
- **Zapis notatki**: Zapis (`PATCH /notes/{id}`) jest wyzwalany skrótem klawiszowym `Ctrl+S`, a nie po każdej zmianie, aby uniknąć nadmiernych wywołań API.

## 10. Obsługa błędów
- **Błędy API**: Każde nieudane zapytanie do API (np. błąd sieci, status 500) powinno skutkować wyświetleniem powiadomienia (inline/toast/sonner) z czytelną informacją dla użytkownika.
- **Błąd zapisu notatki**: Jeśli `PATCH /notes/{id}` zwróci błąd, zmiany wprowadzone przez użytkownika w `Textarea` **nie mogą** zostać odrzucone. Stan `isDirty` pozostaje `true`, a użytkownik powinien mieć możliwość ponowienia próby zapisu.
- **Błąd pobierania danych**: W przypadku błędu podczas pobierania listy notatek lub profilu, należy wyświetlić komunikat o błędzie na całym ekranie lub w odpowiednim panelu, z opcją ponowienia próby.

## 11. Kroki implementacji
1.  **Struktura strony**: Utworzenie pliku `src/pages/notes.astro` i osadzenie w nim pustego komponentu React `NotesView.tsx` z `client:load`.
2.  **Hooki danych**: Implementacja hooków `useNotes` i `useProfile` z logiką pobierania danych (`GET /notes`, `GET /profile`). Na tym etapie akcje modyfikujące dane mogą być zaślepione.
3.  **Layout i panele**: Stworzenie podstawowej struktury komponentów (`NotesView`, `NotesListPanel`, `NoteEditorPanel`) i implementacja trójpanelowego layoutu za pomocą CSS Grid lub Flexbox.
4.  **Wyświetlanie danych**: Podłączenie `useNotes` do `NotesListPanel` i `NoteEditorPanel`, aby wyświetlić listę notatek i treść aktywnej notatki. Implementacja logiki `selectNote`.
5.  **Tworzenie i usuwanie notatek**: 
    - Implementacja funkcji `createNewNote` i `deleteNote` w `useNotes` wraz z integracją API (`POST /notes`, `DELETE /notes/{id}`).
    - Dodanie `DeleteConfirmationDialog`.
    - Implementacja przycisku usuwania w `NoteListItem` z odpowiednią ikoną (np. Trash z `lucide-react`).
    - Podłączenie akcji `onDelete` w `NoteListItem` do funkcji `deleteNote` z hooka `useNotes`.
    - Zapewnienie, że kliknięcie przycisku usuwania nie wywołuje jednocześnie selekcji notatki (użycie `stopPropagation`).
6.  **Edycja i zapis**: Implementacja `updateActiveNoteContent` i `saveActiveNote`. Dodanie obsługi skrótu klawiszowego `Ctrl+S` i zarządzanie stanem `isDirty`.
7.  **Funkcjonalność AI**:
    - Stworzenie `AISettingsDialog` i podłączenie go do hooka `useProfile` w celu aktualizacji konfiguracji (`PATCH /profile`).
    - Implementacja `MicrophoneButton` i hooka `useSpeechRecognition`, który będzie zarządzał nagrywaniem audio (`MediaRecorder`) i dostarczał wynik jako `Blob`.
    - Implementacja mockowanej logiki w `useChat`: funkcja `sendMessage` powinna akceptować `string | Blob` i w obu przypadkach wywoływać `updateActiveNoteContent` z `useNotes`, dodając do notatki stały tekst.
    - Implementacja funkcji `undoLastAIEdit` i zarządzanie stanem `canUndo`.
8.  **Obsługa UX**: Dodanie wskaźników ładowania (`Spinner`), powiadomień (`Sonner`) dla operacji i błędów, oraz zarządzanie focusem (np. po utworzeniu nowej notatki).
9.  **Dostępność i skróty**: Dodanie obsługi skrótu `Ctrl+M` dla mikrofonu i zapewnienie nawigacji klawiaturą.
10. **Refaktoryzacja i testowanie**: Przegląd kodu, optymalizacja i manualne testy wszystkich historyjek użytkownika.

# Architektura UI dla ainotes

## 1. Przegląd struktury UI

Architektura interfejsu użytkownika (UI) dla aplikacji `ainotes` została zaprojektowana w oparciu o minimalistyczny, trójpanelowy layout, aby zapewnić użytkownikom szybki i jednoczesny dostęp do kluczowych funkcji: zarządzania notatkami, edycji treści oraz interakcji z asystentem AI. W MVP rezygnujemy z "optimistic UI", co oznacza, że wszystkie zmiany w interfejsie są potwierdzane dopiero po pomyślnej odpowiedzi z API, zapewniając spójność danych.

Główny widok aplikacji składa się z:
- **Lewego panelu bocznego**: Służy do nawigacji i zarządzania notatkami. Zawiera przycisk do tworzenia nowej notatki, listę wszystkich notatek użytkownika, oraz dostęp do ustawień aplikacji.
- **Centralnego panelu (Edytora)**: Jest to główny obszar roboczy, w którym użytkownik edytuje tytuł i treść aktywnej notatki. Znajdują się tu również podstawowe akcje kontekstowe, takie jak kopiowanie, usuwanie i cofanie.
- **Prawego panelu bocznego**: Pełni funkcję interfejsu czatu z asystentem AI, wyświetlając historię konwersacji.

Architektura kładzie nacisk na responsywność, gdzie na urządzeniach mobilnych panele boczne stają się wysuwanymi szufladami, aby zmaksymalizować przestrzeń edycyjną. Dostępność wymaga pełnej nawigacji za pomocą klawiatury. Zarządzanie stanem globalnym, takim jak lista notatek i ID aktywnej notatki, będzie realizowane przy użyciu React Context.

## 2. Lista widoków

### Widok 1: Logowanie
- **Nazwa widoku**: Logowanie
- **Ścieżka widoku**: `/login`
- **Główny cel**: Uwierzytelnienie istniejącego użytkownika w systemie.
- **Kluczowe informacje do wyświetlenia**: Pola na email i hasło.
- **Kluczowe komponenty widoku**:
    - Formularz logowania (`Card`, `Input`, `Button`).
    - Link do strony rejestracji.
- **UX, dostępność i względy bezpieczeństwa**:
    - **UX**: Prosty i czytelny formularz. Komunikaty o błędach (np. "Nieprawidłowe dane") wyświetlane w kontekście formularza.
    - **Dostępność**: Pełna obsługa z klawiatury, etykiety dla pól formularza.
    - **Bezpieczeństwo**: Komunikacja przez HTTPS.

### Widok 2: Rejestracja
- **Nazwa widoku**: Rejestracja
- **Ścieżka widoku**: `/register`
- **Główny cel**: Utworzenie nowego konta użytkownika.
- **Kluczowe informacje do wyświetlenia**: Pola na email i hasło.
- **Kluczowe komponenty widoku**:
    - Formularz rejestracji (`Card`, `Input`, `Button`).
    - Link do strony logowania.
- **UX, dostępność i względy bezpieczeństwa**:
    - **UX**: Analogicznie do widoku logowania, z walidacją hasła;
    - **Dostępność**: Pełna obsługa z klawiatury.
    - **Bezpieczeństwo**: Wymagania dotyczące siły hasła.

### Widok 3: Główny widok aplikacji
- **Nazwa widoku**: Główny widok aplikacji
- **Ścieżka widoku**: `/notes` (chroniona)
- **Główny cel**: Tworzenie, edycja i zarządzanie notatkami oraz interakcja z asystentem AI.
- **Kluczowe informacje do wyświetlenia**:
    - Lista tytułów notatek.
    - Tytuł i treść aktywnej notatki.
    - Historia konwersacji z AI.
- **Kluczowe komponenty widoku**:
    - **Lewy panel**: `Button` ("Nowa notatka"), `ScrollArea` z listą notatek (każdy element listy zawiera tytuł, datę aktualizacji oraz mały przycisk ikony `Button` do usunięcia notatki), `Button` ("Ustawienia").
    - **Panel centralny**: `Input` (dla tytułu), `Textarea` (dla treści), małę przyciski akcji (`Button` dla "Kopiuj", "Usuń", "Cofnij") w górnej części notatki, wyraźny przycisk mikrofonu w dolnej części notatki ekranu. (Notatka pod przyciskami)
    - **Prawy panel**: Interfejs czatu.
    - **Modale**: `Dialog` (Ustawienia AI, po dwukrotnym naciśnięciu na mikrofon), `AlertDialog` (Potwierdzenie usunięcia).
    - **Powiadomienia**: `Sooner` (globalne komunikaty i wiadomości czatu, jeśli panel czatu jest niewidoczny).
- **UX, dostępność i względy bezpieczeństwa**:
    - **UX**: Wskaźniki ładowania (`Spinner`) dla wszystkich operacji API. Automatyczne ustawienie fokusu na tytule nowo utworzonej notatki. Stan przycisku "Cofnij" jest dynamicznie zarządzany (nieaktywny po ręcznej edycji). W przypadku błędu zapisu zmiany wprowadzone przez użytkownika są zachowywane w UI.
    - **Dostępność**: Pełna nawigacja za pomocą klawiatury (przełączanie między panelami, notatkami, polami edycji). Skrót klawiszowy `Ctrl+S` do zapisu i `Ctrl+M` do mikrofonu.
    - **Bezpieczeństwo**: Dostęp do widoku chroniony przez `middleware` weryfikujący token Supabase.

## 3. Mapa podróży użytkownika

**Scenariusz: Utworzenie i pierwsza edycja notatki**

1.  **Logowanie**: Użytkownik trafia na `/login`, wprowadza dane i zostaje przekierowany do głównego widoku (`/`).
2.  **Inicjalizacja**: Aplikacja wykonuje `GET /notes` i `GET /profile`, pobierając listę notatek i konfigurację AI.
3.  **Stan początkowy**: Wyświetlana jest lista notatek. Jeśli lista jest pusta, w centralnym panelu pojawia się zachęta do stworzenia notatki.
4.  **Tworzenie notatki**: Użytkownik klika przycisk "Nowa notatka".
    - Aplikacja wysyła żądanie `POST /notes`.
    - Po otrzymaniu sukcesu, lista notatek jest odświeżana.
    - Nowa notatka staje się aktywna, a fokus jest automatycznie ustawiany na jej polu tytułu w centralnym panelu.
5.  **Edycja**: Użytkownik wpisuje tytuł oraz treść w `Textarea`.
6.  **Zapis**: Użytkownik naciska `Ctrl+S`.
    - Aplikacja wysyła żądanie `PATCH /notes/{note_id}` z nową treścią i tytułem. Wyświetlany jest wskaźnik ładowania.
    - Po otrzymaniu sukcesu, wskaźnik znika.
7.  **Interakcja z AI**: Użytkownik używa mikrofonu, aby wydać polecenie (np. "Przekształć ostatni akapit w listę punktowaną").
    - Po przetworzeniu polecenia przez AI, aplikacja automatycznie wykonuje `PATCH /notes/{note_id}` w celu zapisania zmian.
    - Przycisk "Cofnij" staje się aktywny.
8.  **Cofanie akcji AI**: Użytkownik klika "Cofnij".
    - Aplikacja wysyła `POST /notes/{note_id}/undo`.
    - Po sukcesie, treść notatki w UI jest aktualizowana do poprzedniego stanu. Przycisk "Cofnij" staje się nieaktywny.

## 4. Układ i struktura nawigacji

- **Struktura**: Aplikacja po zalogowaniu działa jako Single-Page Application (SPA). Nie ma tradycyjnej nawigacji między stronami.
- **Routing**: Ograniczony do minimum.
    - `/login`: Publicznie dostępna strona logowania.
    - `/register`: Publicznie dostępna strona rejestracji.
    - `/ntoes`: Główny, chroniony widok aplikacji. Middleware Astro przekierowuje niezalogowanych użytkowników na `/login`.
- **Nawigacja wewnątrz aplikacji**: Odbywa się poprzez interakcje z komponentami UI, a nie poprzez zmianę URL.
    - **Wybór notatki**: Kliknięcie na element z listy w lewym panelu zmienia aktywną notatkę (zarządzanie stanem po stronie klienta).
    - **Ustawienia**: Kliknięcie linku "Ustawienia" otwiera modal `Dialog`, który nakłada się na bieżący widok.

## 5. Kluczowe komponenty

Poniższe komponenty z biblioteki `shadcn/ui` będą fundamentem interfejsu:

- **`Button`**: Używany do wszystkich akcji (nowa notatka, zapis, usuń, cofnij, mikrofon).
- **`Input`**: Używany dla tytułu notatki, pól formularzy oraz w modalu ustawień.
- **`Textarea`**: Główny komponent do edycji treści notatki.
- **`ScrollArea`**: Zapewni przewijanie dla listy notatek i historii czatu, gdy zawartość przekroczy dostępną przestrzeń.
- **`Dialog`**: Używany do wyświetlania modalu ustawień AI, pozwalając na zmianę modelu i temperatury.
- **`AlertDialog`**: Używany do krytycznych potwierdzeń, przede wszystkim przed trwałym usunięciem notatki.
- **`Sooner` (Toasts)**: Globalny system do wyświetlania krótkotrwałych powiadomień (np. "Treść skopiowana", błędy serwera, odpowiedzi AI na mobile).
- **`Slider`**: Używany w modalu ustawień do regulacji temperatury modelu AI.
- **`Spinner` (lub podobny)**: Niestandardowy komponent do wizualizacji stanu ładowania podczas operacji API.

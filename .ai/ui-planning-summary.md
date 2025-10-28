<conversation_summary>
<decisions>
1. Tytuł notatki będzie edytowalny w dedykowanym polu `Input` umieszczonym nad głównym edytorem. Zmiana będzie zapisywana po utracie focusa lub przez "debounce" i wywoła `PATCH /notes/{note_id}`.
2. Tworzenie nowej notatki (`POST /notes`) będzie skutkować utworzeniem notatki z unikalnym, domyślnym tytułem nadanym przez backend (np. "Notatka bez tytułu 1"), która natychmiast stanie się aktywna z focusem na polu tytułu.
3. Na urządzeniach mobilnych, gdy panel czatu jest ukryty, odpowiedzi od asystenta AI będą wyświetlane jako tymczasowe powiadomienia ("Sooner").
4. Aplikacja nie będzie używać "optimistic UI". Zmiany w interfejsie użytkownika będą wprowadzane dopiero po otrzymaniu pomyślnej odpowiedzi od API.
5. Zapisywanie zmian w notatce będzie inicjowane ręcznie przez skrót klawiszowy `Ctrl + S` oraz automatycznie po każdej edycji wykonanej przez asystenta AI.
6. W lewym panelu bocznym, pod listą notatek, znajdzie się element "Ustawienia" będzie otwierać modal z konfiguracją AI.
7. Funkcjonalność mikrofonu będzie działać wyłącznie w trybie "naciśnij i mów" (push-to-talk).
8. Wszystkie operacje API będą asynchroniczne (nieblokujące), a na czas ich trwania będą wyświetlane wskaźniki ładowania (np. spinnery).
9. Przycisk "Cofnij" (Undo) będzie stawał się nieaktywny natychmiast po dokonaniu przez użytkownika jakiejkolwiek ręcznej zmiany w edytorze.
10. Lista notatek będzie odświeżana przy pierwszym załadowaniu aplikacji oraz po akcjach użytkownika modyfikujących listę (utworzenie, usunięcie).
11.Strategia obsługi błędów zapisu: W przypadku niepowodzenia operacji zapisu (`Ctrl+S`), wprowadzone przez użytkownika zmiany w `Input` lub `Textarea` powinny zostać zachowane. Interfejs powinien wyświetlić wyraźne ostrzeżenie inline (np. czerwony komunikat nad edytorem lub przy przycisku zapisu) informujące użytkownika o niezapisaniu zmian, umożliwiając mu ponowną próbę zapisu.
22.Unikalność domyślnych tytułów: Proces nadawania unikalnych tytułów nowym notatkom (np. "Notatka bez tytułu 1", "Notatka bez tytułu 2") będzie przypisany do backendu. 
</decisions>
<matched_recommendations>
1. **Struktura Interfejsu:** Główny widok aplikacji będzie składał się z trzech kolumn: lewy panel boczny z listą notatek i przyciskiem ustawień, centralny panel z edytorem notatki i jej tytułem, oraz prawy panel boczny z interfejsem czatu.
2. **Zarządzanie Stanem:** Stan globalny aplikacji będzie zarządzany przez React Context. Będzie on przechowywał listę notatek (`note_id`, `title`) oraz identyfikator aktualnie aktywnej notatki.
3. **Responsywność:** Na urządzeniach mobilnych, boczne panele (lista notatek i czat) będą domyślnie ukryte i dostępne jako wysuwane szuflady, aby zmaksymalizować przestrzeń dla edytora.
4. **Obsługa Błędów:** Błędy będą komunikowane za pomocą globalnego systemu powiadomień ("Sooner"). Błędy autoryzacji (`401`) spowodują przekierowanie na stronę logowania, a inne błędy serwera (`404`, `500`) wyświetlą stosowne komunikaty.
5. **Przepływ Uwierzytelniania:** Zostanie stworzona dedykowana strona `/login`. Dostęp do reszty aplikacji będzie chroniony przez `middleware` w Astro, który będzie weryfikował token Supabase.
6. **Biblioteka Komponentów:** Interfejs zostanie zbudowany w oparciu o predefiniowane komponenty z `shadcn/ui`, w tym `Dialog`, `Button`, `ScrollArea`, `Input`, `Slider`, oraz `Sooner` dla powiadomień.
7. **Niezależny Tytuł Notatki:** Tytuł notatki jest w pełni niezależnym atrybutem, oddzielonym od jej treści, i będzie edytowany w osobnym polu `Input`.
8. **Dostępność:** Dla wersji MVP priorytetem jest zapewnienie pełnej nawigacji po aplikacji za pomocą klawiatury.
</matched_recommendations>
<ui_architecture_planning_summary>
### Główne Wymagania Architektury UI

Architektura interfejsu użytkownika dla MVP aplikacji `ainotes` opiera się na trójpanelowym layoucie, który zapewnia jednoczesny dostęp do listy notatek, aktywnego edytora oraz czatu z asystentem AI. Interfejs ma być minimalistyczny i funkcjonalny, ze szczególnym naciskiem na szybkość interakcji. Kluczowe operacje, takie jak zapisywanie, są inicjowane manualnie (`Ctrl+S`) lub automatycznie po akcji AI, co daje użytkownikowi pełną kontrolę nad stanem notatki.

### Kluczowe Widoki, Ekrany i Przepływy Użytkownika

1.  **Widok Logowania (`/login`)**: Prosty formularz logowania, na który przekierowywani są niezalogowani użytkownicy.
2.  **Widok Rejestracji (`/register`)**: Prosty formularz rejestracji, na który przekierowywani są nowi użytkownicy.
3.  **Główny Widok Aplikacji (`/notes`)**:
    *   **Lewy Panel Boczny**: Zawiera przycisk do tworzenia nowej notatki, dynamicznie ładowaną, przewijaną listę notatek użytkownika, oraz element "Ustawienia".
    *   **Panel Centralny (Edytor)**: Wyświetla edytowalne pole `Input` dla tytułu aktywnej notatki oraz główny obszar `Textarea` do edycji jej treści w formacie Markdown.
    *   **Prawy Panel Boczny**: Mieści interfejs czatu z historią konwersacji z asystentem AI.
    *   **Elementy Akcji**: Przyciski "Kopiuj treść", "Usuń notatkę", "Cofnij" oraz przycisk mikrofonu działający w trybie "naciśnij i mów".

**Przepływy Użytkownika:**
*   **Logowanie**: Użytkownik wchodzi na stronę, `middleware` przekierowuje go do `/login`, po zalogowaniu wraca do głównego widoku. Użytkownik który nie ma jeszcze konta może się zarejestrować na stronie `/register`.
*   **Tworzenie Notatki**: Kliknięcie "Nowa notatka" wysyła żądanie `POST /notes`, nowa pozycja pojawia się na liście, staje się aktywna, a fokus jest ustawiany na jej tytule.
*   **Edycja Notatki**: Wybór notatki z listy pobiera jej dane (`GET /notes/{note_id}`). Użytkownik edytuje treść lub tytuł, a następnie zapisuje zmiany skrótem `Ctrl+S`, co wywołuje `PATCH /notes/{note_id}`.

### Strategia Integracji z API i Zarządzania Stanem

*   **Zarządzanie Stanem**: Aplikacja wykorzysta React Context do globalnego zarządzania stanem, w tym listą notatek i ID aktywnej notatki.
*   **Integracja z API**:
    *   Stan jest inicjowany przez `GET /notes`.
    *   Wszelkie operacje CRUD (Create, Read, Update, Delete) są mapowane na odpowiednie endpointy API (`POST`, `GET`, `PATCH`, `DELETE`).
    *   Interfejs nie będzie blokowany podczas komunikacji z API, zamiast tego będą używane wskaźniki ładowania.
    *   Aktualizacje UI następują dopiero po otrzymaniu pomyślnej odpowiedzi z serwera, rezygnując z podejścia "optimistic UI" w MVP.

### Kwestie Dotyczące Responsywności, Dostępności i Bezpieczeństwa

*   **Responsywność**: Na urządzeniach mobilnych, panele boczne będą działać jako wysuwane szuflady, a odpowiedzi AI będą sygnalizowane przez powiadomienia "Sooner", aby zapewnić czytelność i dostęp do kluczowych funkcji na mniejszych ekranach.
*   **Dostępność**: Priorytetem dla MVP jest zapewnienie pełnej obsługi aplikacji za pomocą klawiatury.
*   **Bezpieczeństwo**: Routing i dostęp do danych będą chronione przez `middleware` Astro, który weryfikuje obecność i ważność tokenu uwierzytelniającego Supabase przed udzieleniem dostępu do chronionych zasobów.

</ui_architecture_planning_summary>
<unresolved_issues>
</unresolved_issues>
</conversation_summary>
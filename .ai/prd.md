# Dokument wymagań produktu (PRD) - ainotes

## 1. Przegląd produktu

ainotes to innowacyjna aplikacja webowa zaprojektowana dla użytkowników technicznych, którzy preferują tworzenie i edytowanie notatek poprzez interakcję głosową z zaawansowanym asystentem AI. Aplikacja umożliwia płynne przekształcanie mówionych poleceń w edytowany tekst, wykorzystując OpenRouter do elastycznego wyboru modeli językowych. Głównym założeniem jest minimalizacja potrzeby manualnego pisania, pozwalając użytkownikom skupić się na treści i ideach, podczas gdy AI zajmuje się operacjami na tekście. Wersja MVP skupia się na kluczowych funkcjonalnościach edycyjnych, zarządzaniu notatkami i prostej konfiguracji, z naciskiem na szybkość i efektywność interakcji.

## 2. Problem użytkownika

Wielu użytkowników, szczególnie tych o profilu technicznym, poszukuje narzędzi, które optymalizują proces tworzenia dokumentacji, notatek czy planów. Standardowe edytory tekstu wymagają ciągłego przełączania się między myśleniem a manualnym pisaniem. Istnieje potrzeba narzędzia, które integruje proces myślowy z tworzeniem treści w bardziej naturalny, konwersacyjny sposób. Użytkownicy chcą "rozmawiać" o swoich notatkach z asystentem, który nie tylko zapisuje dyktowany tekst, ale także inteligentnie go modyfikuje na polecenie. Dodatkowo, uzależnienie od jednego dostawcy modelu AI jest postrzegane jako ograniczenie, stąd potrzeba elastyczności w wyborze technologii.

## 3. Wymagania funkcjonalne

- FW-001: Platforma - Aplikacja musi być dostępna jako aplikacja webowa.
- FW-002: Uwierzytelnianie - System musi zapewniać mechanizm logowania dla użytkowników.
- FW-003: Interfejs główny - Interfejs musi składać się z dwóch głównych paneli: okna chatu i aktywnego edytora notatek, oraz zapewniać dostęp do listy notatek.
- FW-004: Interakcja głosowa - Użytkownik musi mieć możliwość aktywacji mikrofonu za pomocą przycisku na ekranie lub skrótu klawiszowego.
- FW-005: Przetwarzanie poleceń - Domyślnie każda wypowiedź użytkownika jest traktowana jako polecenie dla asystenta AI, który ma pełny kontekst aktywnej notatki.
- FW-006: Tryb dyktowania - Użytkownik musi mieć możliwość podyktowania treści do notatki za pomocą jawnej komendy (np. "Wpisz to do notatki: ...").
- FW-007: Edycja manualna - Użytkownik musi mieć możliwość manualnej edycji treści notatki w dowolnym momencie, jak w standardowym edytorze tekstu.
- FW-008: Zarządzanie notatkami - Aplikacja musi umożliwiać tworzenie nowych notatek i trwałe usuwanie istniejących.
- FW-009: Lista notatek - Notatki muszą być wyświetlane na pionowej liście, posortowanej alfabetycznie według ich tytułów.
- FW-010: Tytuł notatki - Tytuł notatki jest niezależny od jej treści i edytowalny przez użytkownika w dedykowanym polu.
- FW-011: Kopiowanie notatki - Użytkownik musi mieć możliwość skopiowania całej treści aktywnej notatki do schowka jednym kliknięciem.
- FW-012: Renderowanie Markdown - W wersji MVP treść notatek w formacie Markdown będzie wyświetlana jako surowy tekst.
- FW-013: Cofanie akcji AI - Musi istnieć funkcja "Cofnij", aktywowana głosowo i/lub przyciskiem. która pozwala wycofać ostatnią operację edycyjną wykonaną przez asystenta AI.
- FW-014: Konfiguracja głosowa - Użytkownik musi mieć możliwość zmiany modelu AI i temperatury za pomocą poleceń głosowych.
- FW-015: Konfiguracja manualna - Po przytrzymaniu przycisku mikrofonu musi pojawić się modal, w którym użytkownik może manualnie wpisać nazwę modelu i ustawić temperaturę.
- FW-016: Walidacja konfiguracji - System musi walidować poprawność nazwy modelu oraz zakres liczbowy temperatury.
- FW-017: Odpowiedzi asystenta - Asystent domyślnie odpowiada w formie tekstowej w dedykowanym polu czatu. Opcjonalnie odpowiedź głosowa może być włączona w ustawieniach.
- FW-018: Zarządzanie kontekstem - Asystent musi utrzymywać kontekst rozmowy w ramach jednej sesji. Użytkownik może poprosić o podsumowanie konwersacji, które zastąpi dotychczasowy kontekst.

## 4. Granice produktu

Następujące funkcje i elementy są świadomie wyłączone z zakresu wersji MVP, aby zapewnić szybkie dostarczenie kluczowej wartości produktu:

- Zaawansowana customizacja interfejsu użytkownika.
- Renderowanie treści notatek (np. z Markdown do HTML).
- Funkcje społecznościowe, takie jak udostępnianie notatek czy współpraca.
- Archiwizowanie notatek (dostępne jest tylko trwałe usuwanie).
- Wdrożenie i samouczki (onboarding) dla nowych użytkowników.
- Historia wersji notatek, poza możliwością cofnięcia ostatniej akcji AI.

## 5. Historyjki użytkowników

### Uwierzytelnianie i konfiguracja

- ID: US-001a
- Tytuł: Logowanie użytkownika
- Opis: Jako użytkownik, chcę móc zalogować się do aplikacji, aby uzyskać dostęp do moich notatek.
- Kryteria akceptacji:
  - 1. Widzę stronę logowania, gdy nie jestem zalogowany.
  - 2. Mogę wprowadzić swoje dane uwierzytelniające.
  - 3. Po pomyślnym zalogowaniu jestem przekierowany do głównego widoku aplikacji.
  - 4. W przypadku nieudanej próby logowania widzę stosowny komunikat błędu.

- ID: US-001b
- Tytuł: Przejście do rejestracji
- Opis: Jako niezarejestrowany użytkownik, chcę móc przejść z ekranu logowania do ekranu rejestracji, aby założyć nowe konto.
- Kryteria akceptacji:
  - 1. Na stronie logowania znajduje się link do strony rejestracji.
  - 2. Po kliknięciu w link jestem przeniesiony na stronę rejestracji.

- ID: US-001c
- Tytuł: Wylogowanie użytkownika
- Opis: Jako zalogowany użytkownik, chcę móc się wylogować, aby zakończyć sesję.
- Kryteria akceptacji:
  - 1. W interfejsie aplikacji widoczny jest przycisk/link do wylogowania.
  - 2. Po kliknięciu w przycisk/link zostaję wylogowany i przekierowany na stronę logowania.

- ID: US-001d
- Tytuł: Resetowanie hasła
- Opis: Jako użytkownik, który zapomniał hasła, chcę móc je zresetować, aby odzyskać dostęp do konta.
- Kryteria akceptacji:
  - 1. Na stronie logowania jest link "Zapomniałem hasła".
  - 2. Po kliknięciu w link jestem proszony o podanie adresu e-mail.
  - 3. Otrzymuję e-mail z linkiem do zresetowania hasła.
  - 4. Po kliknięciu w link w e-mailu mogę ustawić nowe hasło.
  - 5. Po pomyślnej zmianie hasła mogę zalogować się nowym hasłem.

### Zarządzanie notatkami

- ID: US-002
- Tytuł: Tworzenie nowej notatki
- Opis: Jako użytkownik, chcę móc stworzyć nową, pustą notatkę, aby rozpocząć zapisywanie myśli.
- Kryteria akceptacji:
  - 1. W interfejsie znajduje się przycisk "Nowa notatka".
  - 2. Po kliknięciu przycisku, na liście notatek pojawia się nowa pozycja (np. "Bez tytułu").
  - 3. Nowa notatka staje się aktywna w edytorze i jest gotowa do edycji.

- ID: US-003
- Tytuł: Wyświetlanie listy notatek
- Opis: Jako użytkownik, chcę widzieć listę wszystkich moich notatek, abym mógł łatwo przełączać się między nimi.
- Kryteria akceptacji:
  - 1. Wszystkie moje notatki są wyświetlane w panelu bocznym.
  - 2. Lista jest posortowana alfabetycznie według tytułów notatek.
  - 3. Mogę wybrać notatkę z listy, aby wyświetlić jej zawartość w głównym edytorze.

- ID: US-004
- Tytuł: Usuwanie notatki
- Opis: Jako użytkownik, chcę móc trwale usunąć notatkę, której już nie potrzebuję.
- Kryteria akceptacji:
  - 1. Przy każdej notatce na liście lub w widoku edytora znajduje się opcja "Usuń".
  - 2. Przed usunięciem system prosi o potwierdzenie operacji.
  - 3. Po potwierdzeniu notatka jest trwale usuwana z systemu i znika z listy.

- ID: US-005
- Tytuł: Kopiowanie treści notatki
- Opis: Jako użytkownik, chcę móc łatwo skopiować całą zawartość aktywnej notatki do schowka.
- Kryteria akceptacji:
  - 1. W widoku aktywnej notatki znajduje się ikona/przycisk "Kopiuj".
  - 2. Po kliknięciu przycisku, cała treść notatki w formacie Markdown zostaje skopiowana do schowka.
  - 3. Otrzymuję wizualne potwierdzenie, że treść została skopiowana.

### Interakcja z asystentem AI

- ID: US-006
- Tytuł: Dyktowanie nowej treści
- Opis: Jako użytkownik, chcę podyktować nową notatkę, aby szybko zapisać swoje myśli bez użycia klawiatury.
- Kryteria akceptacji:
  - 1. Po aktywacji mikrofonu i wypowiedzeniu frazy kluczowej (np. "Wpisz to: # Plan marketingowy..."), asystent dodaje podyktowany tekst do aktywnej notatki.
  - 2. Asystent poprawnie rozpoznaje i zapisuje moją mowę.
  - 3. Mogę dyktować zarówno pojedyncze zdania, jak i całe akapity.

- ID: US-007
- Tytuł: Głosowa edycja istniejącej treści
- Opis: Jako użytkownik, chcę głosowo zlecić edycję istniejącego tekstu, aby poprawić jego jakość lub zmienić formatowanie.
- Kryteria akceptacji:
  - 1. Po aktywacji mikrofonu mogę wydać polecenie edycyjne, np. "Przekształć ostatnie trzy akapity w listę punktowaną".
  - 2. Asystent poprawnie interpretuje polecenie i wykonuje zmianę w tekście notatki.
  - 3. Zmiana jest widoczna natychmiast w edytorze.
  - 4. Asystent ma kontekst całej notatki, aby precyzyjnie wykonywać polecenia.

- ID: US-008
- Tytuł: Cofanie ostatniej akcji AI
- Opis: Jako użytkownik, chcę cofnąć ostatnią zmianę wykonaną przez AI, jeśli nie jestem z niej zadowolony.
- Kryteria akceptacji:
  - 1. W interfejsie znajduje się przycisk "Cofnij".
  - 2. Po kliknięciu przycisku, ostatnia operacja edycyjna wykonana przez asystenta zostaje cofnięta.
  - 3. Stan notatki wraca do tego sprzed operacji AI.
  - 4. Przycisk jest nieaktywny, jeśli AI nie wykonało jeszcze żadnej operacji.

- ID: US-009
- Tytuł: Głosowa zmiana modelu AI
- Opis: Jako użytkownik, chcę szybko zmienić model językowy, aby eksperymentować z różnymi stylami odpowiedzi.
- Kryteria akceptacji:
  - 1. Mogę powiedzieć "Przełącz model na Claude 3 Opus".
  - 2. System weryfikuje, czy model o podanej nazwie jest dostępny.
  - 3. Jeśli tak, otrzymuję potwierdzenie zmiany i od tego momentu używany jest nowy model.
  - 4. Jeśli nazwa jest nieprawidłowa, asystent informuje mnie o tym i prosi o podanie poprawnej nazwy.

- ID: US-010
- Tytuł: Manualna zmiana konfiguracji AI
- Opis: Jako użytkownik, chcę widzieć i manualnie zmieniać bieżącą konfigurację asystenta.
- Kryteria akceptacji:
  - 1. Po dwukrotnym kliknięciu w przycisk mikrofonu pojawia się okno modalne.
  - 2. W oknie widzę aktualnie używany model i ustawioną temperaturę.
  - 3. Mogę wpisać nową nazwę modelu w polu tekstowym.
  - 4. Mogę ustawić nową wartość temperatury za pomocą suwaka lub pola liczbowego (w zakresie 0.0 - 2.0).
  - 5. Po zapisaniu zmian, nowa konfiguracja jest natychmiast stosowana.

- ID: US-011
- Tytuł: Otrzymywanie odpowiedzi tekstowej od asystenta
- Opis: Jako użytkownik, chcę otrzymywać tekstowe odpowiedzi od asystenta, aby móc śledzić naszą konwersację.
- Kryteria akceptacji:
  - 1. W interfejsie znajduje się widoczny obszar czatu.
  - 2. Kiedy zadaję pytanie lub wydaję polecenie, odpowiedź asystenta (np. potwierdzenie, pytanie o doprecyzowanie) pojawia się w tym obszarze.
  - 3. Historia konwersacji w ramach sesji jest widoczna.

## 6. Metryki sukcesu

Kluczowym wskaźnikiem sukcesu dla wersji MVP aplikacji ainotes jest zaangażowanie użytkowników, mierzone poprzez częstotliwość korzystania z podstawowej funkcji produktu.

- Główny cel: 75% aktywnych użytkowników korzysta z aplikacji więcej niż raz w tygodniu.
- Kluczowa metryka do śledzenia: Liczba edycji notatek wykonanych przez asystenta AI na aktywnego użytkownika.
- Sposób pomiaru: Zbieranie anonimowych danych analitycznych (logów systemowych) dotyczących zdarzeń edycji przez AI. Analiza tych danych pozwoli na określenie, czy użytkownicy regularnie wracają do aplikacji i wykorzystują jej unikalną wartość. Celem jest osiągnięcie sytuacji, w której przeciętny aktywny użytkownik wykonuje co najmniej jedną edycję AI w więcej niż jednym dniu w tygodniu.

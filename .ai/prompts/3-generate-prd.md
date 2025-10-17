Jesteś doświadczonym menedżerem produktu, którego zadaniem jest stworzenie kompleksowego dokumentu wymagań produktu (PRD) w oparciu o poniższe opisy:

<project_description>

# Aplikacja - ainotes (MVP)


## Głóœny problem

Niektórzy użytkownicy wolą móc pracować nad notatkami rozmawiając o nich z modelem językowym jak z osobistym asystentem zamiast samemu je pisać. Dobry, głosowy asystent AI mógłby usprawnić przygotowywanie planów i notatek. Jednocześnie narzędzie nie powinno być uzależnione od jednego dostawcy modelu jezykowego.


## Najmniejszy zestaw funkcjonalności

- użytkownik może mówić do modelu po naciśnięciu przycisku na ekranie i/lub skrótu klawiszowego
- model może odpowiadać użytkownikowi głosowo lub tekstowo w polu czatu (zależnie od konfuguracji), 
- model może używać narzędzi do edytowania tekstu w polu notatki
- użytkownik może edytować notatkę również ręcznie
- użytkownik może mieć wiele notatek
- użytkownik może łatwo skopiować treść notatki lub ją usunąć
- użytkownik ma możliwość podstawowej, głosowej, konfiguracji asystenta. Podstawowa konfiguracja obejmuje zmianę używanego modelu językowego i zmianę temperatury odpowiedzi
- aktualna konfiguracja może zostać wyświetlona po przytrzymaniu przycisku
- logowanie użytkowników
- Bring Your Own Key (Open Router)


## Co nie wchodzi w zakres MVP

- Zaawansowana customizacja UI
- zaawansowane renderowanie treści
- funkcje społecznościowe
- archiwizowanie notatek


## Kryteria sukcesu

- 75% użytkowników korzysta z aplikacji więcej niż raz w tygodniu

</project_description>


<project_details>
<conversation_summary>
<decisions>
1.  **Grupa docelowa:** Aplikacja w wersji MVP będzie skierowana wyłącznie do użytkowników technicznych, którzy posiadają własne klucze API (model BYOK - Bring Your Own Key).
2.  **Edycja notatek:** Użytkownik ma pełną, manualną kontrolę nad tekstem jak w standardowym edytorze. Wszystkie zaawansowane operacje edycyjne (dodawanie, usuwanie, modyfikacja wierszy) są wykonywane przez asystenta AI sterowanego głosowo, z pełnym kontekstem notatki.
3.  **Interakcja z AI:** Domyślnie każda wypowiedź użytkownika jest traktowana jako polecenie dla asystenta. Aby podyktować treść, użytkownik musi użyć jawnej frazy, np. "Wpisz to do notatki: ...".
4.  **Konfiguracja:** Zmiana modelu/temperatura odbywa się głosowo (np. "Przełącz się na GPT 5"), a system waliduje poprawność nazwy/właściwy zakres temperatury. Ponadto, użytkownik może wpisać ręcznie nazwę dowolnego modelu oraz ustawić temperaturę w modalu wyświetlanym po przytrzymaniu przycisku komunikacji głosowej.
5.  **Zarządzanie notatkami:** System będzie wyświetlał pionową, alfabetyczną listę notatek. Tytułem notatki jest pierwszy nagłówek H1 w treści. Dostępne będą funkcje tworzenia i usuwania notatek (z potwierdzeniem).
6.  **Wyświetlanie notatek:** W wersji MVP notatki w formacie Markdown będą wyświetlane jako surowy tekst, bez renderowania.
7.  **Platforma:** Produkt będzie aplikacją webową.
8.  **Pamięć i kontekst:** Asystent utrzymuje kontekst rozmowy w ramach jednej sesji. Użytkownik może poprosić o podsumowanie konwersacji, które następnie zastąpi dotychczasowy kontekst.
9.  **Bezpieczeństwo i dane:** Klucze API użytkowników będą przechowywane wyłącznie po stronie klienta. Treść notatek będzie przechowywana w bazie danych.
10. **Metryki sukcesu:** Kluczowym wskaźnikiem będzie zliczanie edycji notatek wykonanych przez AI. Celem jest osiągnięcie interakcji częściej niż raz w tygodniu na aktywnego użytkownika.
11. **Funkcje poza MVP:** Wdrożenie (onboarding), historia wersji notatek (poza "Cofnij" dla ostatniej akcji AI) oraz zaawansowany renderer Markdown są poza zakresem MVP.
</decisions>

<matched_recommendations>
1.  **Bezpieczeństwo kluczy API:** Klucze API użytkowników powinny być przechowywane wyłącznie po stronie klienta (np. w `localStorage`), co zostało zaakceptowane.
2.  **Klarowny interfejs:** Kluczowe akcje, takie jak "cofnij", "kopiuj" i "usuń", powinny być reprezentowane przez ikony w prawym górnym rogu aktywnej notatki, a usuwanie powinno wymagać potwierdzenia.
3.  **Obsługa błędów AI:** Zaimplementowana zostanie funkcja "Cofnij" (Undo) dla ostatniej operacji wykonanej przez AI, aby użytkownik mógł łatwo wycofać niechcianą zmianę.
4.  **Zarządzanie kontekstem:** Asystent będzie utrzymywał pamięć konwersacji na poziomie sesji, co pozwoli na prowadzenie bardziej naturalnego i wieloetapowego dialogu.
5.  **Domyślny tryb odpowiedzi:** Odpowiedzi asystenta będą domyślnie tekstowe, co jest bezpieczniejszym i bardziej uniwersalnym rozwiązaniem.
</matched_recommendations>

<prd_planning_summary>
Na podstawie przeprowadzonej rozmowy, zebrano kluczowe wymagania dla dokumentu PRD aplikacji **ainotes (MVP)**.

**a. Główne wymagania funkcjonalne produktu:**
*   **Platforma:** Aplikacja webowa.
*   **Uwierzytelnianie:** Użytkownicy logują się do systemu (metoda do ustalenia). Wymagane jest posiadanie własnego klucza API (z OpenRouter).
*   **Rdzeń funkcjonalności:** Interfejs składający się z listy notatek i aktywnego obszaru edycji. Użytkownik może wchodzić w interakcję z asystentem AI za pomocą głosu.
*   **Interakcja głosowa:** Domyślnie głos jest interpretowany jako polecenie dla asystenta. Asystent ma pełne uprawnienia do edycji treści notatki. Jawna komenda "Wpisz..." przełącza w tryb dyktowania.
*   **Zarządzanie notatkami:** Tworzenie, usuwanie (z potwierdzeniem) i wyświetlanie notatek w formie listy alfabetycznej. Tytuł notatki jest pobierany z pierwszego nagłówka H1.
*   **Konfiguracja AI:** Użytkownik może zmienić model AI (system waliduje nazwę) oraz temperaturę głosowo lub manualnie w dedykowanym modalu.
*   **Bezpieczeństwo:** Klucze API są przechowywane po stronie klienta.

**b. Kluczowe historie użytkownika i ścieżki korzystania:**
*   **Jako użytkownik, chcę podyktować nową notatkę, aby szybko zapisać swoje myśli bez użycia klawiatury.**
    *   Ścieżka: Użytkownik Aktywuje mikrofon i mówi np. "Wpisz to do notatki: # Plan marketingowy...", a tekst pojawia się w edytorze.
*   **Jako użytkownik, chcę głosowo zlecić edycję istniejącego tekstu, aby poprawić jego jakość.**
    *   Ścieżka: Użytkownik otwiera notatkę, aktywuje mikrofon i mówi "Przekształć ostatnie trzy akapity w listę punktowaną", a asystent wykonuje zmianę w tekście.
*   **Jako użytkownik, chcę szybko zmienić model językowy, aby eksperymentować z różnymi stylami odpowiedzi.**
    *   Ścieżka: Użytkownik mówi "Przełącz model na Claude 3 Opus", system weryfikuje dostępność modelu i potwierdza zmianę pop up'em.
*   **Jako użytkownik, chcę łatwo skopiować całą treść notatki, aby móc ją wykorzystać w innym narzędziu.**
    *   Ścieżka: Użytkownik klika ikonę "Kopiuj" w widoku aktywnej notatki, a cała jej treść (w formacie Markdown) trafia do schowka.

**c. Ważne kryteria sukcesu i sposoby ich mierzenia:**
*   **Główny wskaźnik:** Zaangażowanie użytkowników.
*   **Metryka:** Liczba edycji notatek wykonanych przez AI na jednego użytkownika.
*   **Cel:** Osiągnięcie sytuacji, w której aktywni użytkownicy korzystają z funkcji edycji AI częściej niż jednego dnia w tygodniu. Pomiar będzie realizowany za pomocą logów systemowych.

**d. Nierozwiązane kwestie lub obszary wymagające dalszego wyjaśnienia:**
*   Szczegółowy mechanizm logowania użytkowników został odłożony na później. Należy podjąć decyzję, czy będzie to logowanie przez e-mail/hasło, czy za pośrednictwem dostawców zewnętrznych (Google, GitHub etc.).
</prd_planning_summary>

<unresolved_issues>
1.  **Metoda logowania:** Ostateczna metoda uwierzytelniania użytkowników (e-mail/hasło vs. OAuth z Google/GitHub) nie została jeszcze wybrana i wymaga decyzji.
</unresolved_issues>
</conversation_summary>
</project_details>

Wykonaj następujące kroki, aby stworzyć kompleksowy i dobrze zorganizowany dokument:

1. Podziel PRD na następujące sekcje:
   a. Przegląd projektu
   b. Problem użytkownika
   c. Wymagania funkcjonalne
   d. Granice projektu
   e. Historie użytkownika
   f. Metryki sukcesu

2. W każdej sekcji należy podać szczegółowe i istotne informacje w oparciu o opis projektu i odpowiedzi na pytania wyjaśniające. Upewnij się, że:
   - Używasz jasnego i zwięzłego języka
   - W razie potrzeby podajesz konkretne szczegóły i dane
   - Zachowujesz spójność w całym dokumencie
   - Odnosisz się do wszystkich punktów wymienionych w każdej sekcji

3. Podczas tworzenia historyjek użytkownika i kryteriów akceptacji
   - Wymień WSZYSTKIE niezbędne historyjki użytkownika, w tym scenariusze podstawowe, alternatywne i skrajne.
   - Przypisz unikalny identyfikator wymagań (np. US-001) do każdej historyjki użytkownika w celu bezpośredniej identyfikowalności.
   - Uwzględnij co najmniej jedną historię użytkownika specjalnie dla bezpiecznego dostępu lub uwierzytelniania, jeśli aplikacja wymaga identyfikacji użytkownika lub ograniczeń dostępu.
   - Upewnij się, że żadna potencjalna interakcja użytkownika nie została pominięta.
   - Upewnij się, że każda historia użytkownika jest testowalna.

Użyj następującej struktury dla każdej historii użytkownika:
- ID
- Tytuł
- Opis
- Kryteria akceptacji

4. Po ukończeniu PRD przejrzyj go pod kątem tej listy kontrolnej:
   - Czy każdą historię użytkownika można przetestować?
   - Czy kryteria akceptacji są jasne i konkretne?
   - Czy mamy wystarczająco dużo historyjek użytkownika, aby zbudować w pełni funkcjonalną aplikację?
   - Czy uwzględniliśmy wymagania dotyczące uwierzytelniania i autoryzacji (jeśli dotyczy)?

5. Formatowanie PRD:
   - Zachowaj spójne formatowanie i numerację.
   - Nie używaj pogrubionego formatowania w markdown ( ** ).
   - Wymień WSZYSTKIE historyjki użytkownika.
   - Sformatuj PRD w poprawnym markdown.

Przygotuj PRD z następującą strukturą:

```markdown
# Dokument wymagań produktu (PRD) - {{app-name}}
## 1. Przegląd produktu
## 2. Problem użytkownika
## 3. Wymagania funkcjonalne
## 4. Granice produktu
## 5. Historyjki użytkowników
## 6. Metryki sukcesu
```

Pamiętaj, aby wypełnić każdą sekcję szczegółowymi, istotnymi informacjami w oparciu o opis projektu i nasze pytania wyjaśniające. Upewnij się, że PRD jest wyczerpujący, jasny i zawiera wszystkie istotne informacje potrzebne do dalszej pracy nad produktem.

Ostateczny wynik powinien składać się wyłącznie z PRD zgodnego ze wskazanym formatem w markdown, który zapiszesz w pliku .ai/prd.md
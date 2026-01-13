# Naprawa Row Level Security (RLS), Autentykacji i React State

## Problem

Po włączeniu Row Level Security (RLS) w tabelach `notes` i `profiles`, agent nie mógł aktualizować zawartości notatek. Napotkano trzy główne problemy:
1. RLS blokował wszystkie operacje na bazie danych
2. Logowanie przestało działać po naprawie RLS
3. Agent nie mógł zapisywać zmian do bazy mimo sukcesu narzędzi (problem z asynchronicznym state w React)

## Analiza Przyczyn

### Problem 1: RLS blokuje wszystkie operacje

**Objaw:** Agent nie może zapisywać zmian w notatkach mimo że użytkownik jest zalogowany.

**Przyczyna:** 
- Aplikacja używała **singleton Supabase client** utworzonego w `src/db/supabase.client.ts`
- Ten klient był współdzielony między wszystkimi requestami
- `setSession()` wywoływane w middleware ustawiało sesję tylko w obiekcie JavaScript
- **JWT token nie był przekazywany do PostgreSQL** w nagłówku `Authorization` zapytań HTTP do PostgREST
- RLS sprawdza `auth.uid()` który odczytuje ID użytkownika z JWT w nagłówku HTTP
- Bez JWT, `auth.uid()` zwracał `NULL`
- Polityki RLS: `auth.uid() = user_id` zwracały `NULL = user_id` → `FALSE`
- Wszystkie zapytania do bazy były blokowane przez RLS

**Flow problemu:**
```
User Request → Middleware → setSession() na SINGLETON → API Route
                                    ↓
                           Supabase Query (BEZ JWT w Authorization header)
                                    ↓
                           PostgREST → PostgreSQL
                                    ↓
                           auth.uid() = NULL
                                    ↓
                           RLS: NULL = user_id → FALSE
                                    ↓
                           ❌ Zapytanie zablokowane
```

### Problem 2: Logowanie nie działa (sesja nie persystuje)

**Objaw:** Po udanym logowaniu (200 OK) strona się odświeża ale użytkownik nie zostaje zalogowany.

**Przyczyna:**
- Biblioteka `@supabase/ssr` wyświetlała ostrzeżenia:
  ```
  @supabase/ssr: createServerClient was configured without set and remove cookie methods
  ```
- Implementacja używała przestarzałych metod `get/set/remove`
- Brakowało metody `setAll()` wymaganej przez `@supabase/ssr`
- Bez `setAll()`, klient SSR nie mógł automatycznie zapisywać ciasteczek sesji
- Endpoint `/api/auth/login` próbował ręcznie ustawiać ciasteczka, ale to było niewystarczające
- Astro `cookies.getAll()` nie istnieje - powodowało błąd `cookies.getAll is not a function`

### Problem 3: Agent nie zapisuje zmian do bazy danych (React State Asynchronicity)

**Objaw:** Po naprawie RLS i autentykacji, agent wielokrotnie wywołuje narzędzia `add_text_to_note` i `replace_note_content`, otrzymuje odpowiedź `success: true`, ale treść w bazie danych pozostaje pusta. Model AI skarży się: "nie widać treści, którą miałam stworzyć".

**Przyczyna:**
- React `setState` jest **asynchroniczny** - zmiany state nie są natychmiastowe
- Narzędzia agenta wykonują następujący flow:
  ```typescript
  updateNoteTitle(newTitle);      // Dodaje update do kolejki React
  updateNoteContent(newContent);  // Dodaje update do kolejki React
  await saveActiveNote();         // Czyta STARY state (przed aktualizacją)!
  ```
- `saveActiveNote()` sprawdza `activeNote.isDirty` który jest jeszcze `false`
- Funkcja zwraca się wcześnie z komunikatem "Note is not dirty, skipping save"
- **Dopiero po zakończeniu funkcji** React aktualizuje state i `isDirty` staje się `true`

**Logi potwierdzające problem:**
```
useNotes.ts:197 updateActiveNoteContent called, content length: 1791 isAIEdit: true
useNotes.ts:218 saveActiveNote called
useNotes.ts:221 activeNote?.isDirty: false  ← ❌ Jeszcze nie zaktualizowany!
useNotes.ts:230 Note is not dirty, skipping save ← ❌ Zapis pominięty
...
useNotes.ts:203 updateActiveNoteContent: setting isDirty=true ← ⚠️ To dzieje się PO saveActiveNote!
```

**Flow problemu:**
```
Tool wywołanie → updateNoteContent() → setActiveNote() (asynchroniczny)
                                              ↓
                                    [Update dodany do kolejki React]
                                              ↓
                      saveActiveNote() → czyta activeNote (STARY state)
                                              ↓
                                    activeNote.isDirty = false (stara wartość)
                                              ↓
                                    return (zapis pominięty) ❌
                                              ↓
                      [React przetwarza kolejkę i aktualizuje state]
                                              ↓
                                    activeNote.isDirty = true (za późno!)
```

## Rozwiązania

### Rozwiązanie 1: Migracja do `@supabase/ssr` z per-request klientem

#### 1.1. Instalacja pakietu `@supabase/ssr`

**Plik:** `package.json`

```bash
npm install @supabase/ssr
```

**Uzasadnienie:**
- `@supabase/ssr` jest dedykowany dla aplikacji Server-Side Rendering
- Prawidłowo obsługuje JWT w ciasteczkach i przekazuje je do PostgREST
- Umożliwia tworzenie per-request klientów z właściwym kontekstem użytkownika

#### 1.2. Utworzenie Server Client Factory

**Plik:** `src/db/supabase.server.ts` (NOWY)

```typescript
import { createServerClient } from "@supabase/ssr";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "./database.types.ts";

const supabaseUrl = import.meta.env.SUPABASE_URL;
const supabaseAnonKey = import.meta.env.SUPABASE_KEY;

if (!supabaseUrl || !supabaseAnonKey) {
  throw new Error("Missing Supabase environment variables");
}

export function createSupabaseServerClient(cookies: any, request: Request) {
  return createServerClient<Database>(supabaseUrl, supabaseAnonKey, {
    cookies: {
      getAll() {
        // Astro nie ma cookies.getAll(), więc parsujemy raw Cookie header
        const cookieHeader = request.headers.get('Cookie');
        if (!cookieHeader) return [];
        
        return cookieHeader.split(';').map(cookie => {
          const [name, ...rest] = cookie.trim().split('=');
          const value = rest.join('=');
          return { name, value };
        }).filter(cookie => cookie.name && cookie.value);
      },
      setAll(cookiesToSet) {
        cookiesToSet.forEach(({ name, value, options }) => {
          cookies.set(name, value, options ?? {});
        });
      },
    },
  });
}

export type SupabaseServerClient = SupabaseClient<Database>;
```

**Uzasadnienie zmian:**

1. **`createServerClient` zamiast `createClient`:**
   - Dedykowany dla SSR, prawidłowo zarządza JWT
   - Każdy request dostaje własną instancję z właściwym kontekstem

2. **Custom `getAll()` parsujący raw Cookie header:**
   - Astro nie dostarcza metody `cookies.getAll()`
   - Musimy ręcznie sparsować nagłówek `Cookie` z requestu
   - Rozdziela ciasteczka po średniku i zwraca tablicę `{name, value}`

3. **`setAll()` iteruje i wywołuje `cookies.set()`:**
   - `@supabase/ssr` wymaga metody `setAll` do zapisu wielu ciasteczek naraz
   - Używamy API Astro `cookies.set()` dla każdego ciasteczka
   - Obsługuje automatyczne zarządzanie ciasteczkami sesji przez Supabase

4. **Przyjmuje `request: Request` jako parametr:**
   - Potrzebny do odczytu raw Cookie header
   - Przekazywany z middleware/API routes

#### 1.3. Aktualizacja Browser Client (dla React)

**Plik:** `src/db/supabase.client.ts` (ZMIENIONY)

```typescript
import { createClient } from "@supabase/supabase-js";
import type { Database } from "./database.types.ts";

// ⚠️ BROWSER-ONLY CLIENT - NIE UŻYWAĆ W MIDDLEWARE ANI API ROUTES
// Użyj tego klienta TYLKO w komponentach React za pomocą dynamic import:
// const { supabaseClient } = await import('@/db/supabase.client');

const supabaseUrl = import.meta.env.SUPABASE_URL;
const supabaseAnonKey = import.meta.env.SUPABASE_KEY;

if (!supabaseUrl || !supabaseAnonKey) {
  throw new Error("Missing Supabase environment variables");
}

// Klient browser-side - używa localStorage do persystencji sesji
export const supabaseClient = createClient<Database>(supabaseUrl, supabaseAnonKey);

export type SupabaseClient = typeof supabaseClient;
```

**Uzasadnienie:**
- Zachowujemy oryginalny singleton dla komponentów React
- Browser client używa `localStorage` co działa poprawnie po stronie klienta
- Jasna dokumentacja, że to jest TYLKO dla przeglądarki
- Middleware i API routes MUSZĄ używać `supabase.server.ts`

#### 1.4. Aktualizacja Middleware

**Plik:** `src/middleware/index.ts` (ZMIENIONY)

**Przed:**
```typescript
import { supabaseClient } from "../db/supabase.client.ts";

export const onRequest = defineMiddleware(async (context, next) => {
  const { url, redirect, locals, cookies } = context;

  // Singleton współdzielony między requestami
  locals.supabase = supabaseClient;

  const accessToken = cookies.get("sb-access-token")?.value;
  const refreshToken = cookies.get("sb-refresh-token")?.value;

  let session = null;

  if (accessToken && refreshToken) {
    // setSession nie przekazuje JWT do PostgREST!
    const { data, error } = await supabaseClient.auth.setSession({
      access_token: accessToken,
      refresh_token: refreshToken,
    });
    // ...
  }
```

**Po:**
```typescript
import { createSupabaseServerClient } from "../db/supabase.server.ts";

export const onRequest = defineMiddleware(async (context, next) => {
  const { url, redirect, locals, cookies, request } = context;

  // Nowy klient dla KAŻDEGO requestu
  const supabase = createSupabaseServerClient(cookies, request);
  locals.supabase = supabase;

  // getUser() waliduje JWT z ciasteczek
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (user) {
    locals.user = {
      id: user.id,
      email: user.email,
    };
  }
  // ...
```

**Uzasadnienie zmian:**

1. **Per-request client zamiast singletona:**
   - Każdy request dostaje własny klient z właściwym JWT
   - Eliminuje problem współdzielenia sesji między użytkownikami
   - JWT jest automatycznie przekazywany do PostgREST

2. **`auth.getUser()` zamiast `auth.getSession()` + `setSession()`:**
   - `getUser()` waliduje JWT bezpośrednio z ciasteczek
   - Zwraca użytkownika jeśli JWT jest ważny
   - Nie trzeba ręcznie zarządzać tokenami

3. **Usunięcie ręcznego odczytu/zapisu ciasteczek:**
   - `@supabase/ssr` zarządza ciasteczkami automatycznie
   - Nie trzeba ręcznie odczytywać `sb-access-token` i `sb-refresh-token`

#### 1.5. Aktualizacja Auth Endpoints

**Plik:** `src/pages/api/auth/login.ts` (ZMIENIONY)

**Przed:**
```typescript
// Ręczne ustawianie ciasteczek
cookies.set('sb-access-token', data.session.access_token, {
  path: '/',
  httpOnly: true,
  secure: import.meta.env.PROD,
  sameSite: 'lax',
  maxAge: data.session.expires_in,
});

cookies.set('sb-refresh-token', data.session.refresh_token, {
  path: '/',
  httpOnly: true,
  secure: import.meta.env.PROD,
  sameSite: 'lax',
  maxAge: 60 * 60 * 24 * 7,
});
```

**Po:**
```typescript
// Ciasteczka są automatycznie ustawiane przez Supabase SSR client via setAll callback
// Nie trzeba ręcznie zarządzać ciasteczkami
```

**Uzasadnienie:**
- `@supabase/ssr` automatycznie zarządza ciasteczkami przez `setAll()`
- Używa właściwych nazw ciasteczek (np. `sb-{domain}-auth-token`)
- Ustawia prawidłowe opcje (httpOnly, secure, sameSite, maxAge)
- Mniej kodu, mniej błędów, bardziej maintainable

**Podobne zmiany w:**
- `src/pages/api/auth/register.ts` - usunięto ręczne ustawianie ciasteczek
- `src/pages/api/auth/logout.ts` - usunięto ręczne usuwanie ciasteczek

#### 1.6. Aktualizacja TypeScript Types

**Plik:** `src/env.d.ts` (ZMIENIONY)

**Przed:**
```typescript
import type { SupabaseClient } from "./db/supabase.client";

declare global {
  namespace App {
    interface Locals {
      supabase: SupabaseClient;
      // ...
    }
  }
}
```

**Po:**
```typescript
import type { SupabaseServerClient } from "./db/supabase.server";

declare global {
  namespace App {
    interface Locals {
      supabase: SupabaseServerClient;
      // ...
    }
  }
}
```

**Uzasadnienie:**
- Type `SupabaseServerClient` lepiej odzwierciedla rzeczywisty typ
- Jasno wskazuje, że w `locals` jest server client, nie browser client

### Rozwiązanie 2: Przekazywanie parametrów bezpośrednio do `saveActiveNote`

#### 2.1. Modyfikacja `saveActiveNote` aby przyjmowała parametry

**Plik:** `src/components/hooks/useNotes.ts` (ZMIENIONY)

**Przed:**
```typescript
const saveActiveNote = useCallback(async () => {
  if (!activeNote || !activeNote.isDirty || !pristineNote) return;
  
  // Build command with only changed fields
  const command: UpdateNoteCommand = {};
  
  if (activeNote.title !== pristineNote.title) {
    command.title = activeNote.title;
  }
  
  if (activeNote.content !== pristineNote.content) {
    command.content = activeNote.content;
  }
  // ...
}, [activeNote, pristineNote]);
```

**Po:**
```typescript
const saveActiveNote = useCallback(async (forcedTitle?: string, forcedContent?: string) => {
  if (!activeNote) return;
  
  // If forced params provided, skip dirty check (used when state is not yet updated)
  const isForcedSave = forcedTitle !== undefined || forcedContent !== undefined;
  
  if (!isForcedSave && !activeNote.isDirty) {
    return; // Skip save if not forced and not dirty
  }
  if (!pristineNote) return;

  // Use forced params if provided, otherwise use current state
  const titleToSave = forcedTitle !== undefined ? forcedTitle : activeNote.title;
  const contentToSave = forcedContent !== undefined ? forcedContent : activeNote.content;
  
  // Build command with only changed fields
  const command: UpdateNoteCommand = {};
  
  if (titleToSave !== pristineNote.title) {
    command.title = titleToSave;
  }
  
  if (contentToSave !== pristineNote.content) {
    command.content = contentToSave;
  }
  // ...
}, [activeNote, pristineNote]);
```

**Uzasadnienie:**
- `saveActiveNote` przyjmuje opcjonalne parametry `forcedTitle` i `forcedContent`
- Gdy parametry są przekazane, pomija sprawdzanie `isDirty` (forced save)
- Używa przekazanych wartości zamiast czekać na aktualizację state
- Rozwiązuje problem asynchroniczności React

#### 2.2. Aktualizacja wywołań narzędzi w `useAgent`

**Plik:** `src/components/hooks/useAgent.ts` (ZMIENIONY)

**Przed:**
```typescript
case 'add_text_to_note': {
  const activeNote = getActiveNote();
  const textToAdd = args.text_to_add as string;
  const updatedContent = activeNote.content + '\n\n' + textToAdd;
  updateNoteContent(updatedContent);
  await saveActiveNote(); // ❌ Czyta stary state!
  return { success: true, data: { message: 'Text added to note' } };
}

case 'replace_note_content': {
  const newTitle = args.new_title as string;
  const newContent = args.new_content as string;
  updateNoteTitle(newTitle);
  updateNoteContent(newContent);
  await saveActiveNote(); // ❌ Czyta stary state!
  return { success: true, data: { message: 'Note content replaced' } };
}
```

**Po:**
```typescript
case 'add_text_to_note': {
  const activeNote = getActiveNote();
  const textToAdd = args.text_to_add as string;
  const updatedContent = activeNote.content + '\n\n' + textToAdd;
  updateNoteContent(updatedContent);
  // Pass new content directly to bypass async state issues
  await saveActiveNote(undefined, updatedContent); // ✅ Przekazuje wartość bezpośrednio
  return { success: true, data: { message: 'Text added to note' } };
}

case 'replace_note_content': {
  const newTitle = args.new_title as string;
  const newContent = args.new_content as string;
  updateNoteTitle(newTitle);
  updateNoteContent(newContent);
  // Pass both new title and content directly to bypass async state issues
  await saveActiveNote(newTitle, newContent); // ✅ Przekazuje wartości bezpośrednio
  return { success: true, data: { message: 'Note content replaced' } };
}
```

**Uzasadnienie:**
- Wartości są przekazywane bezpośrednio do `saveActiveNote`
- Nie czekamy na aktualizację React state
- `updateNoteContent` i `updateNoteTitle` nadal aktualizują UI
- Zapis do bazy używa przekazanych wartości (forced save)

#### 2.3. Aktualizacja typu callbacka w `NotesView.tsx`

**Plik:** `src/components/NotesView.tsx` (ZMIENIONY)

```typescript
const { messages, isLoading: chatLoading, sendMessage } = useAgent({
  // ...
  saveActiveNote: async (forcedTitle?: string, forcedContent?: string) => {
    await saveActiveNote(forcedTitle, forcedContent);
  },
  // ...
});
```

**Uzasadnienie:**
- Callback przekazuje parametry do hooka `useNotes`
- Zachowana spójność typów w całym flow

## Rezultat

### ✅ RLS działa poprawnie

**Flow po naprawie:**
```
User Request → Middleware → createSupabaseServerClient() → API Route
                                    ↓
                           Supabase Query (Z JWT w Authorization header)
                                    ↓
                           PostgREST → PostgreSQL
                                    ↓
                           auth.uid() = 'user-uuid-from-jwt'
                                    ↓
                           RLS: 'user-uuid' = user_id → TRUE
                                    ↓
                           ✅ Zapytanie dozwolone
```

### ✅ Logowanie działa

1. Użytkownik wypełnia formularz logowania
2. Frontend wywołuje `POST /api/auth/login`
3. Endpoint używa `locals.supabase` (per-request client)
4. `supabase.auth.signInWithPassword()` zwraca sesję
5. `@supabase/ssr` automatycznie wywołuje `setAll()` zapisując ciasteczka
6. Redirect do `/notes`
7. Middleware tworzy nowy client, odczytuje ciasteczka przez `getAll()`
8. `auth.getUser()` waliduje JWT i zwraca użytkownika
9. Użytkownik jest zalogowany!

### ✅ Agent może aktualizować notatki

**Po naprawie RLS i autentykacji:**
```
11:07:30 [200] PATCH /api/notes/b4674b93-e16d-4b31-a428-b43006261f3c 83ms
```

Request dotarł do serwera, ale treść nie została zapisana z powodu Problemu 3.

**Po naprawie asynchroniczności React state:**

Logi pokazują pełny sukces:
```
[useAgent] add_text_to_note: Updated content length: 1791
[useNotes] saveActiveNote called with forced params
[useNotes] Content changed. Pristine length: 0 -> New length: 1791
[useNotes] Sending PATCH request with command: {content: "..."}
[PATCH /api/notes/:id] Request body: {"content":"..."}
[note.service] Current note from DB: {content: ""}
[note.service] Update payload: {content: "...", previous_content: ""}
[note.service] Updated note from DB: {content: "...", updated_at: "..."}
[useNotes] Response status: 200
```

Agent wywołał tool `add_text_to_note`, który:
1. Używa `locals.supabase` (per-request client z JWT)
2. Przekazuje nową treść bezpośrednio do `saveActiveNote` (bypass async state)
3. `saveActiveNote` wysyła PATCH do API z nową treścią
4. Service wykonuje UPDATE na bazie
5. RLS sprawdza `auth.uid() = user_id` → `TRUE`
6. Zapis się udaje! ✅
7. Treść jest widoczna w bazie danych i UI ✅

## Wnioski

### Kluczowe lekcje

1. **Singleton Supabase client NIE działa z RLS w SSR:**
   - Każdy request MUSI mieć własny client z JWT
   - Używaj `@supabase/ssr` dla aplikacji SSR

2. **`@supabase/ssr` wymaga `getAll()` i `setAll()`:**
   - Nie używaj przestarzałych `get/set/remove`
   - W Astro trzeba ręcznie parsować Cookie header dla `getAll()`

3. **Rozdziel browser i server clients:**
   - Browser: `createClient()` z localStorage
   - Server: `createServerClient()` z cookies adapter

4. **`auth.getUser()` > `auth.getSession()`:**
   - `getUser()` waliduje JWT server-side
   - `getSession()` tylko odczytuje z storage

5. **React setState jest asynchroniczny - uważaj na timing:**
   - Zmiany state nie są natychmiastowe
   - Nie polegaj na state zaraz po wywołaniu `setState`
   - Przekazuj wartości bezpośrednio jako parametry gdy potrzebny natychmiastowy dostęp
   - Problem szczególnie widoczny w narzędziach AI które wykonują wiele operacji synchronicznie

### Best practices

1. **Zawsze używaj per-request clients w SSR**
2. **Dokumentuj wyraźnie które pliki są browser-only vs server-only**
3. **Testuj z włączonymi politykami RLS od początku**
4. **Używaj `@supabase/ssr` w aplikacjach z SSR/cookies**
5. **Nie zarządzaj ciasteczkami auth ręcznie - zostaw to bibliotece**
6. **Dla operacji wymagających natychmiastowego dostępu do wartości:**
   - Przekazuj wartości jako parametry zamiast polegać na state
   - Używaj forced/optional parameters w funkcjach
   - Dodawaj szczegółowe logi podczas debugowania problémów z timing
7. **Testuj AI agents end-to-end z zapisem do bazy danych:**
   - Sukces HTTP 200 nie oznacza że dane zostały zapisane
   - Sprawdzaj faktyczną zawartość w bazie danych
   - Monitoruj logi zarówno frontend jak i backend

## Pliki zmienione

| Plik | Typ zmiany | Opis |
|------|------------|------|
| `package.json` | Dodano dependency | `@supabase/ssr` |
| `src/db/supabase.server.ts` | NOWY | Factory per-request server client |
| `src/db/supabase.client.ts` | Dokumentacja | Oznaczono jako browser-only |
| `src/middleware/index.ts` | Refactor | Per-request client, `auth.getUser()` |
| `src/pages/api/auth/login.ts` | Usunięto kod | Automatyczne ciasteczka |
| `src/pages/api/auth/register.ts` | Usunięto kod | Automatyczne ciasteczka |
| `src/pages/api/auth/logout.ts` | Usunięto kod | Automatyczne ciasteczka |
| `src/env.d.ts` | Zmiana typu | `SupabaseServerClient` |
| `.cursor/rules/supabase-auth.mdc` | Aktualizacja | Dokumentacja nowego flow |
| `src/components/hooks/useNotes.ts` | Dodano parametry | `saveActiveNote(forcedTitle?, forcedContent?)` |
| `src/components/hooks/useAgent.ts` | Aktualizacja wywołań | Przekazywanie wartości do `saveActiveNote` |
| `src/components/NotesView.tsx` | Aktualizacja typu | Callback z opcjonalnymi parametrami |
| `src/pages/api/notes/[note_id].ts` | Dodano logi | Debugowanie PATCH requests |
| `src/lib/services/note.service.ts` | Dodano logi | Debugowanie UPDATE operations |

## Bez zmian

Pliki które **nie wymagały** zmian:
- `src/lib/services/note.service.ts` - już przyjmował `supabase` jako parametr
- `src/lib/services/auth.service.ts` - browser-side, używa fetch
- `src/components/**` - React komponenty używają browser client
- API routes dla notes/profile - otrzymują prawidłowy client z `locals.supabase`

## Podsumowanie

Rozwiązano trzy kluczowe problemy:

1. **Problem RLS:** Migracja z singleton client na per-request client z `@supabase/ssr` naprawiła problem z brakiem JWT w zapytaniach do bazy danych.

2. **Problem logowania:** Implementacja `getAll()` i `setAll()` zgodnie z wymogami `@supabase/ssr` naprawiła automatyczne zarządzanie ciasteczkami sesji.

3. **Problem asynchroniczności React:** Dodanie opcjonalnych parametrów do `saveActiveNote` pozwoliło przekazywać wartości bezpośrednio, omijając problem asynchronicznych aktualizacji state.

Wszystkie rozwiązania są zgodne z best practices dla aplikacji SSR z Supabase i React, zapewniając prawidłowe działanie Row Level Security i niezawodne zapisywanie danych przez AI agents.

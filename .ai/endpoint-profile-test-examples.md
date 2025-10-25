# Przykłady testowania endpointu /api/profile

## Przygotowanie

1. Upewnij się, że serwer deweloperski Astro jest uruchomiony:
```bash
npm run dev
```

2. Zastosuj migrację z domyślnym profilem:
```bash
npx supabase db reset
```

## Testy manualne z cURL

### 1. GET /api/profile - Pobranie profilu (pomyślne)

```bash
curl -X GET http://localhost:3000/api/profile \
  -H "Content-Type: application/json" \
  -i
```

**Oczekiwana odpowiedź: 200 OK**
```json
{
  "success": true,
  "data": {
    "user_id": "00000000-0000-0000-0000-000000000000",
    "llm_name": "claude-3-sonnet-20240229",
    "llm_temperature": 1.0,
    "updated_at": "2025-10-25T09:00:00Z"
  }
}
```

### 2. PATCH /api/profile - Aktualizacja temperatury (pomyślna)

```bash
curl -X PATCH http://localhost:3000/api/profile \
  -H "Content-Type: application/json" \
  -d '{
    "llm_temperature": 0.7
  }' \
  -i
```

**Oczekiwana odpowiedź: 200 OK**
```json
{
  "success": true,
  "data": {
    "user_id": "00000000-0000-0000-0000-000000000000",
    "llm_name": "claude-3-sonnet-20240229",
    "llm_temperature": 0.7,
    "updated_at": "2025-10-25T09:05:00Z"
  }
}
```

### 3. PATCH /api/profile - Aktualizacja modelu (pomyślna)

```bash
curl -X PATCH http://localhost:3000/api/profile \
  -H "Content-Type: application/json" \
  -d '{
    "llm_name": "claude-4-opus"
  }' \
  -i
```

**Oczekiwana odpowiedź: 200 OK**

### 4. PATCH /api/profile - Aktualizacja obu pól (pomyślna)

```bash
curl -X PATCH http://localhost:3000/api/profile \
  -H "Content-Type: application/json" \
  -d '{
    "llm_name": "gpt-4-turbo",
    "llm_temperature": 1.5
  }' \
  -i
```

**Oczekiwana odpowiedź: 200 OK**

### 5. PATCH /api/profile - Błąd walidacji (temperatura za wysoka)

```bash
curl -X PATCH http://localhost:3000/api/profile \
  -H "Content-Type: application/json" \
  -d '{
    "llm_temperature": 2.5
  }' \
  -i
```

**Oczekiwana odpowiedź: 400 Bad Request**
```json
{
  "success": false,
  "error": {
    "message": "Temperature must be at most 2.0",
    "code": "VALIDATION_ERROR"
  }
}
```

### 6. PATCH /api/profile - Błąd walidacji (temperatura za niska)

```bash
curl -X PATCH http://localhost:3000/api/profile \
  -H "Content-Type: application/json" \
  -d '{
    "llm_temperature": -0.1
  }' \
  -i
```

**Oczekiwana odpowiedź: 400 Bad Request**
```json
{
  "success": false,
  "error": {
    "message": "Temperature must be at least 0.0",
    "code": "VALIDATION_ERROR"
  }
}
```

### 7. PATCH /api/profile - Błąd walidacji (pusty llm_name)

```bash
curl -X PATCH http://localhost:3000/api/profile \
  -H "Content-Type: application/json" \
  -d '{
    "llm_name": ""
  }' \
  -i
```

**Oczekiwana odpowiedź: 400 Bad Request**
```json
{
  "success": false,
  "error": {
    "message": "LLM name cannot be empty",
    "code": "VALIDATION_ERROR"
  }
}
```

### 8. PATCH /api/profile - Błąd walidacji (brak pól do aktualizacji)

```bash
curl -X PATCH http://localhost:3000/api/profile \
  -H "Content-Type: application/json" \
  -d '{}' \
  -i
```

**Oczekiwana odpowiedź: 400 Bad Request**
```json
{
  "success": false,
  "error": {
    "message": "At least one field (llm_name or llm_temperature) must be provided",
    "code": "VALIDATION_ERROR"
  }
}
```

### 9. PATCH /api/profile - Błąd walidacji (nieprawidłowy JSON)

```bash
curl -X PATCH http://localhost:3000/api/profile \
  -H "Content-Type: application/json" \
  -d '{invalid json}' \
  -i
```

**Oczekiwana odpowiedź: 400 Bad Request**
```json
{
  "success": false,
  "error": {
    "message": "Invalid JSON in request body",
    "code": "INVALID_JSON"
  }
}
```

### 10. GET /api/profile - Profil nie istnieje (404)

**Uwaga:** Ten test wymaga tymczasowej zmiany `DEFAULT_USER_ID` na nieistniejący UUID.

Zmień w `src/pages/api/profile.ts`:
```typescript
const DEFAULT_USER_ID = '99999999-9999-9999-9999-999999999999';
```

```bash
curl -X GET http://localhost:3000/api/profile \
  -H "Content-Type: application/json" \
  -i
```

**Oczekiwana odpowiedź: 404 Not Found**
```json
{
  "success": false,
  "error": {
    "message": "Profile not found",
    "code": "NOT_FOUND"
  }
}
```

## Testowanie edge cases

### Temperatura na granicy dozwolonego zakresu

```bash
# Minimalna temperatura (0.0)
curl -X PATCH http://localhost:3000/api/profile \
  -H "Content-Type: application/json" \
  -d '{"llm_temperature": 0.0}'

# Maksymalna temperatura (2.0)
curl -X PATCH http://localhost:3000/api/profile \
  -H "Content-Type: application/json" \
  -d '{"llm_temperature": 2.0}'
```

### Długa nazwa modelu

```bash
curl -X PATCH http://localhost:3000/api/profile \
  -H "Content-Type: application/json" \
  -d '{
    "llm_name": "very-long-model-name-that-should-still-be-accepted-by-the-api-claude-3-opus-20240229-extended-version"
  }'
```

## Weryfikacja w bazie danych

Po wykonaniu testów możesz zweryfikować stan profilu w bazie:

```bash
npx supabase db query "SELECT * FROM profiles WHERE user_id = '00000000-0000-0000-0000-000000000000'"
```


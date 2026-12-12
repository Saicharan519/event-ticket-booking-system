# API Specification — Event Ticket Booking System

Base URL: `http://localhost:4000/api`  
Content-Type: `application/json`  
Auth Header (for protected routes): `Authorization: Bearer <jwt_token>`

## Standard Error Format
All errors return a consistent JSON structure:

```json
{
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Tickets must be a whole number of at least 1",
    "details": []
  }
}
```

Common HTTP Status Codes:
- `200 OK` / `201 Created` — Success
- `400 Bad Request` — Validation error, malformed UUID, invalid range, non-integer ticket/seat count
- `401 Unauthorized` — Missing, invalid, or expired JWT; invalid login credentials
- `403 Forbidden` — Insufficient role (`ADMIN` required) or attempting to cancel another user's booking
- `404 Not Found` — Event or booking does not exist (or event is deleted)
- `409 Conflict` — Duplicate `eventCode`, duplicate `email`, insufficient seats, past event booking/cancel/add-seats, double cancellation, changing `eventDate` after bookings exist

---

## 1. Auth Endpoints (Public)

### `POST /api/auth/register`
Creates a new `USER` account (never accepts client-supplied `role`).

**Request Body:**
```json
{
  "name": "Alice Smith",
  "email": "alice@example.com",
  "password": "StrongPassword123!"
}
```
Validation:
- `name`: trimmed string, 2–120 chars
- `email`: valid email, normalized to lowercase
- `password`: string, min 8 chars (max 72 for bcrypt)

**Response `201 Created`:**
```json
{
  "token": "eyJhbGciOiJIUzI1NiIs...",
  "user": {
    "id": "uuid",
    "name": "Alice Smith",
    "email": "alice@example.com",
    "role": "USER"
  }
}
```
**Errors:** `400` validation error, `409` email already registered *(intentional UX/testability trade-off accepting minor account enumeration; see `REQUIREMENTS.md` SEC-10)*.

---

### `POST /api/auth/login`
Authenticates an existing user and issues a JWT.

**Request Body:**
```json
{
  "email": "alice@example.com",
  "password": "StrongPassword123!"
}
```

**Response `200 OK`:**
```json
{
  "token": "eyJhbGciOiJIUzI1NiIs...",
  "user": {
    "id": "uuid",
    "name": "Alice Smith",
    "email": "alice@example.com",
    "role": "USER"
  }
}
```
**Errors:** `400` validation error, `401` `"Invalid email or password"`.

---

## 2. Events Endpoints (Protected — JWT Required)

> **Note:** `GET /api/events/search` must be registered before any parameterized `/api/events/:id` route.

### `GET /api/events`
Returns all upcoming, non-deleted events (`eventDate > NOW() AND deletedAt IS NULL`), ordered by `eventDate ASC`.

**Response `200 OK`:**
```json
{
  "events": [
    {
      "id": "uuid",
      "eventCode": "CONC-2026-01",
      "name": "Summer Rock Fest",
      "venue": "Grand Arena",
      "category": "CONCERT",
      "eventDate": "2026-12-25T19:00:00.000Z",
      "price": "75.00",
      "availableSeats": 120,
      "createdAt": "2026-12-12T06:00:00.000Z",
      "updatedAt": "2026-12-12T06:00:00.000Z"
    }
  ]
}
```

---

### `GET /api/events/search`
Search and filter **upcoming, non-deleted** events (`eventDate > clock_timestamp() AND deletedAt IS NULL`), consistently with `GET /api/events`. Past and soft-deleted events are always excluded from customer-facing search results. All query params are optional and combined with `AND`.

**Query Parameters:**
| Param | Type | Behavior |
|---|---|---|
| `name` | string | Case-insensitive partial match (`ILIKE %name%`) |
| `venue` | string | Case-insensitive partial match (`ILIKE %venue%`) |
| `category` | enum string | Normalized to uppercase; validated against allowlist (`CONCERT`, `CONFERENCE`, `SPORTS`, `THEATRE`, `OTHER`) |
| `startDate` | ISO-8601 date/datetime | `eventDate >= startDate` |
| `endDate` | ISO-8601 date/datetime | `eventDate <= endDate` |
| `minPrice` | non-negative number | `price >= minPrice` |
| `maxPrice` | non-negative number | `price <= maxPrice` |

Validation:
- `minPrice > maxPrice` → `400 Bad Request`
- `startDate > endDate` → `400 Bad Request`
- Invalid `category` (not in allowlist) → `400 Bad Request`

**Response `200 OK`:** Same shape as `GET /api/events` (`{ "events": [...] }`).

---

### `POST /api/events` *(Admin Only)*
Creates a new event.

**Request Body:**
```json
{
  "eventCode": "CONC-2026-01",
  "name": "Summer Rock Fest",
  "venue": "Grand Arena",
  "category": "CONCERT",
  "eventDate": "2026-12-25T19:00:00.000Z",
  "price": 75.00,
  "availableSeats": 120
}
```
Validation:
- `eventCode`: trimmed, non-empty, max 50 chars, normalized to uppercase
- `name`: trimmed, non-empty, max 200 chars
- `venue`: trimmed, non-empty, max 200 chars
- `category`: enum allowlist (`CONCERT`, `CONFERENCE`, `SPORTS`, `THEATRE`, `OTHER`); input normalized to uppercase
- `eventDate`: valid ISO-8601 datetime
- `price`: number ≥ 0, max 2 decimal places
- `availableSeats`: integer ≥ 0

**Response `201 Created`:** `{ "event": { ... } }`  
**Errors:** `400` validation error, `401` unauthenticated, `403` not admin, `409` duplicate `eventCode`.

---

### `PUT /api/events/:id` *(Admin Only)*
Updates an existing event's non-inventory details. Supports partial or full payload (rejecting empty payload). Updating with the event's own `eventCode` is allowed.

**Rules:**
- **Must NOT include `availableSeats`**: Use `POST /api/events/:id/add-seats` for inventory increases. Any payload containing `availableSeats` is rejected with `400 Bad Request`.
- **`eventDate` immutability after bookings**: Once **any** booking exists for the event (including cancelled bookings), changing `eventDate` is rejected with `409 Conflict`. (Non-temporal fields including `price` remain updatable; `price` updates never affect historical booking records.)

**Request Body (any subset of allowed fields):**
```json
{
  "eventCode": "CONC-2026-01",
  "name": "Summer Rock Fest — Extended",
  "venue": "Grand Arena",
  "category": "CONCERT",
  "eventDate": "2026-12-26T19:00:00.000Z",
  "price": 89.50
}
```

**Response `200 OK`:** `{ "event": { ... } }`  
**Errors:** `400` invalid UUID, empty body, invalid category, or `availableSeats` supplied; `401` unauthenticated; `403` not admin; `404` event not found/deleted; `409` `eventCode` already used by another event **or** attempting to change `eventDate` after bookings exist.

---

### `DELETE /api/events/:id` *(Admin Only)*
Soft-deletes an event (`deletedAt = NOW()`), removing it from `GET /api/events` and `/search` while preserving historical bookings.

**Response `200 OK`:**
```json
{
  "message": "Event deleted successfully",
  "id": "uuid"
}
```
**Errors:** `400` invalid UUID, `401`, `403`, `404` event not found or already deleted.

---

## 3. Bookings & Inventory Endpoints (Protected — JWT Required)

### `POST /api/events/:id/book`
Atomically books tickets for an upcoming event and records the price snapshot.

**Request Body:**
```json
{
  "tickets": 2
}
```
Validation:
- `tickets`: strict JSON integer ≥ 1 (rejects `0`, `-1`, `1.5`, `"2"`, `null`)

**Response `201 Created`:**
```json
{
  "booking": {
    "id": "uuid",
    "userId": "uuid",
    "eventId": "uuid",
    "ticketCount": 2,
    "unitPriceAtBooking": "75.00",
    "totalPrice": "150.00",
    "status": "CONFIRMED",
    "bookedAt": "2026-12-12T06:30:00.000Z",
    "cancelledAt": null,
    "event": {
      "id": "uuid",
      "eventCode": "CONC-2026-01",
      "name": "Summer Rock Fest",
      "venue": "Grand Arena",
      "category": "CONCERT",
      "eventDate": "2026-12-25T19:00:00.000Z",
      "availableSeats": 118
    }
  }
}
```
**Errors:**
- `400` invalid UUID or invalid `tickets` count
- `401` unauthenticated
- `404` event not found or deleted
- `409` event has already started **or** insufficient seats available (seats remain unchanged)

---

### `POST /api/events/:id/add-seats` *(Admin Only)*
Atomically adds seats to an existing, upcoming, non-deleted event.

**Request Body:**
```json
{
  "seats": 50
}
```
Validation:
- `seats`: strict JSON integer ≥ 1

**Response `200 OK`:**
```json
{
  "event": {
    "id": "uuid",
    "eventCode": "CONC-2026-01",
    "availableSeats": 168
  }
}
```
**Errors:** `400` invalid UUID or invalid `seats` count; `401` unauthenticated; `403` not admin; `404` event not found or deleted; `409` event has already started or is in the past.

---

### `GET /api/bookings/me`
Returns all bookings belonging to the authenticated user, ordered by `bookedAt DESC`. Includes historical price fields (`unitPriceAtBooking`, `totalPrice`) and associated event summary (even if the event was soft-deleted).

**Response `200 OK`:**
```json
{
  "bookings": [
    {
      "id": "uuid",
      "eventId": "uuid",
      "ticketCount": 2,
      "unitPriceAtBooking": "75.00",
      "totalPrice": "150.00",
      "status": "CONFIRMED",
      "bookedAt": "2026-12-12T06:30:00.000Z",
      "cancelledAt": null,
      "event": {
        "id": "uuid",
        "eventCode": "CONC-2026-01",
        "name": "Summer Rock Fest",
        "venue": "Grand Arena",
        "category": "CONCERT",
        "eventDate": "2026-12-25T19:00:00.000Z",
        "deletedAt": null
      }
    }
  ]
}
```

---

### `POST /api/bookings/:id/cancel`
Cancels a booking owned by the logged-in user **before** the event starts (checked atomically with `clock_timestamp()` after locking the parent event row), atomically restoring `ticketCount` to `events.availableSeats`. Even admins cannot cancel another user's booking.

**Request Body:** None required.

**Response `200 OK`:**
```json
{
  "booking": {
    "id": "uuid",
    "status": "CANCELLED",
    "cancelledAt": "2026-12-12T07:00:00.000Z",
    "ticketCount": 2,
    "unitPriceAtBooking": "75.00",
    "totalPrice": "150.00"
  }
}
```
**Errors:**
- `400` invalid UUID
- `401` unauthenticated
- `403` booking belongs to another user
- `404` booking not found
- `409` event has already started **or** booking is already cancelled

---

## 4. Health Check (Operational)

### `GET /api/health`
Lightweight readiness probe returning `{ "status": "ok" }` (useful for local verification and deployment platforms).

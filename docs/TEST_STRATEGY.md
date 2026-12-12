# Test Strategy — Event Ticket Booking System

Methodology: **Strict Test-Driven Development (Red → Green → Refactor)**.  
Database rule: Integration and concurrency tests run against a **real PostgreSQL instance** (never in-memory SQLite or mocked Prisma calls for transactional behavior).

---

## 1. Testing Pyramid & Tools

| Layer | Tooling | Scope | Target |
|---|---|---|---|
| **Backend Unit Tests** | Vitest (`backend/vitest.config.ts`) | Zod schemas, pure business calculations (`Decimal` totals, event code normalization), middleware behavior | Fast feedback on validation & edge cases |
| **Backend Integration Tests** | Vitest + Supertest + real PostgreSQL (`backend/vitest.config.ts`) | Full HTTP stack (`app.ts` → middleware → controller → service → Prisma → PostgreSQL) | All endpoints, RBAC, error codes, DB constraints |
| **Backend Concurrency Tests** | Vitest + `Promise.all` + real PostgreSQL (`backend/vitest.config.ts`) | Simultaneous bookings, double cancellations, delayed cancellation timing, concurrent `add-seats` + `book`, price-change race | Zero overselling, zero double-restoration, zero late cancellations |
| **Frontend Component & Page Tests** | Vitest + React Testing Library + `@testing-library/user-event` (`frontend/vitest.config.ts`) | Forms, auth guards, search/filter bar, disabled Book states, Cancel button rules, Admin UI visibility | User flows & regression safety (runs in parallel) |
| **End-to-End Browser Tests** | Playwright (`e2e/playwright.config.ts`) | Real browser against live backend + frontend + test DB | 6 core end-to-end user journeys only (does not duplicate unit/integration tests) |

---

## 2. Separate Test Configurations & Database Safety Guards

### 2.1 Separate Test Runner Configurations
- **`backend/vitest.config.ts`**: Sets `fileParallelism: false` so integration test files sharing the PostgreSQL test database never truncate or mutate each other's rows mid-test. **Intra-test concurrency tests** using `Promise.all` still execute genuinely parallel HTTP requests against the same PostgreSQL instance.
- **`frontend/vitest.config.ts`**: Keeps Vitest's default **parallel file execution** enabled because RTL component/page tests do not share the PostgreSQL database.
- **`e2e/playwright.config.ts`**: Runs Playwright separately against the started backend, frontend, and test PostgreSQL database.

### 2.2 Robust Test Database Safety Guard
- Dedicated PostgreSQL test database (`DATABASE_URL_TEST`) configured in `.env.test` / `docker-compose.yml`.
- Before executing `TRUNCATE TABLE bookings, events, users RESTART IDENTITY CASCADE;`, `backend/tests/helpers/db.helper.ts` parses **both** `DATABASE_URL_TEST` and `DATABASE_URL` using `new URL(...)` and enforces **all** of the following checks (throwing loudly on any failure):
  1. `process.env.NODE_ENV === 'test'`.
  2. `process.env.DATABASE_URL_TEST` is explicitly defined (never silently fall back to `DATABASE_URL`).
  3. The parsed test database name (pathname without leading `/`) ends with `_test` (e.g., `event_booking_test`).
  4. When `process.env.DATABASE_URL` is present, normalize both targets—lowercased `hostname` (treating `localhost`, `127.0.0.1`, and `::1` as equivalent local hosts), `port` (defaulting to `'5432'` when omitted), and database name—and **reject** if `(host, port, dbName)` match.
- Express `app` is exported from `src/app.ts` without calling `app.listen()`, allowing Supertest to bind ephemeral ports cleanly.
- Server startup uses `server.ts`.

---

## 3. Critical Test Matrix (Backend)

### 3.1 Auth & Security
- Register valid user → `201`, `role === 'USER'`, no `passwordHash` in response, password hashed with bcrypt in DB.
- Register duplicate email (same case & mixed case) → `409`.
- Register with `{ "role": "ADMIN" }` → still creates `USER` (SEC/BR-10).
- Register with weak password / bad email / short name → `400`.
- Login valid credentials → `200`, valid JWT containing `sub` and `role`.
- Login wrong password vs unknown email → both return `401` with identical message.
- Missing / malformed / invalid-signature / expired JWT on protected routes → `401`.
- `USER` role calling admin routes (`POST /api/events`, `PUT /api/events/:id`, `DELETE /api/events/:id`, `POST /api/events/:id/add-seats`) → `403`.

### 3.2 Events
- Create event (Admin) → `201`, persisted with normalized `eventCode` and exact `Decimal` price.
- Duplicate `eventCode` on create → `409` with clear message.
- Update event with another event's `eventCode` → `409`.
- Update event keeping **its own** `eventCode` → `200`.
- `PUT /api/events/:id` containing `availableSeats` → `400 Bad Request` (inventory must be increased via `POST /api/events/:id/add-seats`).
- `PUT /api/events/:id` changing `eventDate` when **any** booking exists (including `CANCELLED` bookings) → `409 Conflict` (`eventDate` unchanged).
- `PUT /api/events/:id` updating `price` / `name` / `venue` when bookings exist → `200`, historical bookings retain original price snapshot.
- Invalid category (not in `CONCERT | CONFERENCE | SPORTS | THEATRE | OTHER`) on create/update/search → `400`.
- Update / delete non-existent event or malformed UUID → `404` / `400`.
- `GET /api/events` returns only future, non-deleted events ordered by `eventDate ASC`.
- `GET /api/events/search` **excludes past and soft-deleted events** consistently with `GET /api/events`; filters by `name`, `venue`, `category`, `startDate`/`endDate`, `minPrice`/`maxPrice`, and multi-filter combinations; rejects `minPrice > maxPrice` and `startDate > endDate` with `400`.
- `GET /api/events/search` is not intercepted by `/:id`.
- `DELETE /api/events/:id` hides event from `GET /api/events` and `/search`, blocks future bookings (`404`), and preserves historical bookings.
- `POST /api/events/:id/add-seats` accepts integer ≥ 1 on upcoming events (`200`), rejects `0`, `-5`, `1.5`, `"10"` (`400`), and rejects past/started events (`409 Conflict`).

### 3.3 Bookings, Price History & Cancellation
- Book valid quantity → `201`, decrements `availableSeats`, stores `unitPriceAtBooking` and exact `totalPrice`.
- Decimal precision test: `price = 19.99`, `tickets = 3` → `totalPrice === "59.97"`.
- **Price history preservation**: Book at `$50.00`, admin updates event price to `$120.00`, `GET /api/bookings/me` still returns `unitPriceAtBooking: "50.00"` and `totalPrice: "100.00"`.
- Invalid `tickets` syntax/value (`0`, `-1`, `1.5`, `"2"`, `null`) → `400 Bad Request`, `availableSeats` unchanged.
- Valid `tickets` integer exceeding `availableSeats` (`availableSeats + 1`) → `409 Conflict`, `availableSeats` unchanged.
- Past event (`eventDate <= NOW()`) → `409 Conflict`, `availableSeats` unchanged.
- `GET /api/bookings/me` returns only authenticated user's bookings (user B cannot see user A's bookings).
- Cancel own `CONFIRMED` booking before event starts → `200`, `status === 'CANCELLED'`, `cancelledAt` non-null, seats restored.
- Cancel another user's booking (including by an `ADMIN` user) → `403`, status remains `CONFIRMED`, seats unchanged.
- Cancel booking after event has started → `409`, status remains `CONFIRMED`, seats unchanged.
- Double cancel (sequential) → second returns `409`, seats restored only once.

### 3.4 Concurrency & Race Condition Tests
- **Oversell prevention**: Seed event with `availableSeats = 3`. Launch 10 simultaneous `POST /api/events/:id/book` requests (`tickets: 1`) via `Promise.all`. Assert:
  - Exactly `3` responses are `201`.
  - Exactly `7` responses are `409`.
  - Final DB `availableSeats === 0`.
  - DB booking count === `3`.
- **Multi-ticket oversell**: Seed event with `availableSeats = 4`. Launch 3 simultaneous requests each asking for `tickets: 2`. Assert exactly `2` succeed, `1` fails, final `availableSeats === 0`.
- **Double-cancel race**: Seed 1 confirmed booking (`ticketCount = 2`). Launch 5 simultaneous `POST /api/bookings/:id/cancel` requests. Assert:
  - Exactly `1` succeeds (`200`).
  - Exactly `4` fail (`409`).
  - `availableSeats` increases by **2**, not 10.
- **Delayed cancellation past start time (`clock_timestamp()` guard)**: Open a PostgreSQL transaction before an event's `event_date` (set ~300ms in the future), pause briefly past `event_date`, and verify the cancellation check using `clock_timestamp()` rejects with `409` rather than succeeding off a stale transaction-start `NOW()`.
- **Concurrent `cancel` and `book` (deadlock freedom)**: Run parallel cancellations and new bookings on the same event; verify no deadlock errors occur and final `availableSeats` matches exact net tickets.
- **Concurrent `add-seats` and `book`**: Run parallel adds and books against one event; verify final `availableSeats === initial + sum(added) - sum(booked)`.
- **Concurrent `PUT` (`eventDate`) and `book`**: Run parallel event-date update and booking; ensure no booking ends up attached to a past/unexpectedly shifted event date.
- **Concurrent `add-seats`**: Launch 5 parallel `POST /api/events/:id/add-seats` (`seats: 10`) requests; assert final `availableSeats === initial + 50` (no lost updates).

---

## 4. Critical Test Matrix (Frontend)
- Login & Register forms: validation messages, API error display, successful auth redirect.
- Route protection: unauthenticated user redirected to `/login`; non-admin cannot access `/admin/events`.
- `EventsPage`: displays events, triggers search/filter API with query params, shows empty state when no matches.
- **Book button rules**:
  - Enabled for upcoming event with seats > 0.
  - Disabled when `availableSeats === 0` (Sold Out).
  - Disabled when `eventDate <= now` (Already Started).
- `BookTicketModal`: enforces quantity bounds, previews total price, handles `409` error cleanly.
- `MyBookingsPage`: displays historical `totalPrice`, shows **Cancel** button only on `CONFIRMED` upcoming bookings.
- `AdminEventsPage`: renders Create / Edit / Delete / Add Seats controls for `ADMIN` users only.

---

## 5. End-to-End Browser Tests (Playwright)

Playwright runs separately (`e2e/playwright.config.ts`) and covers only **6 high-value complete user journeys** (without duplicating unit or integration tests):
1. **User registration and login** — register a new account, log out, log back in, verify dashboard access.
2. **Event discovery and searching** — view upcoming events, apply search/filter controls, verify filtered results (and confirm past/deleted events are absent).
3. **Successful ticket booking** — open Book modal, select quantity, confirm total price, submit, verify reduced seat count and appearance in My Bookings.
4. **Booking failure when sold out** — verify sold-out event disables the Book button (and gracefully handles a concurrent sell-out `409` error).
5. **Booking cancellation** — cancel an upcoming confirmed booking from My Bookings, verify status changes to `CANCELLED` and seats are restored on the Events page.
6. **Admin event creation and management** — log in as seeded admin, create an event, edit non-inventory details, add seats, and delete the event.

---

## 6. Coverage Target & Test Report Deliverable
- **Project quality target (not a hard PDF threshold)**: Aim for **≥ 90% statements/lines/branches** on backend services and middleware. *(The assessment PDF asks to "Aim for high test coverage with meaningful test cases" without mandating a specific numeric percentage.)*
- Vitest reporters configured to emit:
  - Console summary (during dev/CI)
  - Saved JSON/HTML report committed for the assessment deliverable (`docs/test-report.html` or `reports/test-report.json`).

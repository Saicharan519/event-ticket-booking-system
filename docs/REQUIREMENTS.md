# Requirements Specification — Event Ticket Booking System

Source: *TDD Kata: Event Ticket Booking System* (Incubyte Technical Assessment).  
Stack (approved constraint): **TypeScript, Express, PostgreSQL, Prisma, React, Vite, Tailwind CSS**.

---

## 1. Functional Requirements

### 1.1 Authentication & Authorization
| ID | Requirement | Role |
|---|---|---|
| FR-AUTH-01 | Users must be able to register a new account. | Public |
| FR-AUTH-02 | Users must be able to log in with valid credentials and receive a JWT token. | Public |
| FR-AUTH-03 | All Events and Bookings endpoints are protected and require a valid JWT token. | Authenticated |
| FR-AUTH-04 | Role-based access control (RBAC) distinguishes standard `USER` accounts from `ADMIN` accounts. | System |
| FR-AUTH-05 | Only `ADMIN` users can create events, update events, delete events, and add seats. | Admin |

### 1.2 Event Management (Backend API)
| ID | Requirement | Endpoint | Role |
|---|---|---|---|
| FR-EVT-01 | Create a new event with unique ID, event code, name, venue, category, date/time, ticket price, and available seats. | `POST /api/events` | Admin |
| FR-EVT-02 | List all upcoming events (events whose date/time is in the future). | `GET /api/events` | User / Admin |
| FR-EVT-03 | Search and filter **upcoming, non-deleted** events by `name`, `venue`, `category`, date range (`startDate`/`endDate`), and/or price range (`minPrice`/`maxPrice`). Excludes past and soft-deleted events consistently with `GET /api/events`. | `GET /api/events/search` | User / Admin |
| FR-EVT-04 | Update an existing event's non-inventory details (code, name, venue, category, date/time, price). Does **not** overwrite `availableSeats`. Changing `eventDate` is blocked (`409`) once bookings exist. | `PUT /api/events/:id` | Admin |
| FR-EVT-05 | Soft-delete an event (`deletedAt = NOW()`), preserving historical bookings. | `DELETE /api/events/:id` | Admin |
| FR-EVT-06 | Add seats to an upcoming, non-deleted event (e.g., `{ "seats": 50 }`). Rejected (`409`) if the event has already started or is in the past. | `POST /api/events/:id/add-seats` | Admin |

#### Event Attributes
Every event must include:
- Unique ID (`id`)
- Event code (`eventCode`) — unique across all events, trimmed and normalized to uppercase
- Name (`name`)
- Venue (`venue`)
- Category (`category`) — standardized allowlist: `CONCERT`, `CONFERENCE`, `SPORTS`, `THEATRE`, `OTHER` (input normalized to uppercase)
- Date and time (`eventDate`) — stored in UTC (`TIMESTAMPTZ`)
- Ticket price (`price`) — exact decimal (`NUMERIC(10, 2)`)
- Number of seats available (`availableSeats`) — non-negative integer (no separate maximum-capacity column in the schema)

### 1.3 Bookings (Backend API)
| ID | Requirement | Endpoint | Role |
|---|---|---|---|
| FR-BKG-01 | Book tickets for an event with `{ "tickets": N }`. Available seats decrease by `N` atomically. | `POST /api/events/:id/book` | User / Admin |
| FR-BKG-02 | View the logged-in user's bookings (both `confirmed` and `cancelled`). | `GET /api/bookings/me` | User / Admin |
| FR-BKG-03 | Cancel a booking made by the logged-in user before the event starts. Status becomes `cancelled` and tickets are returned to `availableSeats`. | `POST /api/bookings/:id/cancel` | Booking Owner |

### 1.4 Frontend Application (React SPA)
| ID | Requirement |
|---|---|
| FR-UI-01 | User registration form with client-side validation and API error feedback. |
| FR-UI-02 | User login form storing auth session and redirecting to the dashboard. |
| FR-UI-03 | Dashboard / homepage displaying all upcoming events with key details (code, name, venue, category, date/time, price, seats left). |
| FR-UI-04 | Search and filter UI (name, venue, category, date range, price range) wired to `GET /api/events/search`. |
| FR-UI-05 | A **Book** button on each event allowing the user to select how many tickets to book. Disabled when the event is **sold out** (`availableSeats === 0`) or **has already started** (`eventDate <= now`). |
| FR-UI-06 | A **My Bookings** page listing the logged-in user's bookings (event info, ticket count, unit price/total price paid, booking timestamp, status) with a **Cancel** button shown/enabled only for bookings that can still be cancelled (`status === 'CONFIRMED'` and `eventDate > now`). |
| FR-UI-07 | Admin-only UI/forms to **add**, **update**, and **delete** events, and to **add seats** to an event. Hidden/blocked for non-admin users. |
| FR-UI-08 | Visually appealing, responsive layout (desktop, tablet, mobile) using HTML5, CSS3, Tailwind CSS, and React. |

### 1.5 Assessment Process & Deliverables
- **TDD Workflow**: Write tests *before* implementation following a visible **Red → Green → Refactor** commit history (especially backend logic).
- **Clean Code**: Follow SOLID principles, clear naming, modularity, and meaningful documentation.
- **Git & AI Co-authorship**: Fresh Git repository; every AI-assisted commit includes two blank lines followed by `Co-authored-by: <Actual AI Tool Name> <<noreply email>>` recording the actual tool identity used (no generic or invented placeholders).
- **Deliverables**:
  - Public GitHub repository URL or verified Git bundle (`git bundle create <full-name>.bundle --all`).
  - Comprehensive `README.md` (overview, local setup for backend & frontend, screenshots, mandatory **"My AI Usage"** section).
  - Test report showing suite results.
  - Raw, unedited, unsummarised AI chat history in `prompts/` at repo root (redacting credentials/PII/local paths only).
  - Optional: live deployment link (Vercel/Netlify/Render/Railway/AWS).

---

## 2. Business Rules

| ID | Rule | Enforcement Layer |
|---|---|---|
| BR-01 | **Unique event code**: No two events may share an `eventCode` (trimmed and uppercased). Creating or updating an event with an existing code must be rejected with a clear `409 Conflict` error. | Zod transform + Service + DB `UNIQUE` index |
| BR-02 | **Whole positive ticket count & inventory check**: `tickets` must be a whole number (`integer`) ≥ 1 and must not exceed `availableSeats`. Invalid quantity values (`0`, negative, decimal, string, `null`) return `400 Bad Request`; valid integers exceeding `availableSeats` return `409 Conflict`. In both cases `availableSeats` must remain unchanged. | Zod schema + Service + Atomic DB update + DB `CHECK` |
| BR-03 | **Whole positive added seats on upcoming events**: `seats` on `add-seats` must be a whole number (`integer`) ≥ 1 (`400 Bad Request` otherwise). Adding seats to an event whose `eventDate <= clock_timestamp()` is rejected with `409 Conflict`. | Zod schema + Service + Atomic DB update + DB `CHECK` |
| BR-04 | **No past events**: An event whose date and time have already passed (`eventDate <= clock_timestamp()`) cannot be booked. Always rejected with `409 Conflict`. | Service + Atomic DB update (`WHERE event_date > clock_timestamp()`) + UI disabled state |
| BR-05 | **Booking record & price history**: Every successful booking stores `user`, `event`, `ticketCount`, `unitPriceAtBooking` (snapshot of `event.price` at booking time), `totalPrice` (`unitPriceAtBooking × ticketCount`), `bookedAt` timestamp, and `status` (`CONFIRMED` or `CANCELLED`). Later changes to `event.price` must **never** alter historical bookings. | Service (inside transaction) + DB columns |
| BR-06 | **Cancellation ownership**: Only the user who created a booking can cancel it. Attempts by other users (including admins) return `403 Forbidden`. | Service ownership check + atomic conditional update |
| BR-07 | **Cancellation timing**: A booking can only be cancelled *before* the event starts (`eventDate > clock_timestamp()` evaluated **after** acquiring row locks). Attempts after start time return `409 Conflict`. | Atomic SQL check using `clock_timestamp()` inside DB transaction |
| BR-08 | **Cancellation effect**: Cancelling sets booking status to `CANCELLED`, records `cancelledAt`, and atomically returns `ticketCount` to the event's `availableSeats`. | Single PostgreSQL transaction |
| BR-09 | **No double cancellation**: A booking cannot be cancelled twice. Second attempt returns `409 Conflict` and must NOT increment `availableSeats` again. | Atomic conditional `UPDATE` inside transaction |
| BR-10 | **No self-assigned admin**: Public registration always creates a `USER` account regardless of any `role` field sent in the request payload. Initial `ADMIN` accounts are created only via the controlled seed script (`prisma/seed.ts`). | Auth service + Zod schema + seed script |
| BR-11 | **Protected inventory**: Concurrent bookings must never cause `availableSeats` to become negative. (The schema tracks `availableSeats` directly with no separate maximum-capacity column.) | PostgreSQL transaction + atomic conditional `UPDATE` + `CHECK (available_seats >= 0)` |
| BR-12 | **No direct inventory overwrite on PUT**: Ordinary `PUT /api/events/:id` must not accept or overwrite `availableSeats`. Supplying `availableSeats` in a `PUT` payload is rejected with `400 Bad Request`. Use `POST /api/events/:id/add-seats` for inventory increases. | Zod strict schema on `PUT` |
| BR-13 | **Event date immutability after bookings**: For the initial implementation, an admin cannot change an event's `eventDate` (date or start time) once any booking exists for that event (`409 Conflict`). Non-temporal metadata (`name`, `venue`, `category`, `eventCode`, `price`) remains updatable; `price` updates do not affect historical bookings. | Service check inside transaction |
| BR-14 | **Category allowlist**: Event categories must be one of `CONCERT`, `CONFERENCE`, `SPORTS`, `THEATRE`, or `OTHER` (normalized to uppercase). Invalid categories return `400 Bad Request`. | Zod enum + PostgreSQL `EventCategory` enum |

---

## 3. Security Requirements

| ID | Requirement | Mitigation |
|---|---|---|
| SEC-01 | Password storage | Hash passwords with `bcrypt` (cost factor 12). Never log or return `passwordHash`. |
| SEC-02 | JWT integrity, storage & expiry trade-offs | Verify signature with strong secret from `process.env.JWT_SECRET`, pin algorithm (`HS256`), set expiration (`24h`), include minimal claims (`sub`, `role`). Reject expired/malformed/missing tokens with `401`. **Accepted assessment trade-offs**: (1) Storing the JWT in `localStorage` exposes the token to XSS if an attacker achieves JavaScript execution (mitigated by React auto-escaping, `helmet`, and strict input validation; production apps would prefer `httpOnly; Secure; SameSite` cookies). (2) Because JWTs are stateless, if an admin is demoted in the DB before token expiry, the existing token retains `role: 'ADMIN'` until expiration (production apps would perform a DB role lookup on admin routes or use a revocation list). |
| SEC-03 | Authorization (RBAC) & controlled admin creation | Middleware verifies `role === 'ADMIN'` on all admin routes (`403` otherwise). Public registration omits `role` and always assigns `Role.USER`. Initial `ADMIN` accounts are created only via the controlled `prisma/seed.ts` script using env vars (`SEED_ADMIN_EMAIL`, `SEED_ADMIN_PASSWORD`)—no admin signup endpoint exists. |
| SEC-04 | IDOR protection | Verify `booking.userId === req.user.id` on `POST /api/bookings/:id/cancel`. Return `403` for another user's booking, `404` for nonexistent ID. |
| SEC-05 | Input validation & injection prevention | Strict Zod validation on body, query, and path params. Prisma parameterized queries (`$queryRaw` tagged templates, never `$queryRawUnsafe`) prevent SQL injection. Reject unexpected fields on `PUT /api/events/:id` (especially `availableSeats`). |
| SEC-06 | HTTP hardening & CORS | Use `helmet` for security headers and `cors` configured with explicit `CORS_ORIGIN` allowlist. |
| SEC-07 | Rate limiting | Apply `express-rate-limit` to `/api/auth/login` and `/api/auth/register` to mitigate brute-force attacks. |
| SEC-08 | Safe error handling | Centralized error handler returns structured JSON without stack traces, SQL errors, or internal schema details in production. |
| SEC-09 | Secret management | Keep `.env` out of Git; provide `.env.example` with placeholders only. Validate required env vars at server startup (fail fast). |
| SEC-10 | Login & registration enumeration trade-off | **Login**: Return the same generic message (`"Invalid email or password"`) whether the email does not exist or the password is wrong. **Registration**: Returning `409 Conflict` for duplicate emails creates a minor account-enumeration trade-off, intentionally accepted here for clear UX and to satisfy direct API testability in this kata (production high-threat systems would return `202 Accepted` with email verification instead). |

---

## 4. Edge Cases & Race Conditions

### 4.1 Race Conditions (Concurrency)
1. **Last-seat double booking**: Two users simultaneously send `POST /api/events/:id/book` for `2` tickets when `availableSeats === 2`.
   - *Solution*: Inside `prisma.$transaction`, execute a parameterized atomic conditional update using `tx.$queryRaw`:
     ```sql
     UPDATE events
     SET available_seats = available_seats - $1, updated_at = NOW()
     WHERE id = $2::uuid
       AND available_seats >= $1
       AND event_date > clock_timestamp()
       AND deleted_at IS NULL
     RETURNING id, price, available_seats;
     ```
     Exactly one transaction succeeds; the other gets 0 rows and returns `409 Conflict` (insufficient seats or past event) or `404 Not Found` (missing/deleted).
2. **Double cancellation seat inflation & late-cancellation race**: User double-clicks Cancel, sends two parallel `POST /api/bookings/:id/cancel` requests, or a cancellation transaction starts before `event_date` and is delayed until after `event_date`.
   - *Solution*: Inside `prisma.$transaction`, follow canonical lock order (`events` → `bookings`) to avoid deadlocks: look up `booking.eventId`, lock the `events` row with `SELECT id, event_date FROM events WHERE id = $1::uuid FOR UPDATE`, and atomically update the booking using **`clock_timestamp()`** (not `NOW()`, which is frozen at transaction start):
     ```sql
     UPDATE bookings b
     SET status = 'CANCELLED', cancelled_at = clock_timestamp(), updated_at = clock_timestamp()
     FROM events e
     WHERE b.id = $1::uuid
       AND b.event_id = e.id
       AND b.user_id = $2::uuid
       AND b.status = 'CONFIRMED'
       AND e.event_date > clock_timestamp()
     RETURNING b.id, b.event_id, b.ticket_count;
     ```
     Only the request that updates 1 row proceeds to increment `events.available_seats`. Any concurrent or delayed past-start request sees 0 updated rows and returns `409 Conflict` (or `403`/`404` after inspecting the record).
3. **Price change during booking**: Admin updates `event.price` at the exact millisecond a user books.
   - *Solution*: Read `price` directly from the `RETURNING` clause of the atomic `UPDATE events` statement so `unitPriceAtBooking` and `totalPrice` reflect the exact committed price when the seat was reserved.
4. **Concurrent `add-seats` and `book`**: Admin adds 50 seats while users book simultaneously.
   - *Solution*: Both operations use atomic SQL increments/decrements on the same row, so PostgreSQL row-level locks prevent lost updates.
5. **Event starts while `book`, `add-seats`, or `cancel` is in flight**: Checking `event_date > clock_timestamp()` inside the atomic `UPDATE ... WHERE` (after row lock acquisition) prevents mutating inventory or status after the event start time, even if the transaction began earlier and was delayed.
6. **Concurrent duplicate `eventCode` creation/update**: Two admins submit the same `eventCode` simultaneously.
   - *Solution*: PostgreSQL `UNIQUE` index guarantees only one commits; the second catches Prisma error `P2002` and returns `409 Conflict`.
7. **Concurrent `PUT /api/events/:id` changing `eventDate` while a user books**: Inside `prisma.$transaction`, lock or check existing bookings before updating `eventDate` (and use `SELECT id FROM events WHERE id = $1::uuid FOR UPDATE` before counting bookings and updating `eventDate`).

### 4.2 Functional & Validation Edge Cases
- Ticket count is `0`, `-1`, `1.5`, `"2"`, `null`, `NaN`, `Infinity` → `400 Bad Request`.
- Ticket count is a valid integer ≥ 1 but exceeds `availableSeats` → `409 Conflict`.
- Added seats is `0`, `-10`, `2.5`, or non-numeric → `400 Bad Request`.
- Adding seats to a past/started event → `409 Conflict`.
- Attempting to include `availableSeats` in `PUT /api/events/:id` → `400 Bad Request`.
- Attempting to change `eventDate` via `PUT /api/events/:id` after bookings exist → `409 Conflict`.
- Event date is **exact current timestamp** (`eventDate <= NOW()` treated as already started).
- Event price is `0` (free event allowed) vs negative (rejected) vs > 2 decimal places (rejected).
- Search filters: `minPrice > maxPrice` → `400 Bad Request`; `startDate > endDate` → `400 Bad Request`; unknown `category` → `400 Bad Request`; empty search query returns all upcoming events; case-insensitive partial matching for `name` and `venue`.
- Duplicate email registration with different casing (`User@Example.com` vs `user@example.com`) → normalize email to lowercase before storing/querying.
- Event code casing/whitespace (`EVT-001` vs `evt-001` or `" EVT-001 "`) → trim and normalize uppercase.
- Updating an event with **its own existing `eventCode`** must succeed (must not self-conflict on BR-01).
- Deleting an event that already has historical bookings → soft-deleted (`deletedAt`), preserving booking history.
- Booking or adding seats to an event that has been deleted → `404 Not Found`.
- Cancelling a booking for an event whose start time has just passed → `409 Conflict` (`availableSeats` unchanged).
- Malformed UUID in `:id` path param → `400 Bad Request` (not `500`).
- Clock skew between client and server → server UTC clock (`NOW()`) is always the source of truth; frontend uses disabled button as UX hint only.
- User opens booking modal when `availableSeats = 3`, another user buys all 3 before submit → backend rejects with `409`, frontend shows clear error and refreshes event list.

---

## 5. Acceptance Criteria

### Auth
- [ ] Registering with valid name, email, and password returns `201` with user info (no password hash) and JWT token.
- [ ] Registering with a duplicate email (case-insensitive) returns `409 Conflict`.
- [ ] Registering with `{ "role": "ADMIN" }` still creates a `USER` account.
- [ ] Logging in with valid credentials returns `200` with JWT token and user summary.
- [ ] Logging in with wrong password or unknown email returns `401` with generic message.
- [ ] Accessing any `/api/events*` or `/api/bookings*` route without a valid token returns `401`.

### Events
- [ ] Admin can create an event with all required fields; returns `201`.
- [ ] Non-admin calling `POST`, `PUT`, `DELETE`, or `add-seats` returns `403`.
- [ ] Duplicate `eventCode` on create or update returns `409` with clear message.
- [ ] Updating an event while keeping its own `eventCode` succeeds (`200`).
- [ ] `PUT /api/events/:id` rejects payloads containing `availableSeats` (`400 Bad Request`).
- [ ] `PUT /api/events/:id` rejects changes to `eventDate` once any booking exists for the event (`409 Conflict`).
- [ ] `GET /api/events` returns only upcoming, non-deleted events ordered by `eventDate ASC`.
- [ ] `GET /api/events/search` filters accurately by any combination of `name`, `venue`, `category`, `startDate`, `endDate`, `minPrice`, `maxPrice`.
- [ ] `POST /api/events/:id/add-seats` atomically increases `availableSeats` by whole number ≥ 1 on upcoming events; rejects invalid counts (`400`) and past/started events (`409`).
- [ ] `DELETE /api/events/:id` soft-deletes the event, removes it from upcoming listings, and preserves historical bookings.

### Bookings
- [ ] Booking `N` tickets for an upcoming event with `availableSeats >= N` creates a `CONFIRMED` booking, snapshots `unitPriceAtBooking` and `totalPrice`, and decreases `availableSeats` by `N`.
- [ ] Changing `event.price` after booking does not change the existing booking's `unitPriceAtBooking` or `totalPrice`.
- [ ] Booking `0`, negative, decimal, or non-numeric `tickets` returns `400 Bad Request` and leaves `availableSeats` untouched.
- [ ] Booking a valid integer `> availableSeats` returns `409 Conflict` and leaves `availableSeats` untouched.
- [ ] Booking a past event returns `409 Conflict` and leaves `availableSeats` untouched.
- [ ] Under concurrent requests for the last seats, total booked tickets never exceed `availableSeats` and `availableSeats` is never negative.
- [ ] `GET /api/bookings/me` returns only the logged-in user's bookings, newest first.
- [ ] Cancelling own `CONFIRMED` booking before `eventDate` marks it `CANCELLED`, sets `cancelledAt`, and restores `availableSeats` exactly once.
- [ ] Cancelling another user's booking returns `403 Forbidden` and leaves state unchanged.
- [ ] Cancelling after `eventDate` returns `409 Conflict` and leaves state unchanged.
- [ ] Cancelling an already `CANCELLED` booking returns `409 Conflict` and does not restore seats a second time.

### Frontend
- [ ] User can register, log in, log out, and stay authenticated across page reloads.
- [ ] Dashboard shows upcoming events with responsive card layout.
- [ ] Search & filter controls update the displayed events using `/api/events/search`.
- [ ] Book button lets user choose ticket quantity, shows calculated total preview, and is disabled when sold out or started.
- [ ] My Bookings page lists user's bookings with historical total price paid and status badge; Cancel button only available for cancellable bookings.
- [ ] Admin sees event management controls (Create, Edit, Delete, Add Seats); regular users do not.
- [ ] Clear loading states, empty states, and inline error/success feedback exist for all user flows.

---

## 6. Approved Decisions

All key architectural decisions have been formally approved:

| # | Topic | Approved Decision |
|---|---|---|
| 1 | **Event Deletion** | **Soft delete** (`deletedAt` timestamp) to preserve historical bookings. |
| 2 | **Event Date/Time Updates** | **Prevent changes** (`409 Conflict`) once **any** booking exists, including cancelled bookings. |
| 3 | **JWT Security Approach** | **Stateless 24-hour JWT** stored in `localStorage`. XSS token-exposure and admin-demotion-before-expiry limitations are explicitly documented as accepted trade-offs for this assessment (see SEC-02). |
| 4 | **Event Listing & Search Access** | **JWT-protected** for both `GET /api/events` and `GET /api/events/search`, matching the assessment PDF. |
| 5 | **Admin Cancellation Permissions** | **Booking owner only** — even admins cannot cancel another user's booking. |
| 6 | **Live Deployment** | **Deferred** — consider only after local implementation and verification are complete. |

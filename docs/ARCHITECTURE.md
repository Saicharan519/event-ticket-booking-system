# System Architecture — Event Ticket Booking System

## 1. High-Level Overview

A clean, modular monorepo with two decoupled applications backed by PostgreSQL:

```mermaid
flowchart LR
    User["Browser (React + Vite + Tailwind)"] -->|HTTPS / JSON + Bearer JWT| API["Express API (TypeScript)"]
    API -->|Prisma ORM + Atomic SQL Transactions| DB[("PostgreSQL 16")]
```

### Technology Stack
| Layer | Technology | Rationale |
|---|---|---|
| Backend Runtime & Language | Node.js (LTS) + TypeScript (strict mode) | Type safety across routes, services, and DB models |
| Backend Framework | Express | Lightweight, well-understood, straightforward TDD with Supertest |
| Validation | Zod | Runtime schema validation + inferred TS types |
| Database | PostgreSQL 16 (Docker Compose locally) | Real RDBMS with ACID transactions, row locks, `CHECK` constraints |
| ORM | Prisma | Type-safe queries, migrations, clean transaction support |
| Auth & Security | `jsonwebtoken`, `bcrypt`, `helmet`, `cors`, `express-rate-limit` | Industry-standard hardening |
| Frontend | React 18/19 + Vite + TypeScript + Tailwind CSS | Fast dev/build, responsive modern SPA |
| Routing & Data Fetching | React Router + TanStack Query (or lightweight custom API hooks) | Clean protected routes, cache invalidation after book/cancel/admin actions |
| Testing | Vitest + Supertest (backend), Vitest + React Testing Library (frontend), Playwright (selected E2E journeys) | Fast unit/integration/component tests plus focused browser E2E checks |

---

## 2. Repository Structure

```text
Event Ticket Booking System/
├── backend/
│   ├── prisma/
│   │   ├── schema.prisma
│   │   ├── migrations/
│   │   └── seed.ts
│   ├── src/
│   │   ├── config/
│   │   │   ├── env.ts              # Zod-validated env vars (fail fast)
│   │   │   └── prisma.ts           # PrismaClient singleton
│   │   ├── errors/
│   │   │   └── app-error.ts        # AppError hierarchy (400, 401, 403, 404, 409)
│   │   ├── middleware/
│   │   │   ├── auth.middleware.ts      # JWT verification -> req.user
│   │   │   ├── role.middleware.ts      # requireRole('ADMIN')
│   │   │   ├── validate.middleware.ts  # Zod body/query/params validator
│   │   │   ├── rate-limit.middleware.ts
│   │   │   └── error.middleware.ts     # Centralized error handler
│   │   ├── modules/
│   │   │   ├── auth/
│   │   │   │   ├── auth.schema.ts
│   │   │   │   ├── auth.service.ts
│   │   │   │   ├── auth.controller.ts
│   │   │   │   └── auth.routes.ts
│   │   │   ├── events/
│   │   │   │   ├── event.schema.ts
│   │   │   │   ├── event.service.ts
│   │   │   │   ├── event.controller.ts
│   │   │   │   └── event.routes.ts
│   │   │   └── bookings/
│   │   │       ├── booking.schema.ts
│   │   │       ├── booking.service.ts
│   │   │       ├── booking.controller.ts
│   │   │       └── booking.routes.ts
│   │   ├── app.ts                  # Express app factory (exported for Supertest)
│   │   └── server.ts               # HTTP server bootstrap
│   ├── tests/
│   │   ├── helpers/
│   │   │   ├── db.helper.ts        # Test DB truncate/reset utilities
│   │   │   └── auth.helper.ts      # Token/user fixtures
│   │   ├── unit/
│   │   └── integration/
│   ├── package.json
│   └── tsconfig.json
├── frontend/
│   ├── src/
│   │   ├── api/                    # Typed HTTP client & endpoint modules
│   │   │   ├── client.ts
│   │   │   ├── auth.api.ts
│   │   │   ├── events.api.ts
│   │   │   └── bookings.api.ts
│   │   ├── components/
│   │   │   ├── common/             # Button, Input, Modal, Badge, Spinner, EmptyState
│   │   │   ├── layout/             # Navbar, ProtectedRoute, AdminRoute
│   │   │   ├── events/             # EventCard, SearchFilterBar, BookTicketModal
│   │   │   └── bookings/           # BookingCard, CancelConfirmModal
│   │   ├── context/
│   │   │   └── AuthContext.tsx     # JWT & user state, login/register/logout
│   │   ├── pages/
│   │   │   ├── LoginPage.tsx
│   │   │   ├── RegisterPage.tsx
│   │   │   ├── EventsPage.tsx      # Dashboard + search/filter + Book modal
│   │   │   ├── MyBookingsPage.tsx  # User bookings + Cancel flow
│   │   │   └── AdminEventsPage.tsx # Create/Edit/Delete events & Add Seats
│   │   ├── types/
│   │   ├── App.tsx
│   │   └── main.tsx
│   ├── tests/
│   ├── package.json
│   └── vite.config.ts
├── e2e/                            # Playwright end-to-end tests (selected journeys)
│   ├── playwright.config.ts
│   └── tests/
├── docs/                           # Architecture & planning docs
├── prompts/                        # Raw, unedited AI session exports (required)
├── docker-compose.yml              # Local PostgreSQL (dev + test DB)
├── .env.example
└── README.md                       # Setup, screenshots, "My AI Usage"
```

---

## 3. Backend Layering & SOLID Design

Each module strictly separates responsibilities:

1. **Routes (`*.routes.ts`)**: Wire HTTP paths, middleware (`authenticate`, `requireRole`, `validate`), and controller handlers.
   - **Critical ordering**: `GET /api/events/search` is mounted **before** any `/:id` route so `"search"` is never matched as an event ID.
2. **Schemas (`*.schema.ts`)**: Single source of truth for request validation (body, params, query) via Zod.
3. **Controllers (`*.controller.ts`)**: Thin HTTP adapters — extract validated input & `req.user`, call service, format HTTP status + JSON response. Zero business logic or SQL.
4. **Services (`*.service.ts`)**: All business rules, transactional inventory logic, ownership checks, and `AppError` throws. Dependency-injectable (accepting `PrismaClient` / clock provider if helpful for unit tests) to follow DIP and ease testing.
5. **Central Error Middleware (`error.middleware.ts`)**: Maps `AppError`, `ZodError`, and known Prisma errors (`P2002` → `409`, `P2025` → `404`) to consistent JSON responses.

### Transactional Booking Flow

Uses `prisma.$transaction(async (tx) => { ... })` with parameterized `tx.$queryRaw` (never `$queryRawUnsafe`), PostgreSQL `::uuid` casting, and **`clock_timestamp()`** (not `NOW()`, which is frozen at transaction start):

```mermaid
sequenceDiagram
    participant C as Client
    participant API as Express API
    participant DB as PostgreSQL

    C->>API: POST /api/events/:id/book { tickets: 2 } + JWT
    API->>API: Verify JWT + validate tickets (strict int >= 1, else 400)
    API->>DB: BEGIN TRANSACTION
    API->>DB: tx.$queryRaw UPDATE events SET available_seats = available_seats - tickets, updated_at = clock_timestamp() WHERE id = :id::uuid AND available_seats >= tickets AND event_date > clock_timestamp() AND deleted_at IS NULL RETURNING id, price, available_seats
    alt 0 rows updated
        API->>DB: SELECT event_date, available_seats, deleted_at FROM events WHERE id = :id
        API->>DB: ROLLBACK
        API-->>C: 404 (not found/deleted) | 409 (past event) | 409 (insufficient seats)
    else 1 row updated
        API->>API: unitPrice = new Prisma.Decimal(row.price); totalPrice = unitPrice.mul(2)
        API->>DB: tx.booking.create({ userId, eventId, ticketCount: 2, unitPriceAtBooking, totalPrice, status: 'CONFIRMED' })
        API->>DB: COMMIT
        API-->>C: 201 Created (booking + updated availableSeats)
    end
```

### Transactional Cancellation Flow

Maintains canonical lock order (`events` → `bookings`) to prevent deadlocks, locks the parent `events` row first, and uses **`clock_timestamp()`** (evaluated *after* lock acquisition) so delayed transactions cannot cancel after the event starts:

```mermaid
sequenceDiagram
    participant C as Client
    participant API as Express API
    participant DB as PostgreSQL

    C->>API: POST /api/bookings/:id/cancel + JWT
    API->>API: Verify JWT + validate UUID
    API->>DB: BEGIN TRANSACTION
    API->>DB: Non-locking SELECT event_id FROM bookings WHERE id = :id
    alt Not found
        API->>DB: ROLLBACK
        API-->>C: 404 Not Found
    else Found
        API->>DB: SELECT id, event_date FROM events WHERE id = :eventId::uuid FOR UPDATE
        API->>DB: tx.$queryRaw UPDATE bookings b SET status = 'CANCELLED', cancelled_at = clock_timestamp(), updated_at = clock_timestamp() FROM events e WHERE b.id = :id::uuid AND b.event_id = e.id AND b.user_id = :userId::uuid AND b.status = 'CONFIRMED' AND e.event_date > clock_timestamp() RETURNING b.id, b.event_id, b.ticket_count
        alt 0 rows updated
            API->>DB: SELECT booking + event.event_date WHERE id = :id
            API->>DB: ROLLBACK
            API-->>C: 404 (not found) | 403 (not owner) | 409 (event started or already cancelled)
        else 1 row updated
            API->>DB: tx.event.update({ where: { id: event_id }, data: { availableSeats: { increment: ticket_count } } })
            API->>DB: COMMIT
            API-->>C: 200 OK (cancelled booking)
        end
    end
```

### Event Update & Inventory Safety Flow
- `PUT /api/events/:id` rejects any payload containing `availableSeats` (`400 Bad Request`). Inventory increases happen exclusively via `POST /api/events/:id/add-seats`.
- If `PUT /api/events/:id` includes `eventDate`, the service opens a transaction, locks the event row (`SELECT id FROM events WHERE id = ${eventId}::uuid AND deleted_at IS NULL FOR UPDATE`), counts **all** existing bookings for that event (including cancelled bookings), and rejects changes to `eventDate` with `409 Conflict` if any booking exists.
- `POST /api/events/:id/add-seats` executes an atomic `UPDATE events SET available_seats = available_seats + ${seats}, updated_at = clock_timestamp() WHERE id = ${eventId}::uuid AND deleted_at IS NULL AND event_date > clock_timestamp() RETURNING id, event_code, available_seats` inside `prisma.$transaction`, returning `404` if missing/deleted and `409` if the event has already started.

---

## 4. Frontend Architecture

### Routes & Access Control
| Path | Page | Access |
|---|---|---|
| `/login` | `LoginPage` | Public (redirects to `/events` if authenticated) |
| `/register` | `RegisterPage` | Public (redirects to `/events` if authenticated) |
| `/` | Redirect → `/events` (if authed) or `/login` | Public |
| `/events` | `EventsPage` | Protected (`USER`, `ADMIN`) |
| `/my-bookings` | `MyBookingsPage` | Protected (`USER`, `ADMIN`) |
| `/admin/events` | `AdminEventsPage` | Protected (`ADMIN` only; non-admins redirected/shown 403 view) |

### Key UX & State Decisions
- **AuthContext**: Holds `{ user, token, isAuthenticated, isAdmin, login, register, logout }`. Reads stateless 24-hour JWT token from `localStorage` on mount; if any API call returns `401`, automatically clears session and redirects to `/login`. *(Accepted assessment trade-offs: `localStorage` exposes the token to XSS if JS execution is achieved, and stateless JWTs retain their `role` claim until expiry if an admin is demoted in the DB.)*
- **API Client (`src/api/client.ts`)**: Single `fetch` wrapper attaching `Authorization: Bearer <token>`, parsing typed errors, and handling `401` globally.
- **Event Discovery (`EventsPage`)**:
  - Clean card grid (1 col mobile, 2 cols tablet, 3 cols desktop) with category badges, formatted local date/time, price (`$XX.XX`), and seat availability indicator (e.g., green / amber "Low seats" / red "Sold Out").
  - `SearchFilterBar` with debounced text search (`name` / `venue`), category dropdown, date range pickers, price range inputs, and "Clear Filters" button.
  - Clicking **Book** opens `BookTicketModal` with quantity stepper (bounded `1..availableSeats`), live total price preview, and clear inline validation/error banner if a race condition occurs.
  - **Book** button is disabled (with tooltip/label) when `availableSeats === 0` ("Sold Out") or `eventDate <= now` ("Event Started").
- **My Bookings (`MyBookingsPage`)**:
  - Lists bookings newest first, showing event title/code/venue/date, tickets booked, **unit price at booking**, **total price paid**, booked timestamp, and status pill (`CONFIRMED` / `CANCELLED`).
  - **Cancel** button appears/is enabled only when `status === 'CONFIRMED'` and `eventDate > now`. Clicking opens a confirmation modal before sending `POST /api/bookings/:id/cancel`.
- **Admin Dashboard (`AdminEventsPage`)**:
  - Responsive table/card management view with actions: **+ Create Event**, **Edit**, **Add Seats**, **Delete**.
  - Reusable modal forms with inline validation and clear API error display (e.g., duplicate `eventCode`, `409` when trying to edit `eventDate` on an event with bookings, `409` when trying to add seats to a past event).
  - Edit form intentionally omits `availableSeats`; inventory increases use the dedicated **Add Seats** modal.
  - Destructive delete requires confirmation.

# TDD Implementation Roadmap — Event Ticket Booking System

Process constraint from the Incubyte assessment:
- **Red → Green → Refactor** commit history is mandatory, especially for backend logic.
- Every AI-assisted commit must include two blank lines followed by the co-authorship trailer recording the **actual AI tool identity** used:
  `Co-authored-by: <Actual AI Tool Name> <<noreply email>>`
  (Do not use generic or invented tool names/placeholders.)
- Complete, raw, unedited AI chat sessions must be saved in `prompts/` (never summarized or rewritten; redact credentials/PII/local paths only).

---

## Phase 0 — Repository & Infrastructure Setup
1. Initialize fresh Git repository (`git init`) with `.gitignore` and commit initial planning docs (`docs/`).
2. Add `docker-compose.yml` running PostgreSQL 16 (separate dev and test databases, or isolated test schema).
3. Scaffold `backend/` (TypeScript strict mode, Express, Prisma, Zod, Vitest, Supertest, ESLint/Prettier) and `.env.example`.
4. Create `prisma/schema.prisma`, initial migration **including custom SQL `CHECK` constraints**, and idempotent `prisma/seed.ts`.
5. Configure backend test harness (`backend/vitest.config.ts` with `fileParallelism: false`, `tests/helpers/db.helper.ts` with parsed URL host/port/db-name safety guard against truncating dev data, `tests/helpers/auth.helper.ts`) and verify `GET /api/health`.

**Milestone commit:** `chore: scaffold backend, database schema, and test harness`

---

## Phase 1 — Auth Module (TDD: Red → Green → Refactor)
1. **RED**: Write failing unit & integration tests for:
   - `POST /api/auth/register` (valid signup, duplicate email case-insensitive → `409`, invalid inputs → `400`, ignoring `role: "ADMIN"` → always `USER`, password never returned).
   - `POST /api/auth/login` (valid → `200` + JWT, wrong password → `401`, unknown email → `401` same message).
   - `auth.middleware` & `role.middleware` (missing token, malformed token, expired token, non-admin accessing admin route → `403`).
2. **GREEN**: Implement `AppError`, `error.middleware`, `validate.middleware`, `auth.middleware`, `role.middleware`, `auth.schema`, `auth.service`, `auth.controller`, `auth.routes`.
3. **REFACTOR**: Extract shared JWT helpers, verify password cost/timing safety, add rate limiting on auth routes.

**Commits:** `test(auth): ...` (Red) → `feat(auth): ...` (Green) → `refactor(auth): ...` (Refactor)

---

## Phase 2 — Events Module (TDD: Red → Green → Refactor)
1. **RED**: Write failing tests for:
   - `POST /api/events` (admin succeeds `201`, user gets `403`, unauth gets `401`, duplicate `eventCode` → `409`, invalid category/price/seats/date → `400`).
   - `GET /api/events` (returns only upcoming non-deleted events sorted by `eventDate ASC`; excludes past & soft-deleted events).
   - `GET /api/events/search` (route precedence over `/:id`; excludes past and soft-deleted events consistently with `GET /api/events`; filter by `name`, `venue`, `category` allowlist, `startDate`/`endDate`, `minPrice`/`maxPrice`, combinations; invalid ranges or unknown category → `400`).
   - `PUT /api/events/:id` (admin updates non-inventory fields, keeping own `eventCode` succeeds, colliding with another event's code → `409`, supplying `availableSeats` → `400`, changing `eventDate` after **any** booking exists—including cancelled bookings—→ `409`, non-existent/deleted → `404`, non-admin → `403`).
   - `DELETE /api/events/:id` (soft-deletes, hidden from list/search, non-admin → `403`, missing → `404`, preserves historical bookings).
   - `POST /api/events/:id/add-seats` (admin adds positive int seats on upcoming event, rejects `0`/`-1`/`2.5`/strings → `400`, rejects past/started event → `409`, non-admin → `403`, concurrent `add-seats` consistency).
2. **GREEN**: Implement `event.schema`, `event.service`, `event.controller`, `event.routes` (mounting `/search` before `/:id`).
3. **REFACTOR**: Extract shared query filter builder and Prisma error mapper (`P2002` → `409`, `P2025` → `404`).

**Commits:** `test(events): ...` → `feat(events): ...` → `refactor(events): ...`

---

## Phase 3 — Bookings & Concurrency Module (TDD: Red → Green → Refactor)
1. **RED**: Write failing tests for:
   - `POST /api/events/:id/book`:
     - Happy path decrements `availableSeats`, creates `CONFIRMED` booking with `unitPriceAtBooking` and exact `Decimal` `totalPrice`.
     - **Price history test**: Updating `event.price` after booking leaves old booking's `unitPriceAtBooking` and `totalPrice` unchanged.
     - Invalid ticket counts (`0`, `-2`, `1.5`, `"2"`, `null`) rejected with `400 Bad Request`; valid integers `> availableSeats` rejected with `409 Conflict`; seats unchanged in both cases.
     - Past event (`eventDate <= NOW()`) rejected with `409 Conflict`; seats unchanged.
     - Soft-deleted event rejected (`404`).
     - **Concurrency test**: Fire 10 simultaneous `Promise.all` requests for `1` seat when `availableSeats = 3` → exactly `3` succeed (`201`), `7` fail (`409`), final `availableSeats === 0` (never negative).
   - `GET /api/bookings/me`:
     - Returns only logged-in user's bookings, newest first, including historical price fields and event info (even if soft-deleted).
   - `POST /api/bookings/:id/cancel`:
     - Owner cancels before `eventDate` → status `CANCELLED`, `cancelledAt` set, seats restored.
     - Other user tries to cancel → `403`, seats unchanged.
     - Cancel after `eventDate` → `409`, seats unchanged.
     - Double cancellation (sequential & **concurrent `Promise.all`**) → exactly 1 succeeds, second returns `409`, seats restored **only once**.
     - Delayed/boundary cancellation using `clock_timestamp()` (not `NOW()`) → rejected with `409` if event starts before SQL update executes.
     - Admin attempting to cancel another user's booking → `403`, seats unchanged.
2. **GREEN**: Implement `booking.schema`, `booking.service` (parameterized `tx.$queryRaw` with `clock_timestamp()` and canonical `events` → `bookings` lock order inside `prisma.$transaction`), `booking.controller`, `booking.routes`.
3. **REFACTOR**: Verify clean separation of transaction logic, error mapping, and response DTO formatting.

**Commits:** `test(bookings): ...` → `feat(bookings): ...` → `refactor(bookings): ...`

---

## Phase 4 — Frontend Foundation & Auth (TDD)
1. Scaffold `frontend/` with Vite + React + TypeScript + Tailwind CSS + React Router + Vitest (`frontend/vitest.config.ts` with parallel test execution enabled) + React Testing Library.
2. Build design system primitives (`Button`, `Input`, `Modal`, `Badge`, `Spinner`, `EmptyState`, `Navbar`).
3. **RED → GREEN → REFACTOR**:
   - `AuthContext` + `api/client.ts` (token persistence, `401` auto-logout, typed errors).
   - `LoginPage` and `RegisterPage` with validation and error feedback.
   - `ProtectedRoute` and `AdminRoute`.

---

## Phase 5 — Frontend Event Discovery & Booking Flow (TDD)
1. **RED → GREEN → REFACTOR**:
   - `EventCard` (shows details, sold-out/started disabled state).
   - `SearchFilterBar` (name, venue, category, date range, price range, clear button).
   - `BookTicketModal` (quantity stepper, live total price preview, conflict error handling + refetch).
   - `EventsPage` wiring everything together cleanly with loading & empty states.

---

## Phase 6 — Frontend My Bookings & Admin UI (TDD)
1. **RED → GREEN → REFACTOR**:
   - `MyBookingsPage` (shows historical price paid, status badge, conditional **Cancel** button + confirmation modal).
   - `AdminEventsPage` (table/cards with Create, Edit, Add Seats, Delete flows and confirmation modal).
2. Polish responsiveness (mobile, tablet, desktop), accessibility (labels, keyboard modals, focus states), and visual hierarchy.

---

## Phase 7 — End-to-End Tests (Playwright)
1. Configure Playwright separately in `e2e/` (`playwright.config.ts`) running against the running backend, frontend, and test PostgreSQL database.
2. Implement focused end-to-end journeys (without duplicating unit/integration tests):
   - User registration and login.
   - Event discovery and searching.
   - Successful ticket booking.
   - Booking failure when tickets are sold out.
   - Booking cancellation.
   - Admin event creation and management.
3. Verify Playwright suite passes cleanly and save trace/report artifacts on failure.

---

## Phase 8 — Verification, Documentation & Submission Deliverables
1. Run full backend (sequential), frontend (parallel), and Playwright E2E test suites; generate saved test report (`docs/test-report/` or `reports/test-report.json`).
2. Run typecheck (`tsc --noEmit`), lint, and production builds for both backend and frontend.
3. Capture screenshots of all major frontend pages (Login, Register, Events Dashboard + Search, Book Modal, My Bookings, Admin Dashboard).
4. Write comprehensive `README.md` including:
   - Project overview & architecture summary
   - Local setup & run instructions (backend, Postgres, frontend, unit/integration/E2E tests, seed credentials)
   - Screenshots
   - Mandatory **"My AI Usage"** section
5. Verify raw AI chat exports are placed in `prompts/` (unedited, unsummarised; credentials/PII/local paths redacted only).
6. Final Git bundle check (`git bundle create <full-name>.bundle --all` && `git bundle verify <full-name>.bundle`) or public GitHub push.
7. *(Deferred optional step)*: Consider live deployment only after local implementation and verification are complete.

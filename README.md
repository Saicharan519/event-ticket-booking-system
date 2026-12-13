# EventPass — Event Ticket Booking System

EventPass is a full-stack event discovery and ticket booking application built for the Incubyte Event Ticket Booking System assessment. Customers can discover Indian events, book a requested ticket quantity, review their booking history, and cancel eligible bookings. Administrators manage events and inventory.

**Repository:** [github.com/Saicharan519/event-ticket-booking-system](https://github.com/Saicharan519/event-ticket-booking-system)
**Assessment:** Incubyte Technical Assessment — TDD Kata: Event Ticket Booking System
**Payments:** Payment gateway integration is not implemented; bookings are recorded as confirmed by the assessment booking flow.

## Features

### Customer

- Public landing page and registration/sign-in with JWT authentication.
- Search and filter upcoming events by name, city, category, venue, date, and price.
- Event details with an interactive **ticket quantity preview**. The assessment provides aggregate available-seat counts, not assigned venue seats; the preview selects a ticket count and does not allocate specific seat numbers.
- Booking confirmation with INR pricing and an immutable price snapshot.
- Booking history and owner-only cancellation before event start.

### Administrator

- Role-protected event management dashboard.
- Create and update events, soft-delete events, and add inventory.
- Update requests cannot overwrite available inventory; inventory changes use a separate endpoint.
- Event codes are trimmed and uppercased at the API boundary, uniquely constrained in PostgreSQL, and duplicate attempts return a clear `409 Conflict` response.

### Booking safeguards

- Ticket counts must be whole numbers of at least one.
- Booking uses an atomic conditional database update to prevent overselling and rejects events that have started.
- Each booking stores the user, event, count, unit price at booking, total, booking time, and status.
- Cancellation checks booking ownership, status, and event time, then changes the status and restores inventory in one transaction.

## Screenshots

These screenshots show the local development application. Demo event data is loaded by the seed script.

### Landing page

![EventPass landing page](docs/screenshots/01-landing.png)

### Sign in

![EventPass sign in page](docs/screenshots/02-login.png)

### Event discovery

![EventPass event discovery page](docs/screenshots/03-events.png)

### Event details and ticket quantity preview

![EventPass event details with a ticket quantity selector](docs/screenshots/04-event-details.png)

### My bookings

![EventPass bookings page](docs/screenshots/05-my-bookings.png)

### Admin event management

![EventPass admin page](docs/screenshots/06-admin-events.png)

### Mobile event discovery

![EventPass mobile event discovery](docs/screenshots/07-events-mobile.png)

## Technology

| Area | Stack |
|---|---|
| Frontend | React 18, TypeScript, Vite, React Router, Tailwind CSS, Framer Motion |
| Backend | Node.js, TypeScript, Express, Zod |
| Database | PostgreSQL 16, Prisma 6 |
| Testing | Vitest, Supertest, React Testing Library, Playwright |

## Run locally

### Requirements

- Node.js 20 or later and npm
- Docker Desktop with Docker Compose

### 1. Start the databases

From the repository root:

```bash
docker compose up -d
```

This starts PostgreSQL for development on port `5433` and an isolated test database on port `5434`.

### 2. Configure backend environment

Copy `.env.example` to `backend/.env`, then replace the placeholder database passwords, JWT secret, and seed account passwords. Keep `.env` out of Git.

```bash
cp .env.example backend/.env
```

On Windows PowerShell, use `Copy-Item .env.example backend/.env`.

### 3. Install, migrate, seed, and start the API

```bash
cd backend
npm install
npx prisma generate
npx prisma migrate deploy
npm run prisma:seed
npm run dev
```

The API runs at `http://localhost:4000`. The seed script creates the configured admin account and ten upcoming demo events with locally bundled event photos. Configure admin credentials with `SEED_ADMIN_EMAIL` and `SEED_ADMIN_PASSWORD` in `backend/.env`.

### 4. Start the frontend

In a second terminal:

```bash
cd frontend
npm install
npm run dev
```

Open `http://localhost:5173`. The frontend API client defaults to `http://localhost:4000/api`.

## Run checks

### Frontend

```bash
cd frontend
npm run typecheck
npm run build
npm test
```

### Backend integration tests and coverage

Start the test database with Docker and apply migrations to it before the first run (or after its temporary volume has been recreated):

```bash
cd backend
# Point this one migration command at the test database, not the dev database.
DATABASE_URL="postgresql://postgres:test_local_password@localhost:5434/event_booking_test?schema=public" npx prisma migrate deploy
npm run test:coverage
```

In PowerShell, set `$env:DATABASE_URL` to the same test connection string, run `npx prisma migrate deploy`, then remove the temporary variable with `Remove-Item Env:DATABASE_URL` before running `npm run test:coverage`. Configure `backend/.env.test` with `NODE_ENV=test`, the development `DATABASE_URL`, and a distinct `DATABASE_URL_TEST` ending in `_test`. The test setup checks that the two database URLs do not point to the same database.

### Playwright end-to-end tests

With the backend and frontend running and the configured admin account seeded:

```bash
cd e2e
npm install
npx playwright install chromium
npm run test:e2e
```

The browser suite covers admin event management, registration and login, event search, sold-out inventory, booking, and cancellation with inventory restoration.

## Assessment and project documentation

- [Requirements analysis](docs/REQUIREMENTS.md)
- [Architecture](docs/ARCHITECTURE.md)
- [Database design](docs/DATABASE_DESIGN.md)
- [API specification](docs/API_SPECIFICATION.md)
- [Implementation plan](docs/IMPLEMENTATION_PLAN.md)
- [Test strategy](docs/TEST_STRATEGY.md)
- [Latest test report](docs/TEST_REPORT.md)
- [Event photo credits](docs/IMAGE_CREDITS.md)
- [AI session inventory](prompts/README.md)

## Verification

Latest checks rerun on 2026-12-13 after the event-description and ticket-quantity-selector changes: backend integration tests `46/46`, frontend component tests `14/14`, Playwright journeys `6/6`, frontend typecheck and production build passed, and backend production build passed. Backend coverage was 93.39% for statements/lines, 79.39% for branches, and 98.18% for functions. See [docs/TEST_REPORT.md](docs/TEST_REPORT.md) for the commands and details.

## My AI Usage

### Tools used

- **Antigravity:** Used during the initial project work for requirements discussions, implementation, testing, and frontend design iterations. The raw Antigravity transcript supplied with the project is preserved in `prompts/antigravity-session-transcript.jsonl`.
- **OpenAI Codex:** Used for project discussions and requirement clarification, repository review, frontend improvements, event photography and seed-data updates, test cleanup, and documentation revisions.

### How AI was used

AI assistance supported requirement analysis and planning, backend scaffolding and test-first implementation, frontend development and redesign, debugging, and documentation. The backend Git history includes test-focused commits followed by implementation commits for authentication, events, and booking behavior. AI suggestions were reviewed against the assessment, source code, database behavior, and test results.

### Reflection

AI accelerated repetitive implementation and helped explore alternative designs and test cases. It did not remove the need to verify the results: database constraints and concurrency behavior needed integration tests, UI changes needed browser inspection, and generated explanations or documentation needed checking against the actual repository. The project owner made the final decisions about the requirements, design direction, and which changes to keep.

### Attribution and session records

The supplied raw Antigravity transcript is included in `prompts/antigravity-session-transcript.jsonl`. A complete copy of the Codex project conversation available in this workspace is included at `prompts/codex-session-transcript.jsonl`; permitted redactions were applied to credentials, personal information, and local paths. Add any other Codex conversations used for this assessment before submission. The existing Git history uses `Antigravity <antigravity@local.invalid>` on most commits; that placeholder address may not be accepted as a GitHub co-author, and commit `98cfab8` has no co-author trailer. Review and correct historical attribution against the assessment's requirements before submission. Do not assume a trailer is valid merely because one appears in a commit message.

## Repository layout

```text
backend/       Express API, Prisma schema/migrations, seed data, integration tests
frontend/      React application, local event photos, component tests
e2e/           Playwright user-journey tests
docs/          Assessment analysis, technical documentation, screenshots, test report
prompts/       Available AI session transcript and inventory
```

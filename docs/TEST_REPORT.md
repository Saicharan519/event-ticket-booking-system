# EventPass Test Report

**Run date:** 2026-12-13
**Environment:** Windows, Node.js, PostgreSQL 16 in Docker, Chromium through Playwright

## Results

| Check | Command | Result |
|---|---|---|
| Frontend TypeScript | `cd frontend && npm run typecheck` | Passed; no TypeScript errors |
| Frontend production build | `cd frontend && npm run build` | Passed; 2,718 modules transformed |
| Frontend component tests | `cd frontend && npm test` | Passed; 14/14 tests in 3 files |
| Backend production build | `cd backend && npm run build` | Passed; TypeScript compilation succeeded |
| Backend integration and concurrency tests | `cd backend && npm run test:coverage` | Passed; 46/46 tests in 4 files |
| Backend coverage | v8 coverage from the command above | 93.39% statements/lines, 79.39% branches, 98.18% functions |
| Playwright end-to-end tests | `cd e2e && npm run test:e2e` | Passed; 6/6 Chromium journeys |

## Coverage of important behavior

The backend integration suite uses PostgreSQL and verifies:

- Authentication, password hashing, JWT behavior, and role-based access control.
- Unique event-code conflicts on create and update, input normalization, validation, search, and soft deletion.
- Whole-number ticket validation, insufficient inventory, past-event rejection, and unchanged inventory on rejected requests.
- Booking price snapshots and history that is not changed by later event price updates.
- Owner-only cancellation before an event starts, rejection of repeated/late cancellation, and exact inventory restoration.
- Concurrent booking and cancellation cases that guard against overselling, double restoration, and deadlocks.

The frontend component suite covers authentication and route protection, event search and carousel navigation, booking totals and confirmation, booking history/cancellation, and admin inventory flows.

The Playwright suite covers six user journeys: admin event management; registration and login; event search; sold-out handling; a successful booking; and cancellation with inventory restoration and test-event cleanup.

All three test suites were rerun after the event-description and ticket-quantity-selector changes. The customer-facing availability wording assertions were updated to match the ticket-count interface; all suites passed on the rerun.

## Test harness notes

- `frontend/tests/setup.tsx` provides a small `IntersectionObserver` mock for jsdom, which does not implement that browser API.
- Standalone page tests mount `ToastProvider` where the page uses application notifications.
- Frontend assertions wait for carousel transitions and use the current copy and responsive admin markup.
- The `TicketCard` component forwards its ref to the animated article so it works correctly with Framer Motion's `AnimatePresence`.
- Playwright selectors target the exact password input and desktop table rows where responsive desktop/mobile versions duplicate visible content in the DOM.

## Reproduction

See the root [README](../README.md) for database setup and commands. Backend tests require the isolated `event_booking_test` database on port `5434`; do not point the test URL at the development database. Playwright requires the backend, frontend, seeded admin credentials, and Chromium.

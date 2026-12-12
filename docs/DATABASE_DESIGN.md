# Database Design — Event Ticket Booking System

Database: **PostgreSQL 16**  
ORM: **Prisma 6+**  
Monetary precision: `NUMERIC(10, 2)` / Prisma `Decimal` (never IEEE-754 floats)  
Timestamps: `TIMESTAMPTZ` stored in UTC

---

## 1. Entity-Relationship Diagram

```mermaid
erDiagram
    USERS ||--o{ BOOKINGS : "places"
    EVENTS ||--o{ BOOKINGS : "has"

    USERS {
        uuid id PK
        varchar name
        varchar email UK "lowercased"
        varchar password_hash
        enum role "USER | ADMIN"
        timestamptz created_at
        timestamptz updated_at
    }

    EVENTS {
        uuid id PK
        varchar event_code UK "trimmed, uppercase"
        varchar name
        varchar venue
        enum category "CONCERT | CONFERENCE | SPORTS | THEATRE | OTHER"
        timestamptz event_date "UTC"
        numeric price "NUMERIC(10,2), >= 0"
        integer available_seats ">= 0"
        timestamptz deleted_at "nullable (soft delete)"
        timestamptz created_at
        timestamptz updated_at
    }

    BOOKINGS {
        uuid id PK
        uuid user_id FK "RESTRICT on delete"
        uuid event_id FK "RESTRICT on delete"
        integer ticket_count ">= 1"
        numeric unit_price_at_booking "snapshot of event.price"
        numeric total_price "unit_price_at_booking * ticket_count"
        enum status "CONFIRMED | CANCELLED"
        timestamptz booked_at
        timestamptz cancelled_at "nullable"
        timestamptz updated_at
    }
```

---

## 2. Table Definitions & Constraints

### 2.1 `users`
| Column | Type | Constraints | Notes |
|---|---|---|---|
| `id` | `UUID` | `PRIMARY KEY`, default `gen_random_uuid()` | Non-enumerable ID |
| `name` | `VARCHAR(120)` | `NOT NULL` | Display name |
| `email` | `VARCHAR(255)` | `NOT NULL`, `UNIQUE` | Normalized to lowercase + trimmed |
| `password_hash` | `VARCHAR(255)` | `NOT NULL` | `bcrypt` hash (cost 12) |
| `role` | `Role` enum | `NOT NULL`, default `'USER'` | `'USER'` or `'ADMIN'` |
| `created_at` | `TIMESTAMPTZ` | `NOT NULL`, default `NOW()` | |
| `updated_at` | `TIMESTAMPTZ` | `NOT NULL` | Managed by Prisma `@updatedAt` |

### 2.2 `events`
| Column | Type | Constraints | Notes |
|---|---|---|---|
| `id` | `UUID` | `PRIMARY KEY`, default `gen_random_uuid()` | |
| `event_code` | `VARCHAR(50)` | `NOT NULL`, `UNIQUE` | Normalized uppercase; enforces BR-01 |
| `name` | `VARCHAR(200)` | `NOT NULL` | |
| `venue` | `VARCHAR(200)` | `NOT NULL` | |
| `category` | `EventCategory` enum | `NOT NULL` | Enum allowlist: `CONCERT`, `CONFERENCE`, `SPORTS`, `THEATRE`, `OTHER` |
| `event_date` | `TIMESTAMPTZ` | `NOT NULL` | Stored in UTC; checked against `NOW()` |
| `price` | `NUMERIC(10,2)` | `NOT NULL`, `CHECK (price >= 0)` | Current ticket price |
| `available_seats` | `INTEGER` | `NOT NULL`, `CHECK (available_seats >= 0)` | Remaining bookable seats (no separate max-capacity column) |
| `deleted_at` | `TIMESTAMPTZ` | `NULL` | Soft delete marker (preserves booking history) |
| `created_at` | `TIMESTAMPTZ` | `NOT NULL`, default `NOW()` | |
| `updated_at` | `TIMESTAMPTZ` | `NOT NULL` | |

**Indexes on `events`**:
- `UNIQUE (event_code)` — fast duplicate check & enforces BR-01
- `INDEX (deleted_at, event_date)` — accelerates `GET /api/events` (upcoming, active events)
- `INDEX (category)` — accelerates category filter
- `INDEX (price)` — accelerates price range filter

### 2.3 `bookings`
| Column | Type | Constraints | Notes |
|---|---|---|---|
| `id` | `UUID` | `PRIMARY KEY`, default `gen_random_uuid()` | |
| `user_id` | `UUID` | `NOT NULL`, `FK → users(id) ON DELETE RESTRICT` | Booking owner |
| `event_id` | `UUID` | `NOT NULL`, `FK → events(id) ON DELETE RESTRICT` | Event booked |
| `ticket_count` | `INTEGER` | `NOT NULL`, `CHECK (ticket_count >= 1)` | Number of tickets |
| `unit_price_at_booking` | `NUMERIC(10,2)` | `NOT NULL`, `CHECK (unit_price_at_booking >= 0)` | Preserves exact unit price at booking time |
| `total_price` | `NUMERIC(10,2)` | `NOT NULL`, `CHECK (total_price >= 0)` | `unit_price_at_booking * ticket_count` |
| `status` | `BookingStatus` enum | `NOT NULL`, default `'CONFIRMED'` | `'CONFIRMED'` or `'CANCELLED'` |
| `booked_at` | `TIMESTAMPTZ` | `NOT NULL`, default `NOW()` | Booking creation timestamp |
| `cancelled_at` | `TIMESTAMPTZ` | `NULL` | Set when cancelled |
| `updated_at` | `TIMESTAMPTZ` | `NOT NULL` | |

**Indexes on `bookings`**:
- `INDEX (user_id, booked_at DESC)` — accelerates `GET /api/bookings/me`
- `INDEX (event_id, status)` — accelerates admin/event booking checks

---

## 3. Proposed Prisma Schema (`prisma/schema.prisma`)

```prisma
generator client {
  provider = "prisma-client-js"
}

datasource db {
  provider = "postgresql"
  url      = env("DATABASE_URL")
}

enum Role {
  USER
  ADMIN
}

enum BookingStatus {
  CONFIRMED
  CANCELLED
}

enum EventCategory {
  CONCERT
  CONFERENCE
  SPORTS
  THEATRE
  OTHER
}

model User {
  id           String    @id @default(uuid()) @db.Uuid
  name         String    @db.VarChar(120)
  email        String    @unique @db.VarChar(255)
  passwordHash String    @map("password_hash") @db.VarChar(255)
  role         Role      @default(USER)
  createdAt    DateTime  @default(now()) @map("created_at") @db.Timestamptz(6)
  updatedAt    DateTime  @updatedAt @map("updated_at") @db.Timestamptz(6)

  bookings Booking[]

  @@map("users")
}

model Event {
  id             String    @id @default(uuid()) @db.Uuid
  eventCode      String    @unique @map("event_code") @db.VarChar(50)
  name           String    @db.VarChar(200)
  venue          String    @db.VarChar(200)
  category       EventCategory
  eventDate      DateTime  @map("event_date") @db.Timestamptz(6)
  price          Decimal   @db.Decimal(10, 2)
  availableSeats Int       @map("available_seats")
  deletedAt      DateTime? @map("deleted_at") @db.Timestamptz(6)
  createdAt      DateTime  @default(now()) @map("created_at") @db.Timestamptz(6)
  updatedAt      DateTime  @updatedAt @map("updated_at") @db.Timestamptz(6)

  bookings Booking[]

  @@index([deletedAt, eventDate])
  @@index([category])
  @@index([price])
  @@map("events")
}

model Booking {
  id                 String        @id @default(uuid()) @db.Uuid
  userId             String        @map("user_id") @db.Uuid
  eventId            String        @map("event_id") @db.Uuid
  ticketCount        Int           @map("ticket_count")
  unitPriceAtBooking Decimal       @map("unit_price_at_booking") @db.Decimal(10, 2)
  totalPrice         Decimal       @map("total_price") @db.Decimal(10, 2)
  status             BookingStatus @default(CONFIRMED)
  bookedAt           DateTime      @default(now()) @map("booked_at") @db.Timestamptz(6)
  cancelledAt        DateTime?     @map("cancelled_at") @db.Timestamptz(6)
  updatedAt          DateTime      @updatedAt @map("updated_at") @db.Timestamptz(6)

  user  User  @relation(fields: [userId], references: [id], onDelete: Restrict)
  event Event @relation(fields: [eventId], references: [id], onDelete: Restrict)

  @@index([userId, bookedAt(sort: Desc)])
  @@index([eventId, status])
  @@map("bookings")
}
```

### Additional SQL Constraints (in initial migration)
Prisma schema does not emit `CHECK` constraints directly, so we will append these to the generated SQL migration:

```sql
ALTER TABLE events
  ADD CONSTRAINT chk_events_price_non_negative CHECK (price >= 0),
  ADD CONSTRAINT chk_events_available_seats_non_negative CHECK (available_seats >= 0);

ALTER TABLE bookings
  ADD CONSTRAINT chk_bookings_ticket_count_positive CHECK (ticket_count >= 1),
  ADD CONSTRAINT chk_bookings_unit_price_non_negative CHECK (unit_price_at_booking >= 0),
  ADD CONSTRAINT chk_bookings_total_price_non_negative CHECK (total_price >= 0);
```

---

## 4. Key Design Decisions & Rationale

1. **Price History Preservation (`unit_price_at_booking` + `total_price`)**
   - Storing both the unit price snapshot and computed total price at booking time guarantees historical financial accuracy even if an admin later updates `events.price`.
2. **Soft Delete on Events (`deleted_at`)**
   - Setting `deleted_at = NOW()` hides the event from `GET /api/events` and `GET /api/events/search` and blocks new bookings, while preserving foreign-key integrity and letting users still view past/cancelled bookings referencing that event.
   - Alternative (for approval): return `409 Conflict` when trying to delete an event that has upcoming confirmed bookings.
3. **Hard vs Soft Deletion of `event_code`**
   - Because `event_code` has a full `UNIQUE` constraint, even a soft-deleted event's code remains reserved, matching BR-01 (*"No two events may share an event code"*).
4. **Concurrency Safety, Lock Ordering & `clock_timestamp()`**
   - **Why `clock_timestamp()` instead of `NOW()`**: In PostgreSQL, `NOW()` returns the timestamp of the *start of the transaction* and remains frozen for the entire transaction. If a transaction begins just before `event_date` and is delayed (e.g., lock wait or GC pause) until after `event_date`, `NOW()` would wrongly treat the event as still upcoming. All time-sensitive SQL guards therefore use **`clock_timestamp()`**, which evaluates the real wall-clock time at statement execution.
   - **Canonical lock ordering (`events` → `bookings`)**: Every transaction that modifies both tables locks the `events` row first, preventing AB-BA deadlocks under high concurrency.
   - **Booking**: Inside `prisma.$transaction(async (tx) => { ... })`, execute a parameterized `tx.$queryRaw` tagged template literal (never `$queryRawUnsafe`):
     ```ts
     const updated = await tx.$queryRaw<
       Array<{ id: string; price: Prisma.Decimal; available_seats: number }>
     >`
       UPDATE events
       SET available_seats = available_seats - ${tickets}, updated_at = clock_timestamp()
       WHERE id = ${eventId}::uuid
         AND available_seats >= ${tickets}
         AND event_date > clock_timestamp()
         AND deleted_at IS NULL
       RETURNING id, price, available_seats
     `;
     ```
     If `updated.length === 0`, query the event row to distinguish `404 Not Found` (missing/deleted) from `409 Conflict` (past event or insufficient seats). If 1 row is returned, wrap `new Prisma.Decimal(updated[0].price)` for exact arithmetic, compute `totalPrice = unitPrice.mul(tickets)`, and insert the `Booking` row via `tx.booking.create(...)` within the same transaction.
   - **Cancellation**: Inside `prisma.$transaction(async (tx) => { ... })`:
     1. Read the booking's `eventId` (non-locking `tx.booking.findUnique({ where: { id: bookingId }, select: { eventId: true } })`). If not found, throw `404 Not Found`.
     2. Lock the parent event row first (`SELECT id, event_date FROM events WHERE id = ${eventId}::uuid FOR UPDATE`) to maintain `events` → `bookings` lock ordering and serialize against concurrent `PUT`/`book`/`cancel` operations on that event.
     3. Atomically verify ownership, `CONFIRMED` status, and `clock_timestamp()` execution-time check:
     ```ts
     const cancelled = await tx.$queryRaw<
       Array<{ id: string; event_id: string; ticket_count: number }>
     >`
       UPDATE bookings b
       SET status = 'CANCELLED', cancelled_at = clock_timestamp(), updated_at = clock_timestamp()
       FROM events e
       WHERE b.id = ${bookingId}::uuid
         AND b.event_id = e.id
         AND b.user_id = ${userId}::uuid
         AND b.status = 'CONFIRMED'
         AND e.event_date > clock_timestamp()
       RETURNING b.id, b.event_id, b.ticket_count
     `;
     ```
     If `cancelled.length === 0`, inspect the booking/event to return the exact status (`404` missing, `403` wrong owner, `409` past event or already cancelled). If 1 row is returned, increment `events.available_seats` via `tx.event.update({ data: { availableSeats: { increment: row.ticket_count } } })` in the same transaction.
   - **Add Seats**: Inside `prisma.$transaction`, execute parameterized `tx.$queryRaw`:
     ```sql
     UPDATE events
     SET available_seats = available_seats + ${seats}, updated_at = clock_timestamp()
     WHERE id = ${eventId}::uuid
       AND deleted_at IS NULL
       AND event_date > clock_timestamp()
     RETURNING id, event_code, available_seats
     ```
     Zero rows distinguishes `404 Not Found` (missing/deleted) from `409 Conflict` (event already started or in the past).
   - **Event Date Update Guard**: On `PUT /api/events/:id` when `eventDate` is provided, lock the event row (`SELECT id FROM events WHERE id = ${eventId}::uuid AND deleted_at IS NULL FOR UPDATE`), check `tx.booking.count({ where: { eventId } })` (includes **all** bookings, both `CONFIRMED` and `CANCELLED`), and throw `409 Conflict` if count > 0 and the new `eventDate` differs from the stored `eventDate`.
5. **Decimal Arithmetic**
   - Use `Prisma.Decimal` for `unitPriceAtBooking.mul(ticketCount)` so `19.99 * 3 === 59.97` exactly (no floating-point artifacts like `59.970000000000006`).
6. **Seeding Strategy**
   - Provide `prisma/seed.ts` (idempotent `upsert`) as the **only** mechanism for creating initial `ADMIN` accounts.
   - Read admin credentials strictly from environment variables (`SEED_ADMIN_EMAIL` / `SEED_ADMIN_PASSWORD`), failing fast if missing in non-dev environments; document placeholder dev values in `.env.example`.
   - Seed one sample `USER` account and sample upcoming events across categories (`CONCERT`, `CONFERENCE`, `SPORTS`, `THEATRE`).

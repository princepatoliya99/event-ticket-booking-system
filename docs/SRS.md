# Software Requirements Specification — Event Ticket Booking System

- **Product:** Event Ticket Booking System (Incubyte TDD Kata)
- **Version:** 1.1
- **Date:** 11 December 2026
- **Status:** Final for build
- **Change log v1.1:** error format changed to `{ "error": { "code": "...", "message": "..." } }` (§4, §10) and `GET /api/events` gains `?page=&limit=&sort=` (§5), per the build brief in `docs/Build-Brief.md` §4. FR IDs unchanged; no new features added.
- **Source:** `Event_Ticket_Booking_System_Incubyte_Assessment.pdf`
- **Companion document:** `docs/PRD.md` (product view). This SRS is the buildable specification; its FR IDs are frozen — do not renumber them, and do not add features.
- **Chosen stack:** Node.js + TypeScript + Express + MongoDB (Mongoose) + JWT (bcrypt for passwords); React + Vite + Tailwind CSS. The PDF permits Node.js/TypeScript, Python or Ruby; this is the stack choice, not a new requirement.

## 1. Introduction

### 1.1 Purpose

This SRS defines, in testable form, the backend REST API, data model, business rules and frontend behaviour of the Event Ticket Booking System, so it can be built test-first and verified against the assessment PDF.

### 1.2 Scope

In scope: JWT auth (register/login), events CRUD and search, booking, add-seats, view own bookings, cancellation, and the React SPA described in PRD §7. Out of scope: payment processing, email/SMS, password reset, refresh tokens, seat maps, discounts, reviews, notifications, and any endpoint not listed in §5. No requirement in this document adds a feature beyond the PDF.

### 1.3 References

- Assessment PDF: `Event_Ticket_Booking_System_Incubyte_Assessment.pdf`
- PRD: `docs/PRD.md`

### 1.4 Definitions

| Term | Meaning |
|---|---|
| User | A registered account with `role: "user"` |
| Admin | A registered account with `role: "admin"` |
| Event code | A unique, human-readable identifier for an event (`eventCode`), unique across all events |
| Seats available | `seatsAvailable` — tickets still unsold for an event; never below 0 |
| Booking | A record of a user's ticket purchase for one event, `confirmed` or `cancelled` |
| Total price | `ticketPrice` at the time of booking × `tickets` |

## 2. Overall description

### 2.1 Product perspective

A client–server system: a React SPA talks to a REST API over HTTP/JSON; the API talks to MongoDB. Authentication is stateless JWT (Bearer token). All state lives in MongoDB; no in-memory database is used for the application.

```mermaid
flowchart LR
    U[React SPA] -->|HTTPS / JSON, Bearer JWT| API[Express API]
    API -->|Mongoose| DB[(MongoDB)]
    API --> A[Auth: JWT + bcrypt]
    API --> E[Events service]
    API --> B[Bookings service]
```

### 2.2 User characteristics

- Regular users can register and log in with an email and password.
- Admins are existing accounts whose `role` is `admin` (seeded in the database; registration always creates `role: "user"` — there is no admin-registration endpoint).

### 2.3 Constraints

1. Real database only (MongoDB in this build); in-memory storage is not sufficient.
2. Protected routes require a valid JWT; admin routes additionally require `role: "admin"`.
3. Passwords are stored hashed (bcrypt) and are never returned in any response.
4. All times are compared in UTC; clients send ISO 8601 date-times.
5. The build follows TDD: a failing test first, then minimal code, then refactor, with frequent Conventional Commits.

### 2.4 Assumptions

- One admin account is seeded before use; how it is seeded is deployment detail, not an API feature.
- JWT expiry is configurable via environment, default 24 hours.
- `GET /api/events` and `GET /api/events/search` return upcoming events only (event `dateTime` in the future), sorted by `dateTime` ascending, unless a search filter says otherwise.

## 3. Data model

### 3.1 User

| Field | Type | Rules |
|---|---|---|
| `_id` / `id` | ObjectId / string | Unique, server-generated |
| `name` | string | Required, non-empty |
| `email` | string | Required, unique, valid email format, stored lowercase |
| `password` | string (hash) | Required, min 6 characters (plain text at input); stored as bcrypt hash, never returned |
| `role` | string | `"user"` or `"admin"`, default `"user"` |
| `createdAt` | datetime | Server-generated |

### 3.2 Event

| Field | Type | Rules |
|---|---|---|
| `_id` / `id` | ObjectId / string | Unique, server-generated |
| `eventCode` | string | Required, unique across all events |
| `name` | string | Required, non-empty |
| `venue` | string | Required, non-empty |
| `category` | string | Required, one of `concert`, `conference`, `sports`, `theatre` |
| `dateTime` | datetime | Required, valid ISO 8601 |
| `ticketPrice` | number | Required, ≥ 0 |
| `seatsAvailable` | integer | Required, ≥ 0 |

### 3.3 Booking

| Field | Type | Rules |
|---|---|---|
| `_id` / `id` | ObjectId / string | Unique, server-generated |
| `userId` | ObjectId | Required, references User |
| `eventId` | ObjectId | Required, references Event |
| `tickets` | integer | Required, ≥ 1 |
| `totalPrice` | number | Required; `ticketPrice` at booking time × `tickets` |
| `bookedAt` | datetime | Server-generated |
| `status` | string | `"confirmed"` or `"cancelled"`, default `"confirmed"` |

```mermaid
erDiagram
    USER ||--o{ BOOKING : makes
    EVENT ||--o{ BOOKING : "booked for"
    USER {
        string id
        string name
        string email
        string passwordHash
        string role
    }
    EVENT {
        string id
        string eventCode
        string name
        string venue
        string category
        datetime dateTime
        number ticketPrice
        int seatsAvailable
    }
    BOOKING {
        string id
        string userId
        string eventId
        int tickets
        number totalPrice
        datetime bookedAt
        string status
    }
```

## 4. Common rules

- **Error format:** all errors are JSON: `{ "error": { "code": "<ERROR_CODE>", "message": "<clear human-readable error>" } }`. Example: `{ "error": { "code": "EVENT_CODE_EXISTS", "message": "An event with this event code already exists." } }`.
- **IDs:** route `:id` values are MongoDB ObjectIds; a malformed id is treated as not found (404) where a lookup is required, not as a server error.
- **No partial change:** a rejected request changes nothing (in particular, seats available does not change on a rejected booking).
- **Auth header:** `Authorization: Bearer <JWT>`. Missing, malformed or invalid/expired token → 401.

## 5. API specification

| Method & path | Auth | Role | Request body / query | Success | Errors |
|---|---|---|---|---|---|
| `POST /api/auth/register` | No | — | `{ name, email, password }` | 201, `{ user, token }` | 400 validation, 409 duplicate email |
| `POST /api/auth/login` | No | — | `{ email, password }` | 200, `{ user, token }` | 400 validation, 401 invalid credentials |
| `POST /api/events` | Yes | Admin | Event fields (§3.2) | 201, event | 400 validation, 401, 403 non-admin, 409 duplicate event code |
| `GET /api/events` | Yes | Any | `?page=&limit=&sort=dateTime\|ticketPrice` | 200, `{ events, page, limit, total }`, upcoming only, by date | 401 |
| `GET /api/events/search` | Yes | Any | `?name=&venue=&category=&from=&to=&minPrice=&maxPrice=` | 200, `[event, …]` (empty array if none) | 400 invalid filter value, 401 |
| `PUT /api/events/:id` | Yes | Admin | Any updatable event fields | 200, event | 400 validation, 401, 403 non-admin, 404 not found, 409 duplicate event code |
| `DELETE /api/events/:id` | Yes | Admin | — | 200, `{ message }` | 401, 403 non-admin, 404 not found |
| `POST /api/events/:id/book` | Yes | Any | `{ "tickets": 2 }` | 201, booking | 400 invalid count / past or started event / not enough seats, 401, 404 event not found |
| `POST /api/events/:id/add-seats` | Yes | Admin | `{ "seats": 50 }` | 200, event | 400 invalid seats, 401, 403 non-admin, 404 event not found |
| `GET /api/bookings/me` | Yes | Any | — | 200, `[booking, …]` (own bookings only) | 401 |
| `POST /api/bookings/:id/cancel` | Yes | Owner | — | 200, booking (`status: "cancelled"`) | 400 already cancelled / event started, 401, 403 not owner, 404 not found |

## 6. Functional requirements

### 6.1 Authentication — FR-001 to FR-007

| ID | Requirement | Expected result |
|---|---|---|
| FR-001 | Register a new user with valid `name`, `email`, `password` | 201; returns user (id, name, email, role `user`, no password) and JWT |
| FR-002 | Register with an email that already exists | 409; clear error; no second user created |
| FR-003 | Register with missing name/email/password, invalid email, or password shorter than 6 characters | 400; clear error; no user created |
| FR-004 | Log in with correct email and password | 200; returns user (no password) and JWT |
| FR-005 | Log in with wrong password or an email that does not exist | 401; clear error; no token returned |
| FR-006 | Call a protected endpoint with no token | 401; clear error |
| FR-007 | Call a protected endpoint with an invalid or expired token | 401; clear error |

### 6.2 Events CRUD — FR-008 to FR-020

| ID | Requirement | Expected result |
|---|---|---|
| FR-008 | Admin creates an event with all valid fields | 201; returns the event with all fields in §3.2 |
| FR-009 | Non-admin creates an event | 403; clear error; no event created |
| FR-010 | Admin creates an event whose `eventCode` already exists | 409; clear error; no event created |
| FR-011 | Admin creates an event with a missing/invalid field (empty name/venue, invalid category, invalid date, negative price, negative or non-integer seats) | 400; clear error; no event created |
| FR-012 | Logged-in user lists events | 200; only upcoming events, sorted by `dateTime` ascending |
| FR-013 | Unauthenticated user lists events | 401 (covered by FR-006 for the endpoint class; listed here so the endpoint is not left unguarded) |
| FR-014 | Admin updates an event's details | 200; returns the updated event |
| FR-015 | Non-admin updates an event | 403; clear error; event unchanged |
| FR-016 | Admin updates an event to an `eventCode` already used by another event | 409; clear error; event unchanged |
| FR-017 | Admin updates an event that does not exist | 404; clear error |
| FR-018 | Admin deletes an event | 200; event no longer listed |
| FR-019 | Non-admin deletes an event | 403; clear error; event still listed |
| FR-020 | Admin deletes an event that does not exist | 404; clear error |

### 6.3 Search — FR-021 to FR-026

| ID | Requirement | Expected result |
|---|---|---|
| FR-021 | Search by `name` (partial, case-insensitive) | 200; only matching upcoming events |
| FR-022 | Search by `venue` (partial, case-insensitive) | 200; only matching upcoming events |
| FR-023 | Search by `category` (exact, one of the four categories) | 200; only events in that category |
| FR-024 | Search by date range (`from`, `to`) | 200; only events with `dateTime` in the range |
| FR-025 | Search by price range (`minPrice`, `maxPrice`) | 200; only events with `ticketPrice` in the range |
| FR-026 | Search with combined filters, and search with no matches | 200; combined filters narrow the result; no matches returns an empty array, not an error |

### 6.4 Booking — FR-027 to FR-036

| ID | Requirement | Expected result |
|---|---|---|
| FR-027 | Book tickets for an upcoming event with a valid count | 201; booking stored with user, event, tickets, `totalPrice = ticketPrice × tickets`, `bookedAt`, `status: "confirmed"`; `seatsAvailable` decreases by `tickets` |
| FR-028 | Book with `tickets` = 0, negative, decimal, or non-numeric (e.g. `"two"`) | 400; clear error; `seatsAvailable` unchanged |
| FR-029 | Book more tickets than `seatsAvailable` | 400; clear error; `seatsAvailable` unchanged |
| FR-030 | Book an event whose date/time has passed | 400; clear error; `seatsAvailable` unchanged |
| FR-031 | Book an event exactly at its start time (`dateTime <= now`) | 400; clear error — the event has started |
| FR-032 | Book an event that does not exist | 404; clear error |
| FR-033 | Book without a token | 401; clear error; no booking created |
| FR-034 | Book an event with `seatsAvailable = 0` (sold out) | 400; clear error; `seatsAvailable` stays 0 |
| FR-035 | Two simultaneous bookings for the last seat | Exactly one succeeds (201); the other is rejected (400); `seatsAvailable` never goes below 0 |
| FR-036 | View own bookings (`GET /api/bookings/me`) | 200; only the logged-in user's bookings, including cancelled ones |

### 6.5 Add seats — FR-037 to FR-041

| ID | Requirement | Expected result |
|---|---|---|
| FR-037 | Admin adds seats with a valid whole number (`seats` ≥ 1) | 200; `seatsAvailable` increases by that amount |
| FR-038 | Non-admin adds seats | 403; clear error; `seatsAvailable` unchanged |
| FR-039 | Admin adds seats with `seats` = 0, negative, decimal, or non-numeric | 400; clear error; `seatsAvailable` unchanged |
| FR-040 | Admin adds seats to an event that does not exist | 404; clear error |
| FR-041 | Admin adds seats without a token | 401; clear error; `seatsAvailable` unchanged |

### 6.6 Cancellation — FR-042 to FR-048

| ID | Requirement | Expected result |
|---|---|---|
| FR-042 | Owner cancels own `confirmed` booking before the event starts | 200; booking `status` becomes `cancelled`; `seatsAvailable` increases by the booking's `tickets` |
| FR-043 | A user cancels someone else's booking | 403; clear error; booking stays `confirmed`, seats unchanged |
| FR-044 | Owner cancels a booking after the event has started | 400; clear error; booking stays `confirmed`, seats unchanged |
| FR-045 | Owner cancels an already-cancelled booking | 400; clear error; seats are returned only once |
| FR-046 | Cancel a booking that does not exist | 404; clear error |
| FR-047 | Cancel without a token | 401; clear error; booking unchanged |
| FR-048 | After cancellation, `GET /api/bookings/me` still lists the booking with `status: "cancelled"` | 200; the booking is present with `status: "cancelled"` |

## 7. Sequences

### 7.1 Register and log in

```mermaid
sequenceDiagram
    actor U as User
    participant F as React SPA
    participant A as Express API
    participant D as MongoDB
    U->>F: Enter name, email, password
    F->>A: POST /api/auth/register
    A->>D: Check email not in use
    A->>A: Hash password (bcrypt)
    A->>D: Save user (role=user)
    A->>A: Sign JWT
    A-->>F: 201 { user, token }
    F->>A: POST /api/auth/login
    A->>D: Find user by email
    A->>A: Compare password hash
    A->>A: Sign JWT
    A-->>F: 200 { user, token }
```

### 7.2 Book tickets

```mermaid
sequenceDiagram
    actor U as User
    participant F as React SPA
    participant A as Express API
    participant D as MongoDB
    U->>F: Choose event, enter tickets
    F->>A: POST /api/events/:id/book { tickets }
    A->>A: Verify JWT
    A->>D: Load event
    A->>A: Validate tickets (whole number, >= 1)
    A->>A: Reject if event started or tickets > seatsAvailable
    A->>D: Atomically decrement seatsAvailable if seatsAvailable >= tickets
    A->>D: Save booking (totalPrice = price x tickets, status=confirmed)
    A-->>F: 201 booking
```

### 7.3 Cancel a booking

```mermaid
sequenceDiagram
    actor U as User
    participant F as React SPA
    participant A as Express API
    participant D as MongoDB
    U->>F: Cancel booking
    F->>A: POST /api/bookings/:id/cancel
    A->>A: Verify JWT
    A->>D: Load booking
    A->>A: Reject if not owner (403), already cancelled (400), or event started (400)
    A->>D: Set status=cancelled; increment event seatsAvailable by tickets
    A-->>F: 200 booking
```

## 8. Frontend requirements

- Register/login forms; on success store the JWT and use it as the Bearer token for protected calls.
- Dashboard lists upcoming events from `GET /api/events`; search/filter uses `GET /api/events/search`.
- Book button with ticket-count input; disabled when `seatsAvailable = 0` or `dateTime <= now`.
- My Bookings page from `GET /api/bookings/me`; Cancel button only on bookings with `status: "confirmed"` whose event has not started.
- Admin UI: forms to add, update and delete events, and to add seats. Admin-only controls are hidden for non-admins, but the server still enforces the role (FR-009, FR-015, FR-019, FR-038).
- Clear error messages from the API `error.message` field are shown to the user; no silent failures.

## 9. Non-functional requirements

| ID | Requirement |
|---|---|
| NFR-01 | **Performance:** list/search and booking endpoints respond in under 500 ms on local test data (excluding cold start). |
| NFR-02 | **Security:** passwords bcrypt-hashed; JWT required on protected routes; admin/owner checks enforced server-side; passwords never appear in responses or logs. |
| NFR-03 | **Reliability:** a rejected booking/cancellation changes no stored state; concurrent bookings never make `seatsAvailable` negative (atomic update, FR-035). |
| NFR-04 | **Maintainability:** TypeScript, layered code (routes → services → models), meaningful names, no dead code. |
| NFR-05 | **Testability:** backend logic covered by Jest + Supertest tests; a failing test is written before each feature (Red-Green-Refactor); a test report is produced. |
| NFR-06 | **Usability:** responsive SPA; errors are shown in plain language; the Book button state always matches the event state. |

## 10. Error catalogue

| HTTP status | Meaning | Used when |
|---|---|---|
| 200 | OK | List/search, update, add-seats, cancel, login, delete |
| 201 | Created | Register, create event, book |
| 400 | Bad request | Validation failure; invalid ticket/seat count; past/started event; not enough seats; already cancelled |
| 401 | Unauthorised | Missing/invalid/expired token; invalid login credentials |
| 403 | Forbidden | Non-admin on an admin endpoint; non-owner cancelling a booking |
| 404 | Not found | Event or booking id does not exist |
| 409 | Conflict | Duplicate email; duplicate event code |
| 500 | Server error | Unexpected failure; response still JSON `{ "error": { "code": "INTERNAL_ERROR", "message": ... } }`, no stack trace leaked |

## 11. Traceability

Every functional requirement traces to the assessment PDF: auth endpoints and JWT (§1, "User Authentication"), events CRUD/search endpoints (§1, "API Endpoints"), event fields (§1, "Each event must have…"), unique event code, ticket-count, no-past-events, booking-record and cancellation rules (§1, "Business rules"), and the SPA (§2, "Frontend Application"). No FR traces to any other source.

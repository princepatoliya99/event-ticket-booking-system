# Product Requirements Document — Event Ticket Booking System

- **Product:** Event Ticket Booking System (Incubyte TDD Kata)
- **Version:** 1.0
- **Date:** 11 December 2026
- **Status:** Final for build
- **Source:** `Event_Ticket_Booking_System_Incubyte_Assessment.pdf` (Incubyte Software Craftsperson Apprenticeship take-home assessment, due 13 Dec 2026, 10:00 PM IST)
- **Chosen stack:** Node.js + TypeScript + Express + MongoDB (Mongoose) + JWT; React + Vite + Tailwind CSS
- **Audience:** Candidate (builder), Incubyte assessors, interviewers

> This PRD adds no feature beyond the assessment PDF. Every requirement below traces to the PDF. Requirement IDs are defined in the SRS (`docs/SRS.md`); this PRD does not renumber or add any.

## 1. Problem and goal

Users need a simple, reliable way to discover events and book tickets online, and admins need a simple way to publish and manage events. Today there is no such system in scope.

**Goal:** a full-stack system where a registered user can browse upcoming events, search/filter them, book tickets, view their bookings and cancel before the event starts; and an admin can create, update and delete events and add seats.

**Success criteria (acceptance):**
1. All endpoints in §5 work as specified in the SRS, with a real (non-in-memory) database.
2. Booking is correct under the business rules in §6 — seats never go negative, a booking is never lost, and a cancelled booking returns its seats.
3. The React SPA covers every flow in §7, with the Book button disabled when sold out or already started.
4. Backend logic is built test-first (Red-Green-Refactor), with a test report.
5. Submission follows the assessment rules: fresh repo, README with "My AI Usage", `prompts/` folder, test report and screenshots.

## 2. Users

| Persona | Who | Can do |
|---|---|---|
| Regular user | Any registered user (`role: "user"`) | Register, log in, view/search upcoming events, book tickets, view own bookings, cancel own bookings before the event starts |
| Admin | A user with `role: "admin"` | Everything a regular user can do, plus create/update/delete events and add seats |

**Note on admin creation:** the assessment defines no admin-registration endpoint. Registration always creates `role: "user"`. An admin account is created by seeding / direct assignment in the database (see SRS §3.3). No new endpoint is added for this.

## 3. Scope

### 3.1 In scope

- JWT token-based authentication: register and login.
- Events: create, list upcoming, search, update, delete (admin only for create/update/delete).
- Bookings: book tickets, add seats (admin only), view own bookings, cancel own booking.
- React SPA: auth forms, events dashboard, search/filter, booking, My Bookings, admin forms.
- TDD, clean code, Git with Conventional Commits and AI co-author trailers, README, test report.

### 3.2 Out of scope (not in the assessment — do not build)

- Payment gateway, refunds, or payment processing. Booking records a total price only.
- Email/SMS verification, password reset, refresh tokens, social login.
- Seat selection / seat maps, waiting lists, discounts, promo codes.
- Event images, reviews, ratings, notifications.
- `GET /api/events/:id` as a public endpoint — the assessment does not list it. Booking and admin actions use the event id in their own routes.

## 4. User stories

| ID | Story |
|---|---|
| US-01 | As a user, I can register with name, email and password, so I can log in and book. |
| US-02 | As a user, I can log in with email and password and receive a token, so protected pages work. |
| US-03 | As a user, I can see a list of upcoming events, so I can choose one to attend. |
| US-04 | As a user, I can search events by name, venue, category, date range or price range, so I can find what I want. |
| US-05 | As a user, I can book 1 or more tickets for an event, see the total price, and see seats decrease, so I know my booking is confirmed. |
| US-06 | As a user, I can see only my own bookings, so my history is private. |
| US-07 | As a user, I can cancel my own booking before the event starts and get its seats back, so a change of plan is not a loss. |
| US-08 | As an admin, I can add an event with a unique event code, so it appears for users. |
| US-09 | As an admin, I can update an event's details and add seats, so I can fix errors and meet demand. |
| US-10 | As an admin, I can delete an event, so cancelled events disappear. |

## 5. API surface (summary — full spec in SRS §5)

| Method & path | Auth | Who | Purpose |
|---|---|---|---|
| `POST /api/auth/register` | No | Anyone | Register a new user |
| `POST /api/auth/login` | No | Anyone | Log in, receive JWT |
| `POST /api/events` | Yes | Admin | Create an event |
| `GET /api/events` | Yes | Any logged-in user | List all upcoming events |
| `GET /api/events/search` | Yes | Any logged-in user | Search/filter upcoming events |
| `PUT /api/events/:id` | Yes | Admin | Update an event |
| `DELETE /api/events/:id` | Yes | Admin | Delete an event |
| `POST /api/events/:id/book` | Yes | Any logged-in user | Book tickets `{ "tickets": 2 }` |
| `POST /api/events/:id/add-seats` | Yes | Admin | Add seats `{ "seats": 50 }` |
| `GET /api/bookings/me` | Yes | Any logged-in user | View own bookings |
| `POST /api/bookings/:id/cancel` | Yes | Booking owner only | Cancel a booking |

## 6. Business rules (normative — tests must cover all of these)

1. **Unique event code:** no two events may share an `eventCode`. Adding or updating with an existing code is rejected with a clear error.
2. **Ticket count:** must be a whole number, at least 1, and at most the seats available. An invalid request is rejected with a clear error and seats available must not change.
3. **No past events:** an event whose date and time have already passed cannot be booked. Booking exactly at the event start time is also rejected (the event has started).
4. **Booking record:** every successful booking is stored with user, event, number of tickets, total price (ticket price at the time of booking × number of tickets), booking date/time, and status (`confirmed` or `cancelled`).
5. **Cancellation:** only the user who made a booking can cancel it, and only before the event starts. Cancelling marks it `cancelled` and returns its tickets to seats available. A booking cannot be cancelled twice.
6. **Concurrency:** two simultaneous bookings for the last seat must not both succeed, and seats available must never go below 0. The seat check and decrement are atomic.
7. **Authorisation:** unauthenticated requests to protected routes are rejected (401); a non-admin calling an admin endpoint is rejected (403); a non-owner cancelling a booking is rejected (403).

## 7. Frontend (React SPA)

- Register and login forms.
- Homepage/dashboard listing all upcoming events.
- Search and filter (name, venue, category, date range, price range).
- A Book button on each event with a ticket-count input. Disabled if the event is sold out (`seatsAvailable = 0`) or has already started.
- My Bookings page listing the logged-in user's bookings, with a Cancel button only on bookings that can still be cancelled (own, `confirmed`, event not yet started).
- Admin UI: forms to add, update and delete events, and to add seats.
- Responsive, visually clean, using HTML5, CSS3, Tailwind CSS and React.

## 8. Data

**Event:** unique id, unique `eventCode`, `name`, `venue`, `category` (one of `concert`, `conference`, `sports`, `theatre`), `dateTime`, `ticketPrice`, `seatsAvailable`.

**Booking:** unique id, `userId`, `eventId`, `tickets`, `totalPrice`, `bookedAt`, `status` (`confirmed` | `cancelled`).

**User:** unique id, `name`, `email` (unique), `password` (hashed, never returned), `role` (`user` | `admin`), `createdAt`.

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

## 9. User journey

```mermaid
flowchart TD
    A[Register / Log in] --> B[Browse upcoming events]
    B --> C[Search / filter events]
    C --> D[Choose event, enter ticket count]
    D --> E{Valid? Seats? Not started?}
    E -->|No| F[Show clear error, seats unchanged]
    E -->|Yes| G[Booking confirmed, seats decrease]
    G --> H[My Bookings]
    H --> I{Cancel before start?}
    I -->|Yes, own booking| J[Cancelled, seats returned]
    I -->|No| K[Cancel not allowed]
```

## 10. Non-functional requirements

- **Database:** a real database (PostgreSQL/MongoDB/SQLite). In-memory only is not sufficient. This build uses MongoDB.
- **Security:** passwords hashed (bcrypt); JWT on protected routes; no password in any response; admin/owner checks on the server, not only in the UI.
- **Correctness:** all error responses are JSON with a clear `message`; no partial state change on a rejected request.
- **Quality:** TDD (Red-Green-Refactor visible in commit history), meaningful test coverage of backend logic, clean readable code, Conventional Commits.

## 11. Assumptions and risks

- **Assumption:** the chosen stack (Node.js/TypeScript/Express/MongoDB) is allowed — the PDF permits Node.js/TypeScript, Python or Ruby.
- **Assumption:** admin accounts are seeded, not registered through the API (see §2).
- **Assumption:** all times are compared in UTC; the frontend sends ISO 8601 date-times.
- **Risk:** concurrent bookings for the last seat — mitigated by an atomic seat check-and-decrement (see SRS §6).
- **Risk:** scope creep from "nice to have" features — mitigated by §3.2; anything not in the PDF is out.

# Build Brief — Event Ticket Booking System (pasted steps)

Saved 11 Dec 2026. This file is the pasted design and build brief from the
chat, saved as a file so it is accessible in the workspace. It does not add
requirements to the PRD/SRS; where it refines the SRS it is noted in §4.

## 1. Provisional design

**Decision confirmed:** a ticket is a quantity of general-admission tickets
for an event. The attendee books a quantity and receives immediate
confirmation. Assigned seats, payment, and temporary reservations are OUT
of scope — they would change the flow, data model and contention test.

### Use-case diagram

```mermaid
flowchart LR
    A[Attendee]
    subgraph S[Event Ticket Booking System]
        B([View event details and availability])
        C([Book tickets for an event])
        D([View booking confirmation])
    end
    A --- B
    A --- C
    A --- D
```

### Booking activity diagram

```mermaid
flowchart TD
    A([Start]) --> B[Select event and ticket quantity]
    B --> C{Positive whole quantity?}
    C -->|No| D[Show quantity error]
    D --> B
    C -->|Yes| E[Begin booking transaction]
    E --> F{Enough tickets still available?}
    F -->|No| G[End transaction and show current availability]
    G --> B
    F -->|Yes| H[Deduct tickets and create booking]
    H --> I{Commit succeeded?}
    I -->|Yes| J[Show confirmation with booking reference]
    I -->|No| K[Roll back and report failure]
    J --> L([End])
    K --> L
```

### Implementation plan

| Step | Work | Completion check |
|---|---|---|
| 1. Map the requirements | Extract each assessment deliverable, PRD user goal, SRS rule, and relevant pasted step. Link each to its source and record conflicts. | Every grading criterion maps to a feature, test, diagram, or submission item. |
| 2. Settle the booking rules | Confirm who can book, what inventory represents, and when a booking becomes final. Revise the diagrams and derive the data model from those answers. | One successful booking and one failed booking can be traced from user action to stored state. |
| 3. Build event lookup | Use the required interface and stack. Retrieve an event with its available inventory and handle an unknown event. | A reviewer can retrieve a sample event and see its availability. |
| 4. Build one complete booking | Validate the request, check inventory at booking time, and save the inventory change and booking in one transaction. Return confirmation after commit. | With three tickets available, booking two produces one booking and leaves one ticket. |
| 5. Test contention and failure | Cover invalid quantities, insufficient stock, simultaneous requests, and a failed booking write. | When two attendees request the last ticket, exactly one succeeds. A failed write leaves inventory intact. |
| 6. Verify the submission | Add the remaining document-specific features in grading order. Run the project from a clean checkout using the README and trace the results back to the assessment. | A reviewer can start the system, reproduce the booking example, and run the required checks. |

## 2. Backend brief (senior backend engineer)

- Stack: Node.js, TypeScript, Express, MongoDB (Mongoose). Strict TDD.
- Do not add features beyond the PRD/SRS. Small steps: failing test,
  minimal code, refactor, Conventional Commit per step.
- Database: real MongoDB via `MONGODB_URI` in `.env`, with `.env.example`.
  Tests may use `mongodb-memory-server`; the running app must use
  persistent MongoDB.
- Collections: `users`, `events`, `bookings`, with Mongoose schemas,
  validation, timestamps, indexes:
  - users: unique email, hashed password (bcrypt), role `user | admin`
  - events: unique `eventCode`, name, venue, category
    (`concert | conference | sports | theatre`), `dateTime`,
    `ticketPrice >= 0`, `seatsAvailable >= 0`; text index on name and
    venue; indexes on category, `dateTime`, `ticketPrice`
  - bookings: user ref, event ref, tickets, totalPrice, bookedAt,
    status (`confirmed | cancelled`); index on user
- Seat safety: no read-then-write. Atomic update, e.g.
  `Event.findOneAndUpdate({ _id, dateTime: { $gt: now }, seatsAvailable: { $gte: tickets } }, { $inc: { seatsAvailable: -tickets } })`.
  If the booking insert fails afterwards, roll seats back (or use a
  MongoDB transaction when a replica set is available). Cancellation
  uses an atomic status switch (`confirmed` to `cancelled`), then
  `$inc` seats back.
- Store `totalPrice` using the ticket price at booking time. Store all
  dates in UTC.
- Auth: `POST /api/auth/register`, `POST /api/auth/login` (JWT with
  expiry, role in token), auth middleware, admin-only guard.
- Events: POST/PUT/DELETE (admin), `GET /api/events` (upcoming only,
  with pagination and sorting), `GET /api/events/search` (name, venue,
  category, date range, price range, combinable).
- Bookings: `POST /api/events/:id/book { "tickets": n }`,
  `POST /api/events/:id/add-seats { "seats": n }` (admin),
  `GET /api/bookings/me`, `POST /api/bookings/:id/cancel` (owner only,
  before the event starts, not twice).
- Business rules: duplicate event code returns 409 with a clear
  message; tickets must be an integer >= 1 and <= seatsAvailable;
  past or already-started events cannot be booked; the exact event
  start time counts as started; invalid requests never change seats.
- Errors: consistent JSON `{ "error": { "code": "...", "message": "..." } }`
  with correct HTTP status codes (400, 401, 403, 404, 409).
- Quality: layered architecture — routes, controllers, services,
  repositories, models, middleware. SOLID, dependency injection for
  services, no business logic in controllers. Input validation with
  zod, plus helmet, cors, rate limiting on auth routes, and a central
  error handler. Unit tests for services, integration tests with
  Supertest, a concurrency test (two simultaneous bookings for the
  last seat, only one succeeds), coverage >= 90%. A seed script that
  creates one admin user and 10 sample events. Clear comments and a
  README section for backend setup and a test report.
- Start with the folder structure and `package.json`, then the first
  failing test.

## 3. Frontend brief (senior frontend engineer / UI/UX)

- Stack: React (Vite + TypeScript), Tailwind CSS, React Router,
  HTML5/CSS3. Modern, premium look, not a template. Backend base URL
  from `VITE_API_URL`.
- Endpoints: `POST /api/auth/register`, `POST /api/auth/login`,
  `GET /api/events`, `GET /api/events/search`,
  `POST /api/events/:id/book {tickets}`, `GET /api/bookings/me`,
  `POST /api/bookings/:id/cancel`, plus admin `POST/PUT/DELETE
  /api/events` and `POST /api/events/:id/add-seats {seats}`.
- Design: one cohesive design system — modern palette, rounded cards,
  soft shadows, clean typography (Inter or Poppins), consistent
  spacing, category colours (concert, conference, sports, theatre).
  Dark and light mode toggle, remembered across reloads. Fully
  responsive (mobile first), sticky navbar, mobile menu. Hero section
  on the homepage with a headline and a search bar.
- Interactivity: event cards with hover animations, category badges,
  date and venue, price, seats-left progress bar. "Few seats left",
  "Sold Out", "Started" states. Book button disabled for sold out or
  started events, with a tooltip explaining why. Live search with
  debounce, filter chips (category), date range picker, price range
  slider, sort options, clear filters. Keep filters in the URL. Book
  modal with ticket quantity stepper (min 1, max seats left), live
  total price, confirm button. Success animation after booking.
  Skeleton loaders, empty states, toast notifications, friendly error
  messages from the API. My Bookings page: tabs (Upcoming, Past,
  Cancelled), status badges, Cancel button only on cancellable
  bookings with a confirmation dialog. Admin dashboard (admins only):
  table of events, add/edit event form with validation, delete with
  confirmation, add-seats dialog, summary stat cards. Auth pages with
  inline validation, show/hide password toggle, protected routes,
  automatic redirect after login. Store the JWT safely and handle
  expiry by logging the user out with a message. Accessibility:
  keyboard navigation, focus states, ARIA labels, good contrast.
  Smooth page transitions and micro-interactions (Framer Motion
  allowed).
- Code quality: folders for components, pages, hooks, services (API
  layer with an axios instance and interceptors), context (auth,
  theme), utils, types. Reusable components (Button, Modal, Card,
  Badge, Input, Toast), small and clearly named, with comments.
  Component tests with Vitest and React Testing Library for the Book
  button disabled logic, the booking modal, and the cancel button
  visibility. Commands to run it, and a list of screenshots to
  capture for the README.
- Start with the design tokens, the folder structure, and the Navbar
  and Event Card components.

## 4. Conflicts with the frozen SRS (recorded, not hidden)

1. **Error format — changed by this brief.** SRS v1.0 said
   `{ "message": "..." }`. This brief requires
   `{ "error": { "code": "...", "message": "..." } }`. The backend
   below uses the new format. SRS §4 and §10 were updated to v1.1
   for this. FR IDs are unchanged.
2. **Pagination/sorting on `GET /api/events` — added by this brief.**
   SRS v1.0 said upcoming only, sorted by date. This brief adds
   `?page=&limit=&sort=` query params. No new endpoint, no FR change.
3. **Layered architecture, zod, helmet, cors, rate limiting, seed
   script, coverage >= 90%** — implementation quality choices in
   this brief, not new user-facing features.

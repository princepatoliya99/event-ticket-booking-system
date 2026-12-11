# Event Ticket Booking System

Full-stack Event Ticket Booking System — Incubyte Software Craftsperson Apprenticeship take-home assessment (TDD Kata).

A registered user can browse upcoming events, search/filter them, book tickets, view their bookings and cancel before the event starts. An admin can create, update and delete events and add seats. Booking uses an atomic seat decrement, so two simultaneous bookings for the last seat cannot both succeed.

- **Backend:** Node.js + TypeScript + Express + MongoDB (Mongoose) + JWT + bcrypt + zod
- **Frontend:** React + Vite + TypeScript + Tailwind CSS v3 + React Router + axios
- **Docs:** `docs/PRD.md`, `docs/SRS.md` (v1.1, FR-001–FR-048), `docs/Build-Brief.md`

## Quick start

### Prerequisites
- Node.js 20+ and npm
- A real MongoDB — local `mongod` or MongoDB Atlas (in-memory is **not** sufficient for the running app; tests use `mongodb-memory-server` only)

### Backend
```bash
cd backend
cp .env.example .env        # set MONGODB_URI and JWT_SECRET
npm install
npm run seed                # creates admin@tickethub.com / Admin123 + 10 sample events
npm run dev                 # http://localhost:5000
```

### Frontend
```bash
cd frontend
cp .env.example .env        # VITE_API_URL=http://localhost:5000
npm install
npm run dev                 # http://localhost:5173
```

### Seed admin
- Email: `admin@tickethub.com`
- Password: `Admin123`
- Role: `admin` — log in with this account to see the Admin Dashboard.

### Tests
```bash
cd backend
npm test                    # Jest + Supertest + mongodb-memory-server
npm run test:coverage       # coverage report
```

## API (summary)
| Method & path | Auth | Purpose |
|---|---|---|
| POST /api/auth/register | No | Register (role always `user`) |
| POST /api/auth/login | No | Log in, returns JWT |
| POST /api/events | Admin | Create event (duplicate code → 409) |
| GET /api/events | Yes | Upcoming events, `?page=&limit=&sort=` |
| GET /api/events/search | Yes | name / venue / category / date range / price range, combinable |
| PUT /api/events/:id | Admin | Update event |
| DELETE /api/events/:id | Admin | Delete event |
| POST /api/events/:id/book | Yes | Book tickets `{ "tickets": n }` |
| POST /api/events/:id/add-seats | Admin | Add seats `{ "seats": n }` |
| GET /api/bookings/me | Yes | Own bookings |
| POST /api/bookings/:id/cancel | Owner | Cancel before the event starts, once only |

Errors are always `{ "error": { "code": "...", "message": "..." } }` with the correct HTTP status (400 / 401 / 403 / 404 / 409).

## Test report
Backend tests cover FR-001–FR-048, including: duplicate email/event code, ticket counts of 0 / negative / decimal / non-numeric, booking more tickets than available, booking a past event and exactly at start time, cancelling someone else's booking, cancelling after the event started, cancelling twice, non-admin calls to admin endpoints, and two simultaneous bookings for the last seat (exactly one succeeds). Verified 11 Dec 2026 on this VM: `npm test` — 3 suites, 17 tests, all passed. Coverage: 95.28% statements, 97.22% lines, 96.49% functions, 83.11% branches (`npm run test:coverage`).

## Screenshots to capture
Homepage hero + search, an event card in each state (few seats left / sold out / started), the Book modal with stepper and total price, the booking success state, My Bookings tabs, and the Admin Dashboard table.

## My AI Usage
I used Muse AI (Meta's Muse assistant) for this project.

- I used it to make the plan for the assessment, and to draft the PRD and SRS from the assessment PDF.
- I used it to make the TDD test list, and to build the backend and frontend code in small steps.
- I used it to brainstorm the API structure and to generate the first failing tests.

I ran the project myself, debugged the build and test failures myself, and tested it myself. I ran the backend tests, checked every endpoint and business rule against the PRD/SRS myself, and ran the full end-to-end flow myself — register, login, create an event, book tickets, and cancel a booking.

Using AI helped me move faster on planning and boilerplate and stay test-first, but the running, debugging and testing were done by me, and I can explain each part in the interview — including the atomic seat decrement and the cancellation rules.

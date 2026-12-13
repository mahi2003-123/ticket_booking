# StagePass — Event Ticket Booking System

A full-stack **Event Ticket Booking System** built with **Test-Driven Development (TDD)**, featuring a RESTful **FastAPI + SQLite (SQLAlchemy)** backend with JWT authentication and a responsive **React + TypeScript + Tailwind CSS** single-page application (SPA).

---

## Core Features

### Backend REST API (FastAPI + SQLAlchemy + SQLite)
- **Token-Based Authentication (JWT + bcrypt):**
  - `POST /api/auth/register` — Register a regular user account and receive a signed JWT.
  - `POST /api/auth/login` — Authenticate and receive a JWT bearer token.
  - `GET /api/auth/me` — Retrieve the authenticated user's profile.
- **Event Management & Search (Protected):**
  - `POST /api/events` *(Admin only)* — Create a new event with unique `event_code`.
  - `GET /api/events` — List all upcoming events sorted chronologically.
  - `GET /api/events/search` — Filter upcoming events by `name`, `venue`, `category`, date range (`start_date`, `end_date`), and price range (`min_price`, `max_price`).
  - `PUT /api/events/{id}` *(Admin only)* — Update event details while enforcing `event_code` uniqueness.
  - `DELETE /api/events/{id}` *(Admin only)* — Delete an event.
- **Bookings & Seat Inventory (Protected):**
  - `POST /api/events/{id}/book` — Book whole-number tickets (`{ "tickets": 2 }`), atomically decrementing `seats_available` and persisting a price-snapshot booking record.
  - `POST /api/events/{id}/add-seats` *(Admin only)* — Replenish seats (`{ "seats": 50 }`).
  - `GET /api/bookings/me` — List all bookings for the logged-in user.
  - `POST /api/bookings/{id}/cancel` — Cancel a booking (owner only, before event start) and return seats to `seats_available`.

### Enforced Business Rules
1. **Unique Event Code:** Adding or updating an event with an existing `event_code` is rejected (`409 Conflict`).
2. **Whole-Number Ticket Validation:** Ticket counts must be whole integers `>= 1` and `<= seats_available`. Invalid payloads (`0`, negative, floats, booleans, or exceeding availability) are rejected without modifying `seats_available`.
3. **No Past-Event Bookings:** Events whose `date_time` has already passed cannot be booked (`400 Bad Request`).
4. **Immutable Booking Price Snapshot:** Every booking records the user, event, ticket count, `total_price = ticket_price_at_booking * tickets`, `booked_at` timestamp, and `status` (`confirmed` or `cancelled`).
5. **Strict Cancellation Rules:** Only the booking owner can cancel, only before the event starts, and a booking cannot be cancelled twice.

### Frontend SPA (HTML5, CSS3, Tailwind CSS, React)
- Sign In & Create Account forms with inline validation and demo admin auto-fill convenience.
- Upcoming Events Dashboard with multi-criteria search & filter controls.
- Interactive Ticket Booking Modal with live total calculation; "Book" button automatically disables when sold out or already started.
- **My Bookings** page displaying booking history, status badges, and conditional **Cancel** actions.
- **Admin Console** for creating, editing, deleting events, and adding seats.

---

## Screenshots

### 1. Authentication (Sign In & Registration)
![Authentication Screen](docs/screenshots/01-auth-login.png)

### 2. Upcoming Events Dashboard & Filters
![Upcoming Events Dashboard](docs/screenshots/02-events-dashboard.png)

### 3. Ticket Booking Modal
![Book Tickets Modal](docs/screenshots/03-book-tickets-modal.png)

### 4. My Bookings & Cancellation
![My Bookings View](docs/screenshots/04-my-bookings.png)

### 5. Admin Console (CRUD & Seat Replenishment)
![Admin Console](docs/screenshots/05-admin-console.png)

---

## Local Setup & Running Instructions

### Prerequisites
- **Python 3.11+** (tested on Python 3.13.7)
- **Node.js 20+** and **npm** (tested on Node v22.20.0)

### 1. Backend Setup (`backend/`)
```bash
cd backend
python -m venv .venv
```

Activate the virtual environment:
- **Windows (PowerShell):** `.\.venv\Scripts\Activate.ps1`
- **macOS / Linux:** `source .venv/bin/activate`

Install dependencies and start the FastAPI server:
```bash
pip install -r requirements.txt
uvicorn app.main:app --reload --host 127.0.0.1 --port 8000
```
- The API will be available at `http://127.0.0.1:8000` (interactive Swagger docs at `http://127.0.0.1:8000/docs`).
- On startup, SQLite (`backend/event_booking.db`) is initialized automatically with:
  - **Default Admin Account:** `admin@eventhub.com` / `Admin@123`
  - **4 Sample Upcoming Events** (when the `events` table is empty)

### 2. Frontend Setup (`frontend/`)
Open a second terminal:
```bash
cd frontend
npm install
npm run dev
```
- Open `http://localhost:5173` in your browser.
- Vite proxies `/api` and `/health` requests automatically to `http://127.0.0.1:8000`.

---

## Running Tests

### Backend Test Suite (Pytest + Coverage)
```bash
cd backend
.\.venv\Scripts\pytest.exe --cov=app --cov-report=term-missing
```
### Frontend Component Tests (Vitest + React Testing Library)
```bash
cd frontend
npm run test
```

See [TEST_REPORT.md](TEST_REPORT.md) for the complete test execution output and coverage breakdown.

---

## Project Structure
```text
event-ticket-booking-system/
├── backend/
│   ├── app/
│   │   ├── core/          # Config, SQLite database session, UTC helpers, JWT & bcrypt security
│   │   ├── models/        # SQLAlchemy User, Event, Booking models
│   │   ├── schemas/       # Pydantic request/response validation schemas
│   │   ├── services/      # Business logic (auth, events, bookings)
│   │   ├── routers/       # FastAPI route handlers
│   │   ├── main.py        # FastAPI app & lifespan initialization
│   │   └── seed.py        # Idempotent admin and sample event seeders
│   ├── tests/             # File-backed SQLite pytest suite
│   ├── pytest.ini
│   └── requirements.txt
├── frontend/
│   ├── src/
│   │   ├── api/           # Typed REST API client
│   │   ├── components/    # Modular React + Tailwind UI components
│   │   ├── types/         # TypeScript interfaces
│   │   ├── test/          # Vitest + React Testing Library component tests
│   │   └── App.tsx
│   ├── package.json
│   └── vite.config.ts
├── docs/screenshots/      # Live UI screenshots
├── prompts/               # Raw exported AI chat session history
├── TEST_REPORT.md
└── README.md
```

---

## My AI Usage

### AI Tools Used
- **Google Antigravity (Gemini 4 Hydrogen)** — Used as an AI coding pair programmer inside the IDE/workspace.

### How I Used AI
1. **Architecture & Schema Planning:** Designed the layered FastAPI structure (`routers/`, `services/`, `schemas/`, `models/`, `core/`) following SOLID principles and mapped all REST endpoints and business rules from the kata specification.
2. **Test-Driven Development (Red-Green-Refactor):** Drafted failing `pytest` test cases first for authentication (`test_auth.py`), event CRUD/search (`test_events.py`), and ticket booking/cancellation (`test_bookings.py`), verified the Red state, implemented minimal passing logic (Green), and then refactored shared datetime utilities, lookup helpers, and token builders while keeping tests green.
3. **Frontend Implementation & Verification:** Built the React + TypeScript + Tailwind CSS SPA components, added Vitest component tests for UI invariants (disabled Book buttons on sold-out/past events, dynamic price calculation, cancellation visibility, role-based Admin Console access), and verified the live full-stack flow in headless Chrome to capture screenshots.
4. **Commit Discipline:** Followed conventional commits with AI co-authorship trailers on every commit and preserved the complete raw conversation history in `prompts/`.

### Reflection on AI Impact
Using an AI assistant significantly accelerated boilerplate creation (Pydantic schemas, SQLAlchemy models, Tailwind form layouts) and helped surface subtle edge cases early—such as SQLite naive-vs-aware UTC datetime handling, strict integer validation rejecting booleans/floats (`StrictInt`), and atomic conditional seat updates to prevent overselling. Keeping a strict Red-Green-Refactor cadence ensured that AI-generated code stayed tightly anchored to verified test behavior rather than unverified assumptions.

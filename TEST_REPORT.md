# Test Execution Report

**Date:** 2026-12-13  
**Summary:** All **30** automated tests passed (**24** backend Pytest tests with **97%** statement coverage + **6** frontend Vitest component tests).

---

## 1. Backend Test Suite (`pytest`)

**Command:**
```bash
cd backend
.\.venv\Scripts\pytest.exe --cov=app --cov-report=term-missing
```

**Result:** `24 passed, 1 warning in 18.06s` (file-backed SQLite database per test via `tmp_path`)

```text
tests/test_auth.py::test_register_user_success PASSED                    [  4%]
tests/test_auth.py::test_register_duplicate_email_rejected PASSED        [  8%]
tests/test_auth.py::test_register_rejects_role_escalation PASSED         [ 12%]
tests/test_auth.py::test_register_invalid_payload_rejected PASSED        [ 16%]
tests/test_auth.py::test_login_success PASSED                            [ 20%]
tests/test_auth.py::test_login_invalid_credentials_rejected PASSED       [ 25%]
tests/test_auth.py::test_get_current_user_requires_valid_jwt PASSED      [ 29%]
tests/test_bookings.py::test_booking_endpoints_require_authentication PASSED [ 33%]
tests/test_bookings.py::test_book_tickets_success_decreases_seats_and_stores_snapshot PASSED [ 37%]
tests/test_bookings.py::test_book_tickets_rejects_invalid_ticket_counts_without_changing_seats PASSED [ 41%]
tests/test_bookings.py::test_book_past_event_rejected PASSED             [ 45%]
tests/test_bookings.py::test_add_seats_admin_only PASSED                 [ 50%]
tests/test_bookings.py::test_cancel_booking_ownership_and_double_cancel_rules PASSED [ 54%]
tests/test_bookings.py::test_cancel_booking_after_event_started_rejected PASSED [ 58%]
tests/test_events.py::test_events_require_authentication PASSED          [ 62%]
tests/test_events.py::test_create_event_admin_only PASSED                [ 66%]
tests/test_events.py::test_create_event_rejects_duplicate_event_code PASSED [ 70%]
tests/test_events.py::test_list_upcoming_events_excludes_past_events PASSED [ 75%]
tests/test_events.py::test_search_events_by_filters PASSED               [ 79%]
tests/test_events.py::test_update_event_admin_only_and_unique_code PASSED [ 83%]
tests/test_events.py::test_delete_event_admin_only PASSED                [ 87%]
tests/test_seed_and_health.py::test_health_endpoint PASSED               [ 91%]
tests/test_seed_and_health.py::test_seeders_are_idempotent PASSED        [ 95%]
tests/test_seed_and_health.py::test_missing_booking_and_event_return_404 PASSED [100%]
```

### Coverage Summary
```text
Name                              Stmts   Miss  Cover   Missing
---------------------------------------------------------------
app/__init__.py                       0      0   100%
app/core/__init__.py                  0      0   100%
app/core/config.py                   13      0   100%
app/core/database.py                 22      4    82%   36-40
app/core/datetime_utils.py           11      2    82%   15, 22
app/core/security.py                 44      4    91%   71, 78-79, 86
app/main.py                          25      0   100%
app/models/__init__.py                4      0   100%
app/models/booking.py                16      0   100%
app/models/event.py                  17      0   100%
app/models/user.py                   13      0   100%
app/routers/__init__.py               0      0   100%
app/routers/auth.py                  17      0   100%
app/routers/bookings.py              25      0   100%
app/routers/events.py                29      0   100%
app/schemas/__init__.py               0      0   100%
app/schemas/auth.py                  35      1    97%   21
app/schemas/booking.py               34      0   100%
app/schemas/event.py                 74      4    95%   13, 20, 27, 86
app/seed.py                          27      0   100%
app/services/__init__.py              0      0   100%
app/services/auth_service.py         23      0   100%
app/services/booking_service.py      51      2    96%   49-50
app/services/event_service.py        68      1    99%   109
---------------------------------------------------------------
TOTAL                               548     18    97%
```

---

## 2. Frontend Test Suite (`vitest`)

**Command:**
```bash
cd frontend
npm run test
```

**Result:** `1 test file passed, 6 tests passed in 3.94s`

- `EventCard > enables Book button for upcoming event with seats` — **PASSED**
- `EventCard > disables Book button when event is sold out` — **PASSED**
- `EventCard > disables Book button when event has already started` — **PASSED**
- `BookTicketsModal > calculates total price dynamically and confirms booking count` — **PASSED**
- `MyBookingsView > shows Cancel only for confirmed future bookings` — **PASSED**
- `Navbar role visibility > hides Admin Console for standard users and shows it for admins` — **PASSED**

---

## 3. Production Build & Live End-to-End Verification

- **Frontend TypeScript + Vite Build (`npm run build`):** Succeeded (`dist/` generated cleanly).
- **Live Browser Verification (Headless Chrome CDP):** Verified Sign In, Upcoming Events rendering, Ticket Booking modal & seat count decrement (`120 -> 118`), My Bookings display, and Admin Console table rendering.

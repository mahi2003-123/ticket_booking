import { useCallback, useEffect, useState } from 'react';
import { CalendarDays, Sparkles } from 'lucide-react';
import { api, ApiError } from './api/client';
import { AdminPanel } from './components/AdminPanel';
import { AuthView } from './components/AuthView';
import { BookTicketsModal } from './components/BookTicketsModal';
import { EventCard } from './components/EventCard';
import { EventFilters } from './components/EventFilters';
import { MyBookingsView } from './components/MyBookingsView';
import { Navbar, type ActiveTab } from './components/Navbar';
import { Toast, type ToastMessage } from './components/Toast';
import type {
  AuthResponse,
  BookingItem,
  EventItem,
  EventPayload,
  EventSearchFilters,
  User,
} from './types/api';

const TOKEN_KEY = 'stagepass_token';

const EMPTY_FILTERS: EventSearchFilters = {
  name: '',
  venue: '',
  category: '',
  start_date: '',
  end_date: '',
  min_price: '',
  max_price: '',
};

export function App() {
  const [token, setToken] = useState<string | null>(() => localStorage.getItem(TOKEN_KEY));
  const [user, setUser] = useState<User | null>(null);
  const [bootstrapping, setBootstrapping] = useState<boolean>(Boolean(localStorage.getItem(TOKEN_KEY)));

  const [activeTab, setActiveTab] = useState<ActiveTab>('events');
  const [events, setEvents] = useState<EventItem[]>([]);
  const [eventsLoading, setEventsLoading] = useState<boolean>(false);
  const [filters, setFilters] = useState<EventSearchFilters>(EMPTY_FILTERS);
  const [includePastAdmin, setIncludePastAdmin] = useState<boolean>(false);

  const [bookings, setBookings] = useState<BookingItem[]>([]);
  const [bookingsLoading, setBookingsLoading] = useState<boolean>(false);
  const [cancellingId, setCancellingId] = useState<number | null>(null);

  const [bookingTarget, setBookingTarget] = useState<EventItem | null>(null);
  const [bookingSubmitting, setBookingSubmitting] = useState<boolean>(false);
  const [bookingError, setBookingError] = useState<string | null>(null);

  const [toast, setToast] = useState<ToastMessage | null>(null);

  const showToast = useCallback((type: 'success' | 'error', text: string) => {
    setToast({ id: Date.now(), type, text });
  }, []);

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(null), 4500);
    return () => window.clearTimeout(timer);
  }, [toast]);

  const handleLogout = useCallback(() => {
    localStorage.removeItem(TOKEN_KEY);
    setToken(null);
    setUser(null);
    setEvents([]);
    setBookings([]);
    setActiveTab('events');
  }, []);

  const loadEvents = useCallback(
    async (authToken: string, activeFilters: EventSearchFilters, includePast = false) => {
      setEventsLoading(true);
      try {
        const hasFilters = Object.values(activeFilters).some((v) => v.trim() !== '');
        const data = hasFilters
          ? await api.searchEvents(authToken, activeFilters, includePast)
          : await api.getEvents(authToken, includePast);
        setEvents(data);
      } catch (err) {
        showToast('error', err instanceof ApiError ? err.message : 'Failed to load events');
      } finally {
        setEventsLoading(false);
      }
    },
    [showToast],
  );

  const loadBookings = useCallback(
    async (authToken: string) => {
      setBookingsLoading(true);
      try {
        const data = await api.getMyBookings(authToken);
        setBookings(data);
      } catch (err) {
        showToast('error', err instanceof ApiError ? err.message : 'Failed to load bookings');
      } finally {
        setBookingsLoading(false);
      }
    },
    [showToast],
  );

  // Restore session on mount if JWT is stored
  useEffect(() => {
    if (!token) {
      setBootstrapping(false);
      return;
    }

    let cancelled = false;
    api
      .getMe(token)
      .then((me) => {
        if (cancelled) return;
        setUser(me);
        void loadEvents(token, EMPTY_FILTERS, false);
        void loadBookings(token);
      })
      .catch(() => {
        if (!cancelled) handleLogout();
      })
      .finally(() => {
        if (!cancelled) setBootstrapping(false);
      });

    return () => {
      cancelled = true;
    };
  }, [token, handleLogout, loadEvents, loadBookings]);

  const handleAuthenticated = (auth: AuthResponse) => {
    localStorage.setItem(TOKEN_KEY, auth.access_token);
    setToken(auth.access_token);
    setUser(auth.user);
    setActiveTab('events');
    void loadEvents(auth.access_token, EMPTY_FILTERS, false);
    void loadBookings(auth.access_token);
    showToast('success', `Welcome, ${auth.user.name}!`);
  };

  const handleTabChange = (tab: ActiveTab) => {
    setActiveTab(tab);
    if (!token) return;
    if (tab === 'events') {
      void loadEvents(token, filters, false);
    } else if (tab === 'bookings') {
      void loadBookings(token);
    } else if (tab === 'admin') {
      void loadEvents(token, EMPTY_FILTERS, includePastAdmin);
    }
  };

  const handleConfirmBooking = async (eventId: number, tickets: number) => {
    if (!token) return;
    setBookingError(null);
    setBookingSubmitting(true);
    try {
      const booking = await api.bookTickets(token, eventId, tickets);
      setBookingTarget(null);
      showToast(
        'success',
        `Booked ${booking.tickets} ${booking.tickets === 1 ? 'ticket' : 'tickets'} for ${
          booking.event.name
        } ($${booking.total_price.toFixed(2)})`,
      );
      await Promise.all([loadEvents(token, filters, false), loadBookings(token)]);
    } catch (err) {
      setBookingError(err instanceof ApiError ? err.message : 'Booking failed');
    } finally {
      setBookingSubmitting(false);
    }
  };

  const handleCancelBooking = async (bookingId: number) => {
    if (!token) return;
    setCancellingId(bookingId);
    try {
      const updated = await api.cancelBooking(token, bookingId);
      setBookings((prev) => prev.map((item) => (item.id === bookingId ? updated : item)));
      showToast('success', 'Booking cancelled and seats returned to availability.');
      void loadEvents(token, filters, activeTab === 'admin' && includePastAdmin);
    } catch (err) {
      showToast('error', err instanceof ApiError ? err.message : 'Failed to cancel booking');
    } finally {
      setCancellingId(null);
    }
  };

  const handleCreateEvent = async (payload: EventPayload) => {
    if (!token) return;
    await api.createEvent(token, payload);
    showToast('success', `Event "${payload.name}" created.`);
    await loadEvents(token, EMPTY_FILTERS, includePastAdmin);
  };

  const handleUpdateEvent = async (eventId: number, payload: EventPayload) => {
    if (!token) return;
    await api.updateEvent(token, eventId, payload);
    showToast('success', `Event "${payload.name}" updated.`);
    await loadEvents(token, EMPTY_FILTERS, includePastAdmin);
  };

  const handleDeleteEvent = async (eventId: number) => {
    if (!token) return;
    try {
      await api.deleteEvent(token, eventId);
      showToast('success', 'Event deleted.');
      await loadEvents(token, EMPTY_FILTERS, includePastAdmin);
    } catch (err) {
      showToast('error', err instanceof ApiError ? err.message : 'Failed to delete event');
    }
  };

  const handleAddSeats = async (eventId: number, seats: number) => {
    if (!token) return;
    const updated = await api.addSeats(token, eventId, seats);
    showToast('success', `Added ${seats} seats to ${updated.event_code}.`);
    await loadEvents(token, EMPTY_FILTERS, includePastAdmin);
  };

  if (bootstrapping) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50">
        <div className="flex items-center gap-3 text-sm font-semibold text-slate-600">
          <div className="h-5 w-5 animate-spin rounded-full border-2 border-indigo-600 border-t-transparent" />
          <span>Loading StagePass...</span>
        </div>
      </div>
    );
  }

  if (!user || !token) {
    return (
      <>
        <AuthView onAuthenticated={handleAuthenticated} />
        <Toast toast={toast} onDismiss={() => setToast(null)} />
      </>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <Navbar user={user} activeTab={activeTab} onSelectTab={handleTabChange} onLogout={handleLogout} />

      <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        {activeTab === 'events' && (
          <div className="space-y-7">
            <section className="rounded-3xl bg-gradient-to-r from-indigo-700 via-violet-700 to-indigo-800 px-6 py-8 text-white shadow-lg sm:px-8">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div>
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-xs font-semibold">
                    <Sparkles className="h-3.5 w-3.5" />
                    Upcoming Live Events
                  </span>
                  <h1 className="font-display mt-3 text-2xl font-extrabold sm:text-3xl">
                    Reserve your front-row experience
                  </h1>
                  <p className="mt-1.5 max-w-2xl text-sm text-indigo-100">
                    Explore upcoming concerts, conferences, sports fixtures, and theatre performances.
                  </p>
                </div>
                <div className="rounded-2xl bg-white/10 px-4 py-3 text-right backdrop-blur-xs">
                  <span className="block text-xs text-indigo-200">Events Available</span>
                  <span className="font-display text-2xl font-extrabold">{events.length}</span>
                </div>
              </div>
            </section>

            <EventFilters
              filters={filters}
              onChange={setFilters}
              onSearch={() => void loadEvents(token, filters, false)}
              onReset={() => {
                setFilters(EMPTY_FILTERS);
                void loadEvents(token, EMPTY_FILTERS, false);
              }}
            />

            {eventsLoading ? (
              <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
                {[1, 2, 3].map((idx) => (
                  <div
                    key={idx}
                    className="h-64 animate-pulse rounded-2xl border border-slate-200 bg-white"
                  />
                ))}
              </div>
            ) : events.length === 0 ? (
              <div className="rounded-3xl border border-dashed border-slate-300 bg-white p-12 text-center">
                <CalendarDays className="mx-auto h-10 w-10 text-slate-300" />
                <h2 className="font-display mt-3 text-lg font-bold text-slate-900">
                  No matching upcoming events
                </h2>
                <p className="mt-1 text-sm text-slate-500">
                  Try clearing or adjusting your search filters to see more events.
                </p>
              </div>
            ) : (
              <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
                {events.map((ev) => (
                  <EventCard
                    key={ev.id}
                    event={ev}
                    onBookClick={(selected) => {
                      setBookingError(null);
                      setBookingTarget(selected);
                    }}
                  />
                ))}
              </div>
            )}
          </div>
        )}

        {activeTab === 'bookings' && (
          <div className="space-y-6">
            <div>
              <h1 className="font-display text-2xl font-extrabold text-slate-900">My Bookings</h1>
              <p className="mt-1 text-sm text-slate-500">
                Review your confirmed tickets and cancel upcoming reservations if your plans change.
              </p>
            </div>

            <MyBookingsView
              bookings={bookings}
              loading={bookingsLoading}
              cancellingId={cancellingId}
              onCancelBooking={(id) => void handleCancelBooking(id)}
            />
          </div>
        )}

        {activeTab === 'admin' && user.role === 'admin' && (
          <AdminPanel
            events={events}
            includePast={includePastAdmin}
            onToggleIncludePast={(next) => {
              setIncludePastAdmin(next);
              void loadEvents(token, EMPTY_FILTERS, next);
            }}
            onCreateEvent={handleCreateEvent}
            onUpdateEvent={handleUpdateEvent}
            onDeleteEvent={handleDeleteEvent}
            onAddSeats={handleAddSeats}
          />
        )}
      </main>

      <BookTicketsModal
        event={bookingTarget}
        submitting={bookingSubmitting}
        error={bookingError}
        onClose={() => setBookingTarget(null)}
        onConfirm={(id, count) => void handleConfirmBooking(id, count)}
      />

      <Toast toast={toast} onDismiss={() => setToast(null)} />
    </div>
  );
}

export default App;

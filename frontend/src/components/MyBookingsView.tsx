import { Calendar, MapPin, Ticket, XCircle } from 'lucide-react';
import type { BookingItem } from '../types/api';

interface MyBookingsViewProps {
  bookings: BookingItem[];
  loading: boolean;
  cancellingId: number | null;
  onCancelBooking: (bookingId: number) => void;
}

export function MyBookingsView({
  bookings,
  loading,
  cancellingId,
  onCancelBooking,
}: MyBookingsViewProps) {
  if (loading) {
    return (
      <div className="space-y-4">
        {[1, 2, 3].map((idx) => (
          <div
            key={idx}
            className="h-32 animate-pulse rounded-2xl border border-slate-200 bg-white/70"
          />
        ))}
      </div>
    );
  }

  if (bookings.length === 0) {
    return (
      <div className="rounded-3xl border border-dashed border-slate-300 bg-white p-12 text-center">
        <Ticket className="mx-auto h-10 w-10 text-slate-300" />
        <h3 className="font-display mt-3 text-lg font-bold text-slate-900">No bookings yet</h3>
        <p className="mt-1 text-sm text-slate-500">
          Head over to Upcoming Events to reserve seats for your next experience.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {bookings.map((booking) => {
        const eventDate = new Date(booking.event.date_time);
        const bookedAt = new Date(booking.booked_at);
        const canCancel =
          booking.status === 'confirmed' && eventDate.getTime() > Date.now();
        const isCancelling = cancellingId === booking.id;

        return (
          <article
            key={booking.id}
            className="flex flex-col justify-between gap-4 rounded-2xl border border-slate-200/90 bg-white p-5 shadow-xs sm:flex-row sm:items-center"
          >
            <div className="space-y-2">
              <div className="flex flex-wrap items-center gap-2.5">
                <span className="rounded-lg bg-slate-100 px-2 py-0.5 font-mono text-xs font-semibold text-slate-600">
                  {booking.event.event_code}
                </span>
                <span
                  className={`rounded-full px-2.5 py-0.5 text-xs font-bold uppercase tracking-wider ${
                    booking.status === 'confirmed'
                      ? 'bg-emerald-100 text-emerald-800'
                      : 'bg-slate-200 text-slate-600'
                  }`}
                >
                  {booking.status}
                </span>
                <span className="text-xs text-slate-400">
                  Booked {bookedAt.toLocaleDateString()} at{' '}
                  {bookedAt.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                </span>
              </div>

              <h3 className="font-display text-lg font-bold text-slate-900">
                {booking.event.name}
              </h3>

              <div className="flex flex-wrap gap-x-5 gap-y-1 text-sm text-slate-600">
                <span className="inline-flex items-center gap-1.5">
                  <Calendar className="h-4 w-4 text-indigo-500" />
                  {eventDate.toLocaleString(undefined, {
                    month: 'short',
                    day: 'numeric',
                    year: 'numeric',
                    hour: '2-digit',
                    minute: '2-digit',
                  })}
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <MapPin className="h-4 w-4 text-indigo-500" />
                  {booking.event.venue}
                </span>
              </div>
            </div>

            <div className="flex items-center justify-between gap-6 border-t border-slate-100 pt-3 sm:border-t-0 sm:pt-0">
              <div className="text-left sm:text-right">
                <p className="text-xs text-slate-500">
                  {booking.tickets} {booking.tickets === 1 ? 'ticket' : 'tickets'}
                </p>
                <p className="font-display text-xl font-extrabold text-slate-900">
                  ${booking.total_price.toFixed(2)}
                </p>
              </div>

              {canCancel ? (
                <button
                  type="button"
                  disabled={isCancelling}
                  onClick={() => onCancelBooking(booking.id)}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2 text-sm font-semibold text-rose-700 transition hover:bg-rose-100 disabled:opacity-60"
                >
                  <XCircle className="h-4 w-4" />
                  <span>{isCancelling ? 'Cancelling...' : 'Cancel'}</span>
                </button>
              ) : (
                <span className="rounded-xl bg-slate-100 px-3 py-2 text-xs font-semibold text-slate-500">
                  {booking.status === 'cancelled' ? 'Cancelled' : 'Event Started'}
                </span>
              )}
            </div>
          </article>
        );
      })}
    </div>
  );
}

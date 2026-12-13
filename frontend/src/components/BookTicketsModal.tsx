import { useState, type FormEvent } from 'react';
import { Minus, Plus, Ticket, X } from 'lucide-react';
import type { EventItem } from '../types/api';

interface BookTicketsModalProps {
  event: EventItem | null;
  submitting: boolean;
  error: string | null;
  onClose: () => void;
  onConfirm: (eventId: number, tickets: number) => void;
}

export function BookTicketsModal({
  event,
  submitting,
  error,
  onClose,
  onConfirm,
}: BookTicketsModalProps) {
  const [tickets, setTickets] = useState<number>(1);

  if (!event) return null;

  const maxSeats = Math.max(1, event.seats_available);
  const clampedTickets = Math.min(Math.max(1, Math.floor(tickets || 1)), maxSeats);
  const totalPrice = (event.ticket_price * clampedTickets).toFixed(2);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    onConfirm(event.id, clampedTickets);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="book-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-xs"
    >
      <div className="w-full max-w-md rounded-3xl border border-slate-200 bg-white p-6 shadow-2xl">
        <div className="flex items-start justify-between gap-4">
          <div>
            <span className="font-mono text-xs font-semibold text-indigo-600">
              {event.event_code}
            </span>
            <h2 id="book-modal-title" className="font-display mt-1 text-xl font-bold text-slate-900">
              {event.name}
            </h2>
            <p className="mt-1 text-sm text-slate-500">{event.venue}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close booking dialog"
            className="rounded-xl p-1.5 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {error && (
          <div
            role="alert"
            className="mt-4 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-sm font-medium text-rose-700"
          >
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-6 space-y-5">
          <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
            <div className="flex items-center justify-between text-sm">
              <span className="text-slate-600">Seats Available</span>
              <span className="font-semibold text-slate-900">{event.seats_available}</span>
            </div>
            <div className="mt-2 flex items-center justify-between text-sm">
              <span className="text-slate-600">Price per Ticket</span>
              <span className="font-semibold text-slate-900">${event.ticket_price.toFixed(2)}</span>
            </div>
          </div>

          <div>
            <label htmlFor="ticket-count-input" className="mb-2 block text-sm font-semibold text-slate-700">
              Number of Tickets
            </label>
            <div className="flex items-center gap-3">
              <button
                type="button"
                aria-label="Decrease ticket count"
                onClick={() => setTickets((prev) => Math.max(1, prev - 1))}
                className="flex h-11 w-11 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-700 transition hover:bg-slate-50"
              >
                <Minus className="h-4 w-4" />
              </button>
              <input
                id="ticket-count-input"
                type="number"
                min={1}
                max={event.seats_available}
                step={1}
                value={clampedTickets}
                onChange={(e) => setTickets(Number(e.target.value))}
                className="h-11 w-full rounded-xl border border-slate-200 text-center text-base font-bold text-slate-900 outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20"
              />
              <button
                type="button"
                aria-label="Increase ticket count"
                onClick={() => setTickets((prev) => Math.min(maxSeats, prev + 1))}
                className="flex h-11 w-11 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-700 transition hover:bg-slate-50"
              >
                <Plus className="h-4 w-4" />
              </button>
            </div>
          </div>

          <div className="flex items-center justify-between rounded-2xl bg-indigo-50 px-4 py-3.5">
            <span className="text-sm font-semibold text-indigo-900">Total Amount</span>
            <span className="font-display text-2xl font-extrabold text-indigo-700">
              ${totalPrice}
            </span>
          </div>

          <div className="flex gap-3">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white shadow-md shadow-indigo-600/20 transition hover:bg-indigo-700 disabled:opacity-60"
            >
              <Ticket className="h-4 w-4" />
              <span>{submitting ? 'Booking...' : 'Confirm Booking'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

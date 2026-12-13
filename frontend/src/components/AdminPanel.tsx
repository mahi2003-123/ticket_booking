import { useState, type FormEvent } from 'react';
import { Armchair, Pencil, Plus, Trash2, X } from 'lucide-react';
import type { EventItem, EventPayload } from '../types/api';

interface AdminPanelProps {
  events: EventItem[];
  includePast: boolean;
  onToggleIncludePast: (next: boolean) => void;
  onCreateEvent: (payload: EventPayload) => Promise<void>;
  onUpdateEvent: (eventId: number, payload: EventPayload) => Promise<void>;
  onDeleteEvent: (eventId: number) => Promise<void>;
  onAddSeats: (eventId: number, seats: number) => Promise<void>;
}

const DEFAULT_FORM: EventPayload = {
  event_code: '',
  name: '',
  venue: '',
  category: 'concert',
  date_time: '',
  ticket_price: 50,
  seats_available: 100,
};

function toLocalDateTimeInput(isoString: string): string {
  const date = new Date(isoString);
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(
    date.getHours(),
  )}:${pad(date.getMinutes())}`;
}

export function AdminPanel({
  events,
  includePast,
  onToggleIncludePast,
  onCreateEvent,
  onUpdateEvent,
  onDeleteEvent,
  onAddSeats,
}: AdminPanelProps) {
  const [formOpen, setFormOpen] = useState(false);
  const [editingEvent, setEditingEvent] = useState<EventItem | null>(null);
  const [form, setForm] = useState<EventPayload>(DEFAULT_FORM);
  const [formError, setFormError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const [seatTarget, setSeatTarget] = useState<EventItem | null>(null);
  const [seatsToAdd, setSeatsToAdd] = useState<number>(25);
  const [seatError, setSeatError] = useState<string | null>(null);

  const openCreateModal = () => {
    const nextWeek = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);
    setEditingEvent(null);
    setForm({
      ...DEFAULT_FORM,
      date_time: toLocalDateTimeInput(nextWeek.toISOString()),
    });
    setFormError(null);
    setFormOpen(true);
  };

  const openEditModal = (ev: EventItem) => {
    setEditingEvent(ev);
    setForm({
      event_code: ev.event_code,
      name: ev.name,
      venue: ev.venue,
      category: ev.category,
      date_time: toLocalDateTimeInput(ev.date_time),
      ticket_price: ev.ticket_price,
      seats_available: ev.seats_available,
    });
    setFormError(null);
    setFormOpen(true);
  };

  const handleSaveEvent = async (e: FormEvent) => {
    e.preventDefault();
    setFormError(null);
    setSaving(true);
    try {
      const payload: EventPayload = {
        ...form,
        date_time: new Date(form.date_time).toISOString(),
        ticket_price: Number(form.ticket_price),
        seats_available: Math.floor(Number(form.seats_available)),
      };
      if (editingEvent) {
        await onUpdateEvent(editingEvent.id, payload);
      } else {
        await onCreateEvent(payload);
      }
      setFormOpen(false);
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Failed to save event');
    } finally {
      setSaving(false);
    }
  };

  const handleAddSeatsSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!seatTarget) return;
    setSeatError(null);
    setSaving(true);
    try {
      await onAddSeats(seatTarget.id, Math.floor(Number(seatsToAdd)));
      setSeatTarget(null);
    } catch (err) {
      setSeatError(err instanceof Error ? err.message : 'Failed to add seats');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
        <div>
          <h2 className="font-display text-xl font-bold text-slate-900">Event Management Console</h2>
          <p className="text-sm text-slate-500">
            Create new events, update schedules or prices, replenish seats, and remove cancelled listings.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <label className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-700">
            <input
              type="checkbox"
              checked={includePast}
              onChange={(e) => onToggleIncludePast(e.target.checked)}
              className="rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
            />
            <span>Show Past Events</span>
          </label>
          <button
            type="button"
            onClick={openCreateModal}
            className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-700"
          >
            <Plus className="h-4 w-4" />
            <span>Add Event</span>
          </button>
        </div>
      </div>

      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs">
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
            <thead className="bg-slate-50 text-xs font-semibold uppercase tracking-wider text-slate-500">
              <tr>
                <th className="px-4 py-3.5">Code</th>
                <th className="px-4 py-3.5">Event</th>
                <th className="px-4 py-3.5">Category</th>
                <th className="px-4 py-3.5">Date &amp; Time</th>
                <th className="px-4 py-3.5">Price</th>
                <th className="px-4 py-3.5">Seats</th>
                <th className="px-4 py-3.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {events.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-4 py-10 text-center text-slate-500">
                    No events found. Click &ldquo;Add Event&rdquo; to create your first listing.
                  </td>
                </tr>
              ) : (
                events.map((ev) => (
                  <tr key={ev.id} className="hover:bg-slate-50/70">
                    <td className="whitespace-nowrap px-4 py-3.5 font-mono text-xs font-semibold text-indigo-700">
                      {ev.event_code}
                    </td>
                    <td className="px-4 py-3.5">
                      <div className="font-semibold text-slate-900">{ev.name}</div>
                      <div className="text-xs text-slate-500">{ev.venue}</div>
                    </td>
                    <td className="whitespace-nowrap px-4 py-3.5 capitalize text-slate-700">
                      {ev.category}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3.5 text-slate-600">
                      {new Date(ev.date_time).toLocaleString(undefined, {
                        month: 'short',
                        day: 'numeric',
                        year: 'numeric',
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3.5 font-semibold text-slate-900">
                      ${ev.ticket_price.toFixed(2)}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3.5 font-semibold text-slate-900">
                      {ev.seats_available}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3.5 text-right">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => {
                            setSeatTarget(ev);
                            setSeatsToAdd(25);
                            setSeatError(null);
                          }}
                          title="Add Seats"
                          className="inline-flex items-center gap-1 rounded-lg border border-emerald-200 bg-emerald-50 px-2.5 py-1.5 text-xs font-semibold text-emerald-700 transition hover:bg-emerald-100"
                        >
                          <Armchair className="h-3.5 w-3.5" />
                          <span>+ Seats</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => openEditModal(ev)}
                          title="Edit Event"
                          className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-100"
                        >
                          <Pencil className="h-3.5 w-3.5" />
                          <span>Edit</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            if (window.confirm(`Delete event "${ev.name}" (${ev.event_code})?`)) {
                              void onDeleteEvent(ev.id);
                            }
                          }}
                          title="Delete Event"
                          className="inline-flex items-center gap-1 rounded-lg border border-rose-200 bg-rose-50 px-2.5 py-1.5 text-xs font-semibold text-rose-700 transition hover:bg-rose-100"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                          <span>Delete</span>
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Add / Edit Event Modal */}
      {formOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="admin-event-modal-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-xs"
        >
          <div className="w-full max-w-lg rounded-3xl border border-slate-200 bg-white p-6 shadow-2xl">
            <div className="flex items-center justify-between">
              <h3 id="admin-event-modal-title" className="font-display text-xl font-bold text-slate-900">
                {editingEvent ? `Edit ${editingEvent.event_code}` : 'Create New Event'}
              </h3>
              <button
                type="button"
                onClick={() => setFormOpen(false)}
                aria-label="Close event form"
                className="rounded-xl p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {formError && (
              <div
                role="alert"
                className="mt-4 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-sm font-medium text-rose-700"
              >
                {formError}
              </div>
            )}

            <form onSubmit={handleSaveEvent} className="mt-5 grid gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="ev-code" className="mb-1 block text-xs font-semibold text-slate-700">
                  Event Code
                </label>
                <input
                  id="ev-code"
                  type="text"
                  required
                  minLength={2}
                  value={form.event_code}
                  onChange={(e) => setForm({ ...form, event_code: e.target.value })}
                  placeholder="CON-2026-09"
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm uppercase outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20"
                />
              </div>

              <div>
                <label htmlFor="ev-cat" className="mb-1 block text-xs font-semibold text-slate-700">
                  Category
                </label>
                <select
                  id="ev-cat"
                  value={form.category}
                  onChange={(e) => setForm({ ...form, category: e.target.value })}
                  className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm capitalize outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20"
                >
                  <option value="concert">Concert</option>
                  <option value="conference">Conference</option>
                  <option value="sports">Sports</option>
                  <option value="theatre">Theatre</option>
                </select>
              </div>

              <div className="sm:col-span-2">
                <label htmlFor="ev-name" className="mb-1 block text-xs font-semibold text-slate-700">
                  Event Name
                </label>
                <input
                  id="ev-name"
                  type="text"
                  required
                  minLength={2}
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  placeholder="Symphony Under the Stars"
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20"
                />
              </div>

              <div className="sm:col-span-2">
                <label htmlFor="ev-venue" className="mb-1 block text-xs font-semibold text-slate-700">
                  Venue
                </label>
                <input
                  id="ev-venue"
                  type="text"
                  required
                  minLength={2}
                  value={form.venue}
                  onChange={(e) => setForm({ ...form, venue: e.target.value })}
                  placeholder="Grand Civic Amphitheatre"
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20"
                />
              </div>

              <div className="sm:col-span-2">
                <label htmlFor="ev-dt" className="mb-1 block text-xs font-semibold text-slate-700">
                  Date &amp; Time
                </label>
                <input
                  id="ev-dt"
                  type="datetime-local"
                  required
                  value={form.date_time}
                  onChange={(e) => setForm({ ...form, date_time: e.target.value })}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20"
                />
              </div>

              <div>
                <label htmlFor="ev-price" className="mb-1 block text-xs font-semibold text-slate-700">
                  Ticket Price ($)
                </label>
                <input
                  id="ev-price"
                  type="number"
                  required
                  min={0}
                  step="0.01"
                  value={form.ticket_price}
                  onChange={(e) => setForm({ ...form, ticket_price: Number(e.target.value) })}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20"
                />
              </div>

              <div>
                <label htmlFor="ev-seats" className="mb-1 block text-xs font-semibold text-slate-700">
                  Seats Available
                </label>
                <input
                  id="ev-seats"
                  type="number"
                  required
                  min={0}
                  step={1}
                  value={form.seats_available}
                  onChange={(e) => setForm({ ...form, seats_available: Number(e.target.value) })}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20"
                />
              </div>

              <div className="mt-2 flex gap-3 sm:col-span-2">
                <button
                  type="button"
                  onClick={() => setFormOpen(false)}
                  className="flex-1 rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="flex-1 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-indigo-700 disabled:opacity-60"
                >
                  {saving ? 'Saving...' : editingEvent ? 'Save Changes' : 'Create Event'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Add Seats Modal */}
      {seatTarget && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="add-seats-modal-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-xs"
        >
          <div className="w-full max-w-sm rounded-3xl border border-slate-200 bg-white p-6 shadow-2xl">
            <div className="flex items-center justify-between">
              <h3 id="add-seats-modal-title" className="font-display text-lg font-bold text-slate-900">
                Add Seats — {seatTarget.event_code}
              </h3>
              <button
                type="button"
                onClick={() => setSeatTarget(null)}
                aria-label="Close add seats dialog"
                className="rounded-xl p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <p className="mt-1 text-sm text-slate-500">
              Current availability: <strong>{seatTarget.seats_available}</strong> seats
            </p>

            {seatError && (
              <div
                role="alert"
                className="mt-3 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-700"
              >
                {seatError}
              </div>
            )}

            <form onSubmit={handleAddSeatsSubmit} className="mt-4 space-y-4">
              <div>
                <label htmlFor="seats-to-add" className="mb-1 block text-xs font-semibold text-slate-700">
                  Seats to Add
                </label>
                <input
                  id="seats-to-add"
                  type="number"
                  required
                  min={1}
                  step={1}
                  value={seatsToAdd}
                  onChange={(e) => setSeatsToAdd(Number(e.target.value))}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm font-semibold outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20"
                />
              </div>

              <div className="flex gap-3">
                <button
                  type="button"
                  onClick={() => setSeatTarget(null)}
                  className="flex-1 rounded-xl border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="flex-1 rounded-xl bg-emerald-600 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-700 disabled:opacity-60"
                >
                  {saving ? 'Adding...' : 'Add Seats'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

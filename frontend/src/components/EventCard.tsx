import { Calendar, MapPin, Tag, Ticket, Users } from 'lucide-react';
import type { EventItem } from '../types/api';

interface EventCardProps {
  event: EventItem;
  onBookClick: (event: EventItem) => void;
}

const CATEGORY_STYLES: Record<string, string> = {
  concert: 'bg-violet-100 text-violet-800 border-violet-200',
  conference: 'bg-sky-100 text-sky-800 border-sky-200',
  sports: 'bg-emerald-100 text-emerald-800 border-emerald-200',
  theatre: 'bg-amber-100 text-amber-800 border-amber-200',
};

export function EventCard({ event, onBookClick }: EventCardProps) {
  const eventDate = new Date(event.date_time);
  const hasStarted = eventDate.getTime() <= Date.now();
  const isSoldOut = event.seats_available <= 0;
  const isDisabled = hasStarted || isSoldOut;

  const badgeStyle =
    CATEGORY_STYLES[event.category.toLowerCase()] ?? 'bg-slate-100 text-slate-800 border-slate-200';

  const formattedDate = eventDate.toLocaleString(undefined, {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });

  return (
    <article className="stagepass-card-hover flex flex-col justify-between rounded-2xl border border-slate-200/90 bg-white p-5 shadow-xs hover:shadow-md">
      <div>
        <div className="flex items-start justify-between gap-3">
          <span
            className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-semibold capitalize ${badgeStyle}`}
          >
            <Tag className="h-3 w-3" />
            {event.category}
          </span>
          <span className="rounded-lg bg-slate-100 px-2 py-1 font-mono text-xs font-semibold text-slate-600">
            {event.event_code}
          </span>
        </div>

        <h3 className="font-display mt-3.5 text-lg font-bold leading-snug text-slate-900">
          {event.name}
        </h3>

        <div className="mt-3 space-y-2 text-sm text-slate-600">
          <div className="flex items-center gap-2">
            <Calendar className="h-4 w-4 shrink-0 text-indigo-500" />
            <span>{formattedDate}</span>
          </div>
          <div className="flex items-center gap-2">
            <MapPin className="h-4 w-4 shrink-0 text-indigo-500" />
            <span>{event.venue}</span>
          </div>
          <div className="flex items-center gap-2">
            <Users className="h-4 w-4 shrink-0 text-indigo-500" />
            <span>
              {isSoldOut ? (
                <span className="font-semibold text-rose-600">Sold Out</span>
              ) : (
                <>
                  <strong className="text-slate-900">{event.seats_available}</strong> seats left
                </>
              )}
            </span>
          </div>
        </div>
      </div>

      <div className="mt-5 flex items-center justify-between border-t border-slate-100 pt-4">
        <div>
          <span className="block text-xs text-slate-500">Ticket Price</span>
          <span className="font-display text-xl font-extrabold text-slate-900">
            ${event.ticket_price.toFixed(2)}
          </span>
        </div>

        <button
          type="button"
          disabled={isDisabled}
          onClick={() => onBookClick(event)}
          className={`inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold transition ${
            isDisabled
              ? 'cursor-not-allowed bg-slate-100 text-slate-400'
              : 'bg-indigo-600 text-white shadow-sm shadow-indigo-600/20 hover:bg-indigo-700'
          }`}
        >
          <Ticket className="h-4 w-4" />
          <span>{hasStarted ? 'Started' : isSoldOut ? 'Sold Out' : 'Book'}</span>
        </button>
      </div>
    </article>
  );
}

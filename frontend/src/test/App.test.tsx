import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { BookTicketsModal } from '../components/BookTicketsModal';
import { EventCard } from '../components/EventCard';
import { MyBookingsView } from '../components/MyBookingsView';
import { Navbar } from '../components/Navbar';
import type { BookingItem, EventItem, User } from '../types/api';

const futureIso = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString();
const pastIso = new Date(Date.now() - 2 * 24 * 60 * 60 * 1000).toISOString();

const baseEvent: EventItem = {
  id: 1,
  event_code: 'CON-101',
  name: 'Neon Symphony',
  venue: 'Grand Hall',
  category: 'concert',
  date_time: futureIso,
  ticket_price: 50,
  seats_available: 12,
  created_at: pastIso,
};

describe('EventCard', () => {
  it('enables Book button for upcoming event with seats', () => {
    const onBook = vi.fn();
    render(<EventCard event={baseEvent} onBookClick={onBook} />);

    const btn = screen.getByRole('button', { name: /book/i });
    expect(btn).toBeEnabled();
    fireEvent.click(btn);
    expect(onBook).toHaveBeenCalledWith(baseEvent);
  });

  it('disables Book button when event is sold out', () => {
    render(<EventCard event={{ ...baseEvent, seats_available: 0 }} onBookClick={vi.fn()} />);

    const btn = screen.getByRole('button', { name: /sold out/i });
    expect(btn).toBeDisabled();
  });

  it('disables Book button when event has already started', () => {
    render(<EventCard event={{ ...baseEvent, date_time: pastIso }} onBookClick={vi.fn()} />);

    const btn = screen.getByRole('button', { name: /started/i });
    expect(btn).toBeDisabled();
  });
});

describe('BookTicketsModal', () => {
  it('calculates total price dynamically and confirms booking count', () => {
    const onConfirm = vi.fn();
    render(
      <BookTicketsModal
        event={baseEvent}
        submitting={false}
        error={null}
        onClose={vi.fn()}
        onConfirm={onConfirm}
      />,
    );

    expect(screen.getAllByText('$50.00')).toHaveLength(2);
    fireEvent.click(screen.getByRole('button', { name: /increase ticket count/i }));
    expect(screen.getByText('$100.00')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /confirm booking/i }));
    expect(onConfirm).toHaveBeenCalledWith(1, 2);
  });
});

describe('MyBookingsView', () => {
  it('shows Cancel only for confirmed future bookings', () => {
    const bookings: BookingItem[] = [
      {
        id: 10,
        user_id: 1,
        event_id: 1,
        tickets: 2,
        total_price: 100,
        booked_at: pastIso,
        status: 'confirmed',
        event: {
          id: 1,
          event_code: 'CON-101',
          name: 'Upcoming Concert',
          venue: 'Grand Hall',
          category: 'concert',
          date_time: futureIso,
          ticket_price: 50,
        },
      },
      {
        id: 11,
        user_id: 1,
        event_id: 2,
        tickets: 1,
        total_price: 50,
        booked_at: pastIso,
        status: 'cancelled',
        event: {
          id: 2,
          event_code: 'CON-102',
          name: 'Cancelled Show',
          venue: 'Studio',
          category: 'concert',
          date_time: futureIso,
          ticket_price: 50,
        },
      },
    ];

    const onCancel = vi.fn();
    render(
      <MyBookingsView
        bookings={bookings}
        loading={false}
        cancellingId={null}
        onCancelBooking={onCancel}
      />,
    );

    const cancelButtons = screen.getAllByRole('button', { name: /^cancel$/i });
    expect(cancelButtons).toHaveLength(1);
    fireEvent.click(cancelButtons[0]);
    expect(onCancel).toHaveBeenCalledWith(10);
  });
});

describe('Navbar role visibility', () => {
  const regularUser: User = {
    id: 1,
    name: 'Regular',
    email: 'user@example.com',
    role: 'user',
    created_at: pastIso,
  };

  it('hides Admin Console for standard users and shows it for admins', () => {
    const { rerender } = render(
      <Navbar user={regularUser} activeTab="events" onSelectTab={vi.fn()} onLogout={vi.fn()} />,
    );
    expect(screen.queryByRole('button', { name: /admin console/i })).not.toBeInTheDocument();

    rerender(
      <Navbar
        user={{ ...regularUser, role: 'admin' }}
        activeTab="events"
        onSelectTab={vi.fn()}
        onLogout={vi.fn()}
      />,
    );
    expect(screen.getByRole('button', { name: /admin console/i })).toBeInTheDocument();
  });
});

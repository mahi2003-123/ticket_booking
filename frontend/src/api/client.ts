import type {
  AuthResponse,
  BookingItem,
  EventItem,
  EventPayload,
  EventSearchFilters,
  User,
} from '../types/api';

const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL as string | undefined)?.replace(/\/$/, '') ?? '';

export class ApiError extends Error {
  status: number;

  constructor(message: string, status: number) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
  }
}

async function request<T>(
  path: string,
  options: RequestInit = {},
  token?: string | null,
): Promise<T> {
  const headers = new Headers(options.headers);
  if (options.body && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }
  if (token) {
    headers.set('Authorization', `Bearer ${token}`);
  }

  const response = await fetch(`${API_BASE_URL}${path}`, {
    ...options,
    headers,
  });

  if (!response.ok) {
    let errorMessage = `Request failed with status ${response.status}`;
    try {
      const body = (await response.json()) as { detail?: string | Array<{ msg?: string }> };
      if (typeof body.detail === 'string') {
        errorMessage = body.detail;
      } else if (Array.isArray(body.detail) && body.detail.length > 0) {
        errorMessage = body.detail.map((item) => item.msg ?? 'Validation error').join('; ');
      }
    } catch {
      // Preserve fallback error message when response body is not JSON
    }
    throw new ApiError(errorMessage, response.status);
  }

  return (await response.json()) as T;
}

export const api = {
  register(payload: { name: string; email: string; password: string }): Promise<AuthResponse> {
    return request<AuthResponse>('/api/auth/register', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  login(payload: { email: string; password: string }): Promise<AuthResponse> {
    return request<AuthResponse>('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  getMe(token: string): Promise<User> {
    return request<User>('/api/auth/me', {}, token);
  },

  getEvents(token: string, includePast = false): Promise<EventItem[]> {
    const query = includePast ? '?include_past=true' : '';
    return request<EventItem[]>(`/api/events${query}`, {}, token);
  },

  searchEvents(
    token: string,
    filters: Partial<EventSearchFilters>,
    includePast = false,
  ): Promise<EventItem[]> {
    const params = new URLSearchParams();
    if (filters.name?.trim()) params.set('name', filters.name.trim());
    if (filters.venue?.trim()) params.set('venue', filters.venue.trim());
    if (filters.category?.trim()) params.set('category', filters.category.trim());
    if (filters.start_date) params.set('start_date', new Date(filters.start_date).toISOString());
    if (filters.end_date) {
      const end = new Date(filters.end_date);
      end.setHours(23, 59, 59, 999);
      params.set('end_date', end.toISOString());
    }
    if (filters.min_price !== undefined && filters.min_price !== '') {
      params.set('min_price', filters.min_price);
    }
    if (filters.max_price !== undefined && filters.max_price !== '') {
      params.set('max_price', filters.max_price);
    }
    if (includePast) params.set('include_past', 'true');

    const queryString = params.toString();
    const path = queryString ? `/api/events/search?${queryString}` : '/api/events';
    return request<EventItem[]>(path, {}, token);
  },

  createEvent(token: string, payload: EventPayload): Promise<EventItem> {
    return request<EventItem>(
      '/api/events',
      {
        method: 'POST',
        body: JSON.stringify(payload),
      },
      token,
    );
  },

  updateEvent(token: string, eventId: number, payload: Partial<EventPayload>): Promise<EventItem> {
    return request<EventItem>(
      `/api/events/${eventId}`,
      {
        method: 'PUT',
        body: JSON.stringify(payload),
      },
      token,
    );
  },

  deleteEvent(token: string, eventId: number): Promise<{ message: string }> {
    return request<{ message: string }>(
      `/api/events/${eventId}`,
      { method: 'DELETE' },
      token,
    );
  },

  addSeats(token: string, eventId: number, seats: number): Promise<EventItem> {
    return request<EventItem>(
      `/api/events/${eventId}/add-seats`,
      {
        method: 'POST',
        body: JSON.stringify({ seats }),
      },
      token,
    );
  },

  bookTickets(token: string, eventId: number, tickets: number): Promise<BookingItem> {
    return request<BookingItem>(
      `/api/events/${eventId}/book`,
      {
        method: 'POST',
        body: JSON.stringify({ tickets }),
      },
      token,
    );
  },

  getMyBookings(token: string): Promise<BookingItem[]> {
    return request<BookingItem[]>('/api/bookings/me', {}, token);
  },

  cancelBooking(token: string, bookingId: number): Promise<BookingItem> {
    return request<BookingItem>(
      `/api/bookings/${bookingId}/cancel`,
      { method: 'POST' },
      token,
    );
  },
};

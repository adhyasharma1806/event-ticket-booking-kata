import type { AuthResponse, Booking, EventItem, User } from '../types';

const TOKEN_KEY = 'ticketly.token';

export function readToken(): string | null {
  return localStorage.getItem(TOKEN_KEY);
}

export function writeToken(token: string | null): void {
  if (token) {
    localStorage.setItem(TOKEN_KEY, token);
  } else {
    localStorage.removeItem(TOKEN_KEY);
  }
}

/** The API answers failures with { error: { code, message } }. */
export class ApiError extends Error {
  constructor(
    readonly status: number,
    readonly code: string,
    message: string,
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

async function request<T>(path: string, init: RequestInit = {}): Promise<T> {
  const token = readToken();
  const headers: Record<string, string> = { ...(init.headers as Record<string, string>) };
  if (init.body) headers['Content-Type'] = 'application/json';
  if (token) headers.Authorization = `Bearer ${token}`;

  const response = await fetch(`/api${path}`, { ...init, headers });

  if (response.status === 204) {
    return undefined as T;
  }

  const payload = await response.json().catch(() => null);
  if (!response.ok) {
    const error = payload?.error ?? {};
    throw new ApiError(response.status, error.code ?? 'REQUEST_FAILED', error.message ?? 'Something went wrong.');
  }
  return payload as T;
}

export interface EventPayload {
  code: string;
  name: string;
  venue: string;
  category: string;
  startsAt: string;
  ticketPrice: number;
  seatsAvailable: number;
}

export interface SearchParams {
  name?: string;
  venue?: string;
  category?: string;
  from?: string;
  to?: string;
  minPrice?: number;
  maxPrice?: number;
  [key: string]: string | number | undefined;
}

function toQuery(params: Record<string, string | number | undefined>): string {
  const search = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== '') search.set(key, String(value));
  }
  const query = search.toString();
  return query ? `?${query}` : '';
}

export const api = {
  register: (body: { name: string; email: string; password: string }) =>
    request<AuthResponse>('/auth/register', { method: 'POST', body: JSON.stringify(body) }),

  login: (body: { email: string; password: string }) =>
    request<AuthResponse>('/auth/login', { method: 'POST', body: JSON.stringify(body) }),

  me: () => request<{ user: User }>('/auth/me'),

  listEvents: (includePast = false) =>
    request<{ events: EventItem[] }>(`/events${includePast ? '?includePast=true' : ''}`),

  searchEvents: (params: SearchParams) => request<{ events: EventItem[] }>(`/events/search${toQuery(params)}`),

  createEvent: (body: EventPayload) =>
    request<{ event: EventItem }>('/events', { method: 'POST', body: JSON.stringify(body) }),

  updateEvent: (id: string, body: Partial<EventPayload>) =>
    request<{ event: EventItem }>(`/events/${id}`, { method: 'PUT', body: JSON.stringify(body) }),

  deleteEvent: (id: string) => request<void>(`/events/${id}`, { method: 'DELETE' }),

  addSeats: (id: string, seats: number) =>
    request<{ event: EventItem }>(`/events/${id}/add-seats`, { method: 'POST', body: JSON.stringify({ seats }) }),

  book: (id: string, tickets: number) =>
    request<{ booking: Booking }>(`/events/${id}/book`, { method: 'POST', body: JSON.stringify({ tickets }) }),

  myBookings: () => request<{ bookings: Booking[] }>('/bookings/me'),

  cancelBooking: (id: string) => request<{ booking: Booking }>(`/bookings/${id}/cancel`, { method: 'POST' }),
};

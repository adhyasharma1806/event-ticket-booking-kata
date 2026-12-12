export type Role = 'user' | 'admin';

export interface User {
  id: string;
  name?: string;
  email: string;
  role: Role;
  createdAt?: string;
}

export interface EventItem {
  id: string;
  code: string;
  name: string;
  venue: string;
  category: string;
  startsAt: string;
  ticketPrice: number;
  seatsAvailable: number;
  createdAt: string;
  updatedAt: string;
}

export interface Booking {
  id: string;
  eventId: string;
  tickets: number;
  pricePerTicket: number;
  totalPrice: number;
  status: 'confirmed' | 'cancelled';
  bookedAt: string;
  cancelledAt: string | null;
  canCancel: boolean;
  event: EventItem;
}

export interface AuthResponse {
  token: string;
  user: User;
}

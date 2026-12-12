import { buildApi, validEvent } from '../helpers/api';

async function seedEvent(api: ReturnType<typeof buildApi>, overrides: Record<string, unknown> = {}) {
  const admin = await api.adminToken();
  const created = await api.post('/api/events', { ...validEvent, ...overrides }, admin);
  return { admin, event: created.body.event as { id: string; seatsAvailable: number } };
}

describe('bookings API', () => {
  it('books tickets and reduces the seats available', async () => {
    const api = buildApi();
    const { event } = await seedEvent(api, { seatsAvailable: 10 });
    const token = await api.userToken();

    const response = await api.post(`/api/events/${event.id}/book`, { tickets: 3 }, token);

    expect(response.status).toBe(201);
    expect(response.body.booking).toMatchObject({ tickets: 3, totalPrice: 4500, status: 'confirmed', canCancel: true });
    expect(response.body.booking.event.seatsAvailable).toBe(7);
  });

  it('rejects more tickets than are available and leaves the seats untouched', async () => {
    const api = buildApi();
    const { event } = await seedEvent(api, { seatsAvailable: 2 });
    const token = await api.userToken();

    const response = await api.post(`/api/events/${event.id}/book`, { tickets: 3 }, token);
    const after = await api.get(`/api/events/${event.id}`, token);

    expect(response.status).toBe(409);
    expect(response.body.error.code).toBe('NOT_ENOUGH_SEATS');
    expect(after.body.event.seatsAvailable).toBe(2);
  });

  it.each([0, -1, 1.5])('rejects the ticket count %p with 400', async (tickets) => {
    const api = buildApi();
    const { event } = await seedEvent(api);
    const token = await api.userToken();

    const response = await api.post(`/api/events/${event.id}/book`, { tickets }, token);

    expect(response.status).toBe(400);
  });

  it('refuses to book an event that has already started', async () => {
    const api = buildApi();
    const { event } = await seedEvent(api, { startsAt: '2026-12-01T10:00:00.000Z' });
    const token = await api.userToken();

    const response = await api.post(`/api/events/${event.id}/book`, { tickets: 1 }, token);

    expect(response.status).toBe(409);
    expect(response.body.error.code).toBe('EVENT_ALREADY_STARTED');
  });

  it('requires a token to book', async () => {
    const api = buildApi();
    const { event } = await seedEvent(api);

    const response = await api.post(`/api/events/${event.id}/book`, { tickets: 1 });

    expect(response.status).toBe(401);
  });

  it('lists only my bookings', async () => {
    const api = buildApi();
    const { event } = await seedEvent(api, { seatsAvailable: 10 });
    const mine = await api.userToken('mine@example.com');
    const theirs = await api.userToken('theirs@example.com');
    await api.post(`/api/events/${event.id}/book`, { tickets: 2 }, mine);
    await api.post(`/api/events/${event.id}/book`, { tickets: 1 }, theirs);

    const response = await api.get('/api/bookings/me', mine);

    expect(response.status).toBe(200);
    expect(response.body.bookings).toHaveLength(1);
    expect(response.body.bookings[0].tickets).toBe(2);
  });

  it('cancels my booking and returns the seats', async () => {
    const api = buildApi();
    const { event } = await seedEvent(api, { seatsAvailable: 10 });
    const token = await api.userToken();
    const booking = await api.post(`/api/events/${event.id}/book`, { tickets: 4 }, token);

    const response = await api.post(`/api/bookings/${booking.body.booking.id}/cancel`, {}, token);
    const after = await api.get(`/api/events/${event.id}`, token);

    expect(response.status).toBe(200);
    expect(response.body.booking.status).toBe('cancelled');
    expect(response.body.booking.canCancel).toBe(false);
    expect(after.body.event.seatsAvailable).toBe(10);
  });

  it('refuses a cancel from another user with 403', async () => {
    const api = buildApi();
    const { event } = await seedEvent(api);
    const owner = await api.userToken('owner@example.com');
    const stranger = await api.userToken('stranger@example.com');
    const booking = await api.post(`/api/events/${event.id}/book`, { tickets: 1 }, owner);

    const response = await api.post(`/api/bookings/${booking.body.booking.id}/cancel`, {}, stranger);

    expect(response.status).toBe(403);
  });

  it('refuses a second cancel with 409', async () => {
    const api = buildApi();
    const { event } = await seedEvent(api);
    const token = await api.userToken();
    const booking = await api.post(`/api/events/${event.id}/book`, { tickets: 1 }, token);

    await api.post(`/api/bookings/${booking.body.booking.id}/cancel`, {}, token);
    const second = await api.post(`/api/bookings/${booking.body.booking.id}/cancel`, {}, token);

    expect(second.status).toBe(409);
    expect(second.body.error.code).toBe('BOOKING_ALREADY_CANCELLED');
  });
});

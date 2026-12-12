import { buildApi, validEvent } from '../helpers/api';

describe('events API', () => {
  it('requires a token for every events endpoint', async () => {
    const api = buildApi();

    expect((await api.get('/api/events')).status).toBe(401);
    expect((await api.get('/api/events/search?name=kata')).status).toBe(401);
    expect((await api.post('/api/events', validEvent)).status).toBe(401);
  });

  it('lets an admin create an event', async () => {
    const api = buildApi();
    const token = await api.adminToken();

    const response = await api.post('/api/events', validEvent, token);

    expect(response.status).toBe(201);
    expect(response.body.event).toMatchObject({
      code: 'KATA-2027',
      name: 'Kata Live',
      ticketPrice: 1500,
      seatsAvailable: 100,
    });
  });

  it('refuses event creation to a regular user with 403', async () => {
    const api = buildApi();
    const token = await api.userToken();

    const response = await api.post('/api/events', validEvent, token);

    expect(response.status).toBe(403);
    expect(response.body.error.code).toBe('FORBIDDEN');
  });

  it('rejects a duplicate event code with 409 and a clear message', async () => {
    const api = buildApi();
    const token = await api.adminToken();
    await api.post('/api/events', validEvent, token);

    const response = await api.post('/api/events', { ...validEvent, code: 'kata-2027' }, token);

    expect(response.status).toBe(409);
    expect(response.body.error.code).toBe('EVENT_CODE_TAKEN');
  });

  it('rejects a malformed payload with 400', async () => {
    const api = buildApi();
    const token = await api.adminToken();

    const response = await api.post('/api/events', { ...validEvent, startsAt: 'soon' }, token);

    expect(response.status).toBe(400);
    expect(response.body.error.message).toMatch(/date and time/i);
  });

  it('lists upcoming events and hides past ones from a regular user', async () => {
    const api = buildApi();
    const token = await api.adminToken();
    await api.post('/api/events', { ...validEvent, code: 'PAST-1', startsAt: '2026-12-01T10:00:00.000Z' }, token);
    await api.post('/api/events', validEvent, token);

    const response = await api.get('/api/events', await api.userToken());

    expect(response.status).toBe(200);
    expect(response.body.events.map((event: { code: string }) => event.code)).toEqual(['KATA-2027']);
  });

  it('searches by name, venue, category, date and price', async () => {
    const api = buildApi();
    const token = await api.adminToken();
    await api.post('/api/events', validEvent, token);
    await api.post(
      '/api/events',
      { ...validEvent, code: 'JAZZ-2', name: 'Jazz Night', venue: 'Delhi Arena', category: 'concert', ticketPrice: 400 },
      token,
    );

    const byName = await api.get('/api/events/search?name=jazz', token);
    const byVenue = await api.get('/api/events/search?venue=delhi', token);
    const byCategory = await api.get('/api/events/search?category=concert', token);
    const byPrice = await api.get('/api/events/search?maxPrice=500', token);
    const byDate = await api.get('/api/events/search?from=2026-12-20T00:00:00.000Z', token);

    expect(byName.body.events).toHaveLength(1);
    expect(byVenue.body.events[0].code).toBe('JAZZ-2');
    expect(byCategory.body.events).toHaveLength(2);
    expect(byPrice.body.events[0].code).toBe('JAZZ-2');
    expect(byDate.body.events).toHaveLength(2);
  });

  it('updates and deletes an event as an admin', async () => {
    const api = buildApi();
    const token = await api.adminToken();
    const created = await api.post('/api/events', validEvent, token);

    const updated = await api.put(`/api/events/${created.body.event.id}`, { name: 'Kata Reloaded' }, token);
    const deleted = await api.del(`/api/events/${created.body.event.id}`, token);
    const missing = await api.get(`/api/events/${created.body.event.id}`, token);

    expect(updated.status).toBe(200);
    expect(updated.body.event.name).toBe('Kata Reloaded');
    expect(deleted.status).toBe(204);
    expect(missing.status).toBe(404);
  });

  it('adds seats as an admin and refuses a regular user', async () => {
    const api = buildApi();
    const admin = await api.adminToken();
    const created = await api.post('/api/events', { ...validEvent, seatsAvailable: 10 }, admin);

    const asAdmin = await api.post(`/api/events/${created.body.event.id}/add-seats`, { seats: 50 }, admin);
    const asUser = await api.post(`/api/events/${created.body.event.id}/add-seats`, { seats: 5 }, await api.userToken());

    expect(asAdmin.status).toBe(200);
    expect(asAdmin.body.event.seatsAvailable).toBe(60);
    expect(asUser.status).toBe(403);
  });
});

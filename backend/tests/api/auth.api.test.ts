import { buildApi } from '../helpers/api';

describe('auth API', () => {
  it('registers a user and returns a token with the public profile', async () => {
    const api = buildApi();

    const response = await api.post('/api/auth/register', {
      name: 'Asha Rao',
      email: 'Asha@Example.com',
      password: 'Sup3rSecret!',
    });

    expect(response.status).toBe(201);
    expect(response.body.token).toEqual(expect.any(String));
    expect(response.body.user).toMatchObject({ name: 'Asha Rao', email: 'asha@example.com', role: 'user' });
    expect(response.body.user).not.toHaveProperty('passwordHash');
  });

  it('rejects a duplicate email with 409', async () => {
    const api = buildApi();
    await api.post('/api/auth/register', { name: 'Asha', email: 'asha@example.com', password: 'Sup3rSecret!' });

    const response = await api.post('/api/auth/register', {
      name: 'Asha Again',
      email: 'ASHA@example.com',
      password: 'Sup3rSecret!',
    });

    expect(response.status).toBe(409);
    expect(response.body.error.code).toBe('EMAIL_TAKEN');
  });

  it('rejects a request that is missing a password with a clear 400', async () => {
    const api = buildApi();

    const response = await api.post('/api/auth/register', { name: 'Asha', email: 'asha@example.com' });

    expect(response.status).toBe(400);
    expect(response.body.error.code).toBe('VALIDATION_ERROR');
    expect(response.body.error.message).toMatch(/password/i);
  });

  it('logs in and returns a token', async () => {
    const api = buildApi();
    await api.post('/api/auth/register', { name: 'Asha', email: 'asha@example.com', password: 'Sup3rSecret!' });

    const response = await api.post('/api/auth/login', { email: 'asha@example.com', password: 'Sup3rSecret!' });

    expect(response.status).toBe(200);
    expect(response.body.token).toEqual(expect.any(String));
  });

  it('rejects a wrong password with 401', async () => {
    const api = buildApi();
    await api.post('/api/auth/register', { name: 'Asha', email: 'asha@example.com', password: 'Sup3rSecret!' });

    const response = await api.post('/api/auth/login', { email: 'asha@example.com', password: 'nope-nope' });

    expect(response.status).toBe(401);
    expect(response.body.error.code).toBe('UNAUTHENTICATED');
  });

  it('returns the current user for a valid token and 401 for a bad one', async () => {
    const api = buildApi();
    const token = await api.userToken();

    const ok = await api.get('/api/auth/me', token);
    const bad = await api.get('/api/auth/me', 'garbage');

    expect(ok.status).toBe(200);
    expect(ok.body.user.email).toBe('asha@example.com');
    expect(bad.status).toBe(401);
  });
});

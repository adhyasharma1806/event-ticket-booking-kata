import request from 'supertest';
import type { Express } from 'express';
import { createApplication } from '../../src/app';
import { createSqliteStore } from '../../src/store/sqlite-store';
import { createTestDb } from './test-db';
import { fixedClock } from '../../src/domain/clock';
import { NOW } from './fixtures';
import type { Db } from '../../src/db/connection';

export interface TestApi {
  app: Express;
  db: Db;
  adminToken: () => Promise<string>;
  userToken: (email?: string) => Promise<string>;
  post: (path: string, body?: unknown, token?: string) => request.Test;
  get: (path: string, token?: string) => request.Test;
  put: (path: string, body?: unknown, token?: string) => request.Test;
  del: (path: string, token?: string) => request.Test;
}

/**
 * Boots the real Express application over an in-memory database, with a frozen
 * clock and a cheap password cost so the API suites stay fast.
 */
export function buildApi(): TestApi {
  const db = createTestDb();
  const { app, services } = createApplication(
    createSqliteStore(db),
    { jwtSecret: 'test-secret', jwtExpiresIn: '1h', passwordCost: 4, corsOrigin: '*' },
    fixedClock(NOW),
  );

  const withToken = (req: request.Test, token?: string) => (token ? req.set('Authorization', `Bearer ${token}`) : req);

  return {
    app,
    db,
    adminToken: async () => {
      await services.auth.provisionAdmin({
        name: 'Kata Admin',
        email: 'admin@example.com',
        password: 'Admin@12345',
      });
      const login = await request(app).post('/api/auth/login').send({
        email: 'admin@example.com',
        password: 'Admin@12345',
      });
      return login.body.token as string;
    },
    userToken: async (email = 'asha@example.com') => {
      await request(app).post('/api/auth/register').send({ name: 'Asha Rao', email, password: 'Sup3rSecret!' });
      const login = await request(app).post('/api/auth/login').send({ email, password: 'Sup3rSecret!' });
      return login.body.token as string;
    },
    post: (path, body, token) => withToken(request(app).post(path).send(body as object), token),
    get: (path, token) => withToken(request(app).get(path), token),
    put: (path, body, token) => withToken(request(app).put(path).send(body as object), token),
    del: (path, token) => withToken(request(app).delete(path), token),
  };
}

export const validEvent = {
  code: 'KATA-2027',
  name: 'Kata Live',
  venue: 'Jaipur Exhibition Centre',
  category: 'concert',
  startsAt: '2026-12-22T18:30:00.000Z',
  ticketPrice: 1500,
  seatsAvailable: 100,
};

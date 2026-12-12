import { createTestDb } from '../helpers/test-db';
import { SqliteUserRepository } from '../../src/repositories/sqlite/user.repository';
import { AuthService } from '../../src/services/auth.service';
import { TokenService } from '../../src/services/token.service';
import { createPasswordHasher } from '../../src/services/password';
import { fixedClock } from '../../src/domain/clock';
import { AuthenticationError, ConflictError, ValidationError } from '../../src/domain/errors';
import type { Db } from '../../src/db/connection';

const NOW = '2026-12-12T10:00:00.000Z';

function buildService(db: Db) {
  const users = new SqliteUserRepository(db);
  const tokens = new TokenService('test-secret', '1h');
  const hasher = createPasswordHasher(4); // low cost factor keeps tests fast
  const auth = new AuthService(users, hasher, tokens, fixedClock(NOW));
  return { users, tokens, auth };
}

describe('AuthService', () => {
  let db: Db;
  beforeEach(() => {
    db = createTestDb();
  });

  describe('register', () => {
    it('stores the user with a hashed password and returns a token', async () => {
      const { auth, users } = buildService(db);

      const result = await auth.register({
        name: 'Asha Rao',
        email: 'asha@example.com',
        password: 'Sup3rSecret!',
      });

      const stored = await users.findByEmail('asha@example.com');
      expect(stored).not.toBeNull();
      expect(stored!.passwordHash).not.toBe('Sup3rSecret!');
      expect(result.token).toEqual(expect.any(String));
      expect(result.user).toEqual({
        id: expect.any(String),
        name: 'Asha Rao',
        email: 'asha@example.com',
        role: 'user',
        createdAt: NOW,
      });
      expect(result.user).not.toHaveProperty('passwordHash');
    });

    it('normalises the email so the same address cannot register twice', async () => {
      const { auth, users } = buildService(db);

      await auth.register({ name: 'Asha Rao', email: '  ASHA@Example.com ', password: 'Sup3rSecret!' });

      expect(await users.findByEmail('asha@example.com')).not.toBeNull();
    });

    it('rejects a duplicate email, whatever its casing', async () => {
      const { auth } = buildService(db);
      await auth.register({ name: 'Asha Rao', email: 'asha@example.com', password: 'Sup3rSecret!' });

      await expect(
        auth.register({ name: 'Asha Two', email: 'ASHA@example.com', password: 'Sup3rSecret!' }),
      ).rejects.toThrow(ConflictError);
    });

    it('rejects a malformed email address', async () => {
      const { auth } = buildService(db);
      await expect(
        auth.register({ name: 'Asha Rao', email: 'not-an-email', password: 'Sup3rSecret!' }),
      ).rejects.toThrow(ValidationError);
    });

    it('rejects a password shorter than eight characters', async () => {
      const { auth } = buildService(db);
      await expect(
        auth.register({ name: 'Asha Rao', email: 'asha@example.com', password: 'short' }),
      ).rejects.toThrow(/at least 8 characters/);
    });

    it('rejects a blank name', async () => {
      const { auth } = buildService(db);
      await expect(
        auth.register({ name: '   ', email: 'asha@example.com', password: 'Sup3rSecret!' }),
      ).rejects.toThrow(ValidationError);
    });
  });

  describe('login', () => {
    it('returns a token and the public user for correct credentials', async () => {
      const { auth } = buildService(db);
      await auth.register({ name: 'Asha Rao', email: 'asha@example.com', password: 'Sup3rSecret!' });

      const result = await auth.login({ email: 'ASHA@example.com', password: 'Sup3rSecret!' });

      expect(result.token).toEqual(expect.any(String));
      expect(result.user.email).toBe('asha@example.com');
    });

    it('rejects a wrong password', async () => {
      const { auth } = buildService(db);
      await auth.register({ name: 'Asha Rao', email: 'asha@example.com', password: 'Sup3rSecret!' });

      await expect(auth.login({ email: 'asha@example.com', password: 'wrong-pass' })).rejects.toThrow(
        AuthenticationError,
      );
    });

    it('gives the same error for an unknown email, so accounts cannot be enumerated', async () => {
      const { auth } = buildService(db);
      await auth.register({ name: 'Asha Rao', email: 'asha@example.com', password: 'Sup3rSecret!' });

      const unknown = await auth.login({ email: 'ghost@example.com', password: 'Sup3rSecret!' }).catch((e) => e);
      const wrongPassword = await auth.login({ email: 'asha@example.com', password: 'nope-nope' }).catch((e) => e);

      expect(unknown.message).toBe(wrongPassword.message);
    });
  });

  describe('admin accounts', () => {
    it('can be created through the admin provisioning path', async () => {
      const { auth, users } = buildService(db);

      await auth.provisionAdmin({
        name: 'Kata Admin',
        email: 'admin@example.com',
        password: 'Admin@12345',
      });

      expect((await users.findByEmail('admin@example.com'))?.role).toBe('admin');
    });

    it('refuses to provision the same admin twice', async () => {
      const { auth } = buildService(db);
      await auth.provisionAdmin({ name: 'Kata Admin', email: 'admin@example.com', password: 'Admin@12345' });

      await expect(
        auth.provisionAdmin({ name: 'Kata Admin', email: 'ADMIN@example.com', password: 'Admin@12345' }),
      ).rejects.toThrow(ConflictError);
    });
  });
});

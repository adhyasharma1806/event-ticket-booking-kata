import type { Db } from '../../db/connection';
import type { User } from '../../domain/types';
import type { NewUser, UserRepository } from '../interfaces';

interface UserRow {
  id: string;
  name: string;
  email: string;
  password_hash: string;
  role: User['role'];
  created_at: string;
}

function toUser(row: UserRow): User {
  return {
    id: row.id,
    name: row.name,
    email: row.email,
    passwordHash: row.password_hash,
    role: row.role,
    createdAt: row.created_at,
  };
}

export class SqliteUserRepository implements UserRepository {
  constructor(private readonly db: Db) {}

  create(user: NewUser): User {
    this.db
      .prepare(
        `INSERT INTO users (id, name, email, password_hash, role, created_at)
         VALUES (@id, @name, @email, @passwordHash, @role, @createdAt)`,
      )
      .run(user);
    return { ...user };
  }

  findById(id: string): User | null {
    const row = this.db.prepare('SELECT * FROM users WHERE id = ?').get(id) as UserRow | undefined;
    return row ? toUser(row) : null;
  }

  findByEmail(email: string): User | null {
    const row = this.db
      .prepare('SELECT * FROM users WHERE email = ? COLLATE NOCASE')
      .get(email) as UserRow | undefined;
    return row ? toUser(row) : null;
  }
}

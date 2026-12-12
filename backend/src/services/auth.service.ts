import { randomUUID } from 'node:crypto';
import type { Clock } from '../domain/clock';
import {
  assertValidEmail,
  assertValidName,
  assertValidPassword,
  normalizeEmail,
} from '../domain/credentials';
import { AuthenticationError, ConflictError } from '../domain/errors';
import type { PublicUser, Role, User } from '../domain/types';
import type { UserRepository } from '../repositories/interfaces';
import type { PasswordHasher } from './password';
import type { TokenService } from './token.service';

export interface RegisterInput {
  name: string;
  email: string;
  password: string;
}

export interface LoginInput {
  email: string;
  password: string;
}

export interface AuthResult {
  token: string;
  user: PublicUser;
}

/** Strips the credential material before a user leaves the service layer. */
export function toPublicUser(user: User): PublicUser {
  const { passwordHash: _passwordHash, ...publicUser } = user;
  return publicUser;
}

export class AuthService {
  constructor(
    private readonly users: UserRepository,
    private readonly hasher: PasswordHasher,
    private readonly tokens: TokenService,
    private readonly clock: Clock,
  ) {}

  /** Public sign-up: always creates a regular user, never an admin. */
  async register(input: RegisterInput): Promise<AuthResult> {
    return this.createUser(input, 'user');
  }

  /**
   * Admin provisioning is not exposed over the public API; the seed script uses
   * it so a fresh database has one administrator to create events with.
   */
  async provisionAdmin(input: RegisterInput): Promise<AuthResult> {
    return this.createUser(input, 'admin');
  }

  async login(input: LoginInput): Promise<AuthResult> {
    const email = normalizeEmail(input.email);
    const user = await this.users.findByEmail(email);

    // Same message and same work for unknown email and wrong password.
    const passwordMatches = user
      ? await this.hasher.compare(input.password, user.passwordHash)
      : await this.hasher.compare(input.password, DUMMY_HASH);

    if (!user || !passwordMatches) {
      throw new AuthenticationError('Email or password is incorrect.');
    }

    return { token: this.tokens.sign(user), user: toPublicUser(user) };
  }

  private async createUser(input: RegisterInput, role: Role): Promise<AuthResult> {
    assertValidName(input.name);
    assertValidEmail(input.email);
    assertValidPassword(input.password);

    const email = normalizeEmail(input.email);
    if (await this.users.findByEmail(email)) {
      throw new ConflictError('EMAIL_TAKEN', 'An account with this email already exists.');
    }

    const user = await this.users.create({
      id: randomUUID(),
      name: input.name.trim(),
      email,
      passwordHash: await this.hasher.hash(input.password),
      role,
      createdAt: this.clock.now().toISOString(),
    });

    return { token: this.tokens.sign(user), user: toPublicUser(user) };
  }
}

/** A valid bcrypt hash of a throwaway value, used to equalise login timing. */
const DUMMY_HASH = '$2a$10$CwTycUXWue0Thq9StjUM0uJ8e0Z1Q2h1J9lY7h8y3z1J5uS5mYwQK';

import bcrypt from 'bcryptjs';

/**
 * Password hashing is behind an interface so that tests can use a cheap cost
 * factor and a future deployment could swap in argon2 without touching the
 * auth service.
 */
export interface PasswordHasher {
  hash(plain: string): Promise<string>;
  compare(plain: string, hash: string): Promise<boolean>;
}

const DEFAULT_COST_FACTOR = 10;

export function createPasswordHasher(costFactor: number = DEFAULT_COST_FACTOR): PasswordHasher {
  return {
    hash: (plain) => bcrypt.hash(plain, costFactor),
    compare: (plain, hash) => bcrypt.compare(plain, hash),
  };
}

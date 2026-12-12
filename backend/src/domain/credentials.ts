import { ValidationError } from './errors';

// Deliberately permissive: enough structure to catch typos, not a full RFC 5322
// parser. The address is normalised (trimmed, lower-cased) before it is stored.
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export const MIN_PASSWORD_LENGTH = 8;
export const MAX_NAME_LENGTH = 80;

export function normalizeEmail(email: string): string {
  return email.trim().toLowerCase();
}

export function assertValidEmail(email: string): void {
  if (!EMAIL_PATTERN.test(normalizeEmail(email))) {
    throw new ValidationError('Enter a valid email address.', { email });
  }
}

export function assertValidPassword(password: string): void {
  if (typeof password !== 'string' || password.length < MIN_PASSWORD_LENGTH) {
    throw new ValidationError(`Password must be at least ${MIN_PASSWORD_LENGTH} characters long.`);
  }
}

export function assertValidName(name: string): void {
  const trimmed = typeof name === 'string' ? name.trim() : '';
  if (trimmed.length === 0) {
    throw new ValidationError('Name is required.');
  }
  if (trimmed.length > MAX_NAME_LENGTH) {
    throw new ValidationError(`Name must be at most ${MAX_NAME_LENGTH} characters long.`);
  }
}

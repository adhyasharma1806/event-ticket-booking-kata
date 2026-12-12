import { ValidationError } from './errors';

const EVENT_CODE_PATTERN = /^[A-Z0-9][A-Z0-9-]{2,23}$/;

/**
 * Event codes are compared and stored in one canonical form so that "tk-2027"
 * and " TK-2027 " cannot both exist as separate events.
 */
export function normalizeEventCode(code: string): string {
  return code.trim().toUpperCase();
}

/** Validates an already normalised event code, throwing a clear error if invalid. */
export function validateEventCode(code: string): void {
  const normalized = normalizeEventCode(code);
  if (normalized.length === 0) {
    throw new ValidationError('Event code is required.');
  }
  if (!EVENT_CODE_PATTERN.test(normalized)) {
    throw new ValidationError(
      'Event code must be 3 to 24 characters of letters, digits or hyphens, and must start with a letter or digit.',
      { code },
    );
  }
}

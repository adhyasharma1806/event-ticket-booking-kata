import { assertValidEmail, assertValidName, assertValidPassword } from '../../src/domain/credentials';
import { ValidationError } from '../../src/domain/errors';

describe('credential rules', () => {
  it.each(['asha@example.com', 'a.b+tag@sub.example.co.in'])('accepts %s', (email) => {
    expect(() => assertValidEmail(email)).not.toThrow();
  });

  it.each(['', 'no-at-sign', 'a@b', 'a b@example.com', '@example.com'])('rejects %p', (email) => {
    expect(() => assertValidEmail(email)).toThrow(ValidationError);
  });

  it('rejects a password under eight characters', () => {
    expect(() => assertValidPassword('1234567')).toThrow(/at least 8 characters/);
  });

  it('accepts an eight character password', () => {
    expect(() => assertValidPassword('12345678')).not.toThrow();
  });

  it('rejects an all-whitespace name and accepts a real one', () => {
    expect(() => assertValidName('  ')).toThrow(ValidationError);
    expect(() => assertValidName('Asha Rao')).not.toThrow();
  });
});

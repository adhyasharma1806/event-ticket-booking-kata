import { normalizeEventCode, validateEventCode } from '../../src/domain/event-code';
import { ValidationError } from '../../src/domain/errors';

/**
 * Event codes are the human friendly handle for an event and must be unique,
 * so they are normalised before they are stored or compared.
 */
describe('event code rules', () => {
  it('trims surrounding whitespace and upper-cases the code', () => {
    expect(normalizeEventCode('  tk-2027  ')).toBe('TK-2027');
  });

  it('accepts codes made of letters, digits and hyphens', () => {
    expect(() => validateEventCode('CONCERT-2027')).not.toThrow();
  });

  it('rejects an empty code', () => {
    expect(() => validateEventCode('   ')).toThrow(ValidationError);
  });

  it('rejects codes with spaces or special characters', () => {
    expect(() => validateEventCode('TK 2027')).toThrow(ValidationError);
    expect(() => validateEventCode('TK@2027')).toThrow(ValidationError);
  });

  it('rejects codes shorter than three characters', () => {
    expect(() => validateEventCode('AB')).toThrow(ValidationError);
  });

  it('rejects codes longer than 24 characters', () => {
    expect(() => validateEventCode('A'.repeat(25))).toThrow(ValidationError);
  });
});

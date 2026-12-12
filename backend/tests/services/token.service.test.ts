import { TokenService } from '../../src/services/token.service';
import { AuthenticationError } from '../../src/domain/errors';

describe('TokenService', () => {
  const tokens = new TokenService('unit-test-secret', '1h');

  it('signs a token that carries the subject and role', () => {
    const token = tokens.sign({ id: 'user-1', role: 'admin', email: 'a@example.com' });
    const claims = tokens.verify(token);

    expect(claims).toEqual({ sub: 'user-1', role: 'admin', email: 'a@example.com' });
  });

  it('rejects a token signed with another secret', () => {
    const foreign = new TokenService('other-secret', '1h');
    const token = foreign.sign({ id: 'user-1', role: 'user', email: 'a@example.com' });

    expect(() => tokens.verify(token)).toThrow(AuthenticationError);
  });

  it('rejects a malformed token', () => {
    expect(() => tokens.verify('not-a-jwt')).toThrow(AuthenticationError);
  });

  it('rejects an expired token', () => {
    const shortLived = new TokenService('unit-test-secret', '-1s');
    const token = shortLived.sign({ id: 'user-1', role: 'user', email: 'a@example.com' });

    expect(() => tokens.verify(token)).toThrow(AuthenticationError);
  });
});

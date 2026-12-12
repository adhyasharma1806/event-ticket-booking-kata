import jwt from 'jsonwebtoken';
import { AuthenticationError } from '../domain/errors';
import type { Role } from '../domain/types';

export interface AuthClaims {
  sub: string;
  role: Role;
  email: string;
}

export interface TokenSubject {
  id: string;
  role: Role;
  email: string;
}

/**
 * Issues and verifies the bearer tokens used by the protected endpoints.
 */
export class TokenService {
  constructor(
    private readonly secret: string,
    private readonly expiresIn: string,
  ) {}

  sign(subject: TokenSubject): string {
    return jwt.sign({ role: subject.role, email: subject.email }, this.secret, {
      subject: subject.id,
      expiresIn: this.expiresIn as jwt.SignOptions['expiresIn'],
      algorithm: 'HS256',
    });
  }

  verify(token: string): AuthClaims {
    try {
      const payload = jwt.verify(token, this.secret, { algorithms: ['HS256'] });
      if (typeof payload === 'string' || !payload.sub) {
        throw new AuthenticationError('The session token is not valid.');
      }
      return {
        sub: payload.sub,
        role: (payload.role as Role) ?? 'user',
        email: typeof payload.email === 'string' ? payload.email : '',
      };
    } catch (error) {
      if (error instanceof AuthenticationError) {
        throw error;
      }
      throw new AuthenticationError('The session token is not valid or has expired.');
    }
  }
}

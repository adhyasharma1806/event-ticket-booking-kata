import type { NextFunction, Request, RequestHandler, Response } from 'express';
import { AuthenticationError, ForbiddenError, ValidationError } from '../../domain/errors';
import type { Actor } from '../../domain/types';
import type { UserRepository } from '../../repositories/interfaces';
import type { TokenService } from '../../services/token.service';

declare global {
  // eslint-disable-next-line @typescript-eslint/no-namespace
  namespace Express {
    interface Request {
      actor?: Actor;
    }
  }
}

/**
 * Verifies the bearer token and loads the caller.
 *
 * The user is re-read from the database on every request so a deleted account
 * cannot keep using a token that has not expired yet.
 */
export function createAuthMiddleware(users: UserRepository, tokens: TokenService): RequestHandler {
  return async (req: Request, _res: Response, next: NextFunction) => {
    try {
      const header = req.header('authorization') ?? '';
      const [scheme, token] = header.split(' ');
      if (!token || scheme?.toLowerCase() !== 'bearer') {
        throw new AuthenticationError('Send a bearer token in the Authorization header.');
      }

      const claims = tokens.verify(token);
      const user = await users.findById(claims.sub);
      if (!user) {
        throw new AuthenticationError('The account for this token no longer exists.');
      }

      req.actor = { id: user.id, role: user.role, email: user.email };
      next();
    } catch (error) {
      next(error);
    }
  };
}

/** Guards the admin-only routes. */
export const requireAdmin: RequestHandler = (req, _res, next) => {
  if (req.actor?.role !== 'admin') {
    next(new ForbiddenError('Only an admin can perform this action.'));
    return;
  }
  next();
};

/** Reads a route parameter that Express always provides for that route. */
export function pathParam(req: Request, name: string): string {
  const value = req.params[name];
  if (typeof value !== 'string') {
    throw new ValidationError(`Missing ${name} in the request path.`);
  }
  return value;
}

/** Narrows the request to one with an authenticated actor. */
export function actorOf(req: Request): Actor {
  if (!req.actor) {
    throw new AuthenticationError();
  }
  return req.actor;
}

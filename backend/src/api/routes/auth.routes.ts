import { Router } from 'express';
import type { RequestHandler } from 'express';
import { actorOf } from '../middleware/auth';
import { asyncHandler } from '../middleware/error-handler';
import { loginSchema, registerSchema } from '../schemas';
import type { AuthService } from '../../services/auth.service';

export interface AuthRouteDeps {
  auth: AuthService;
  authenticate: RequestHandler;
}

export function authRoutes({ auth, authenticate }: AuthRouteDeps): Router {
  const router = Router();

  router.post(
    '/register',
    asyncHandler(async (req, res) => {
      const input = registerSchema.parse(req.body);
      const result = await auth.register(input);
      res.status(201).json(result);
    }),
  );

  router.post(
    '/login',
    asyncHandler(async (req, res) => {
      const input = loginSchema.parse(req.body);
      const result = await auth.login(input);
      res.status(200).json(result);
    }),
  );

  // Lets the client restore a session from a stored token on page load.
  router.get('/me', authenticate, (req, res) => {
    const actor = actorOf(req);
    res.json({ user: { id: actor.id, email: actor.email, role: actor.role } });
  });

  return router;
}

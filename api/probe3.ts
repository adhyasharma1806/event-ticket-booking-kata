import type { IncomingMessage, ServerResponse } from 'node:http';
import { createApplication } from '../backend/src/app';

export default function handler(_req: IncomingMessage, res: ServerResponse): void {
  res.statusCode = 200;
  res.setHeader('content-type', 'application/json');
  res.end(JSON.stringify({ ok: true, probe: 'app', hasFactory: typeof createApplication }));
}

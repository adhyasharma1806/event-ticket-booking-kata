import type { IncomingMessage, ServerResponse } from 'node:http';
import { loadConfig } from '../backend/src/config';

export default function handler(_req: IncomingMessage, res: ServerResponse): void {
  const config = loadConfig();
  res.statusCode = 200;
  res.setHeader('content-type', 'application/json');
  res.end(JSON.stringify({ ok: true, probe: 'config', jwt: typeof config.jwtSecret }));
}

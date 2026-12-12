/**
 * The slice of configuration the application needs to be wired up. The server
 * adds its own port and database file on top of it.
 */
export interface RuntimeConfig {
  jwtSecret: string;
  jwtExpiresIn: string;
  corsOrigin: string;
  /** bcrypt cost factor; tests use a low value to stay fast. */
  passwordCost: number;
}

export interface AppConfig extends RuntimeConfig {
  port: number;
  nodeEnv: string;
  databaseFile: string;
}

function readNumber(value: string | undefined, fallback: number): number {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : fallback;
}

/**
 * Reads configuration from the environment, with development friendly
 * defaults. The JWT secret falls back to a development value so a fresh clone
 * runs without setup, but production refuses to start without a real one.
 */
export function loadConfig(env: NodeJS.ProcessEnv = process.env): AppConfig {
  const nodeEnv = env.NODE_ENV ?? 'development';
  const jwtSecret = env.JWT_SECRET ?? 'dev-only-insecure-secret-change-me';

  if (nodeEnv === 'production' && !env.JWT_SECRET) {
    throw new Error('JWT_SECRET must be set when NODE_ENV=production.');
  }

  return {
    port: readNumber(env.PORT, 4000),
    nodeEnv,
    databaseFile: env.DATABASE_FILE ?? './data/app.db',
    jwtSecret,
    jwtExpiresIn: env.JWT_EXPIRES_IN ?? '2h',
    corsOrigin: env.CORS_ORIGIN ?? '*',
    passwordCost: readNumber(env.PASSWORD_COST, 10),
  };
}

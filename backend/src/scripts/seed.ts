import 'dotenv/config';
import { loadConfig } from '../config';
import { openDatabase } from '../db/connection';
import { createPool, createPostgresTransactionRunner, ensureSchema } from '../db/postgres';
import { createApplication, type Store } from '../app';
import { createSqliteStore } from '../store/sqlite-store';
import { PostgresBookingRepository } from '../repositories/postgres/booking.repository';
import { PostgresEventRepository } from '../repositories/postgres/event.repository';
import { PostgresUserRepository } from '../repositories/postgres/user.repository';
import { seedDemoData } from '../seed/demo';

/**
 * Creates the admin account, a demo attendee and a few sample events so the app
 * is usable the moment it starts.
 *
 * Works against either database: set DATABASE_URL to seed Postgres (the
 * deployment), leave it unset to seed the local SQLite file. Safe to run more
 * than once: existing emails and event names are skipped.
 */
async function buildStore(): Promise<{ store: Store; close: () => Promise<void> }> {
  if (process.env.DATABASE_URL) {
    const pool = createPool(process.env.DATABASE_URL);
    await ensureSchema(pool);
    return {
      store: {
        users: new PostgresUserRepository(pool),
        events: new PostgresEventRepository(pool),
        bookings: new PostgresBookingRepository(pool),
        transaction: createPostgresTransactionRunner(pool),
      },
      close: () => pool.end(),
    };
  }

  const db = openDatabase(loadConfig().databaseFile);
  return {
    store: createSqliteStore(db),
    close: async () => {
      db.close();
    },
  };
}

async function seed(): Promise<void> {
  const config = loadConfig();
  const { store, close } = await buildStore();
  const { services } = createApplication(store, config);

  const result = await seedDemoData(services, {
    adminName: process.env.ADMIN_NAME,
    adminEmail: process.env.ADMIN_EMAIL,
    adminPassword: process.env.ADMIN_PASSWORD,
    demoEmail: process.env.DEMO_EMAIL,
    demoPassword: process.env.DEMO_PASSWORD,
  });

  console.log(result.createdAdmin ? 'Admin created' : 'Admin already present');
  console.log(result.createdDemo ? 'Demo attendee created' : 'Demo attendee already present');
  for (const code of result.createdEvents) {
    console.log(`Seeded event ${code}`);
  }

  await close();
  console.log(`Seed complete (${process.env.DATABASE_URL ? 'postgres' : 'sqlite'}).`);
}

seed().catch((error) => {
  console.error('Seed failed:', error);
  process.exit(1);
});

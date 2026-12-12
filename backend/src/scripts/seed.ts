import 'dotenv/config';
import { loadConfig } from '../config';
import { openDatabase } from '../db/connection';
import { createApplication } from '../app';

/**
 * Creates the admin account and a few sample events so the app is usable the
 * moment it starts. Safe to run more than once: existing codes and the admin
 * email are skipped.
 */
async function seed(): Promise<void> {
  const config = loadConfig();
  const db = openDatabase(config.databaseFile);
  const { services } = createApplication(db, config);

  const adminEmail = process.env.ADMIN_EMAIL ?? 'admin@ticketkata.local';
  const adminPassword = process.env.ADMIN_PASSWORD ?? 'Admin@12345';
  const adminName = process.env.ADMIN_NAME ?? 'Kata Admin';

  if (!(await services.users.findByEmail(adminEmail))) {
    await services.auth.provisionAdmin({ name: adminName, email: adminEmail, password: adminPassword });
    console.log(`Admin ready: ${adminEmail}`);
  } else {
    console.log(`Admin already exists: ${adminEmail}`);
  }

  const admin = (await services.users.findByEmail(adminEmail))!;
  const actor = { id: admin.id, role: admin.role, email: admin.email };

  const day = (offsetDays: number, hour = 19): string => {
    const date = new Date();
    date.setDate(date.getDate() + offsetDays);
    date.setHours(hour, 30, 0, 0);
    return date.toISOString();
  };

  const samples = [
    { code: 'ARENA-2027', name: 'Arena Nights Live', venue: 'Jaipur Exhibition Centre', category: 'concert', startsAt: day(9), ticketPrice: 1800, seatsAvailable: 120 },
    { code: 'DEVCON-2027', name: 'DevCon India', venue: 'Bengaluru International Centre', category: 'conference', startsAt: day(21), ticketPrice: 2500, seatsAvailable: 300 },
    { code: 'DERBY-2027', name: 'City Derby', venue: 'Sawai Mansingh Stadium', category: 'sports', startsAt: day(35), ticketPrice: 900, seatsAvailable: 500 },
    { code: 'STAGE-2027', name: 'The Last Rehearsal', venue: 'Kamani Auditorium', category: 'theatre', startsAt: day(14), ticketPrice: 650, seatsAvailable: 80 },
  ];

  for (const sample of samples) {
    if ((await services.events.searchEvents({ name: sample.name })).length > 0) {
      continue;
    }
    await services.events.createEvent(actor, sample);
    console.log(`Seeded event ${sample.code}`);
  }

  db.close();
  console.log('Seed complete.');
}

seed().catch((error) => {
  console.error('Seed failed:', error);
  process.exit(1);
});

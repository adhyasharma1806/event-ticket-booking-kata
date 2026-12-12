import type { ApplicationServices } from '../app';

export interface DemoSeedOptions {
  adminEmail?: string;
  adminPassword?: string;
  adminName?: string;
  demoEmail?: string;
  demoPassword?: string;
}

/**
 * Seeds the admin account, a demo attendee and four sample events.
 *
 * Shared by the CLI seed script and the serverless entry point, which seeds an
 * empty database on the first request so a fresh deployment is never blank.
 * Safe to run more than once: existing emails and event names are skipped.
 */
export async function seedDemoData(
  services: ApplicationServices,
  options: DemoSeedOptions = {},
): Promise<{ createdAdmin: boolean; createdDemo: boolean; createdEvents: string[] }> {
  const adminEmail = options.adminEmail ?? 'admin@ticketkata.local';
  const adminPassword = options.adminPassword ?? 'Admin@12345';
  const adminName = options.adminName ?? 'Kata Admin';
  const demoEmail = options.demoEmail ?? 'demo@ticketly.dev';
  const demoPassword = options.demoPassword ?? 'Demo@12345';

  let createdAdmin = false;
  if (!(await services.users.findByEmail(adminEmail))) {
    await services.auth.provisionAdmin({ name: adminName, email: adminEmail, password: adminPassword });
    createdAdmin = true;
  }

  let createdDemo = false;
  if (!(await services.users.findByEmail(demoEmail))) {
    await services.auth.register({ name: 'Demo Attendee', email: demoEmail, password: demoPassword });
    createdDemo = true;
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

  const createdEvents: string[] = [];
  for (const sample of samples) {
    if ((await services.events.searchEvents({ name: sample.name })).length > 0) {
      continue;
    }
    await services.events.createEvent(actor, sample);
    createdEvents.push(sample.code);
  }

  return { createdAdmin, createdDemo, createdEvents };
}

import type { ApplicationServices } from '../app';

export interface DemoSeedOptions {
  adminEmail?: string;
  adminPassword?: string;
  adminName?: string;
  demoEmail?: string;
  demoPassword?: string;
}

/**
 * The instant for a sample event: `offsetDays` from today, at 7:30 pm India
 * time, because every demo venue is in India.
 *
 * The offset is explicit on purpose. Building the time from the clock of the
 * machine that runs the seed means a server running in UTC stores 19:30 UTC, and
 * every attendee in India then sees the event at half past midnight.
 */
export function demoStartAt(offsetDays: number, hour = 19): string {
  const istOffsetMinutes = 330;
  const istNow = new Date(Date.now() + istOffsetMinutes * 60_000);
  istNow.setUTCDate(istNow.getUTCDate() + offsetDays);
  const pad = (value: number): string => String(value).padStart(2, '0');
  const date = `${istNow.getUTCFullYear()}-${pad(istNow.getUTCMonth() + 1)}-${pad(istNow.getUTCDate())}`;
  return new Date(`${date}T${pad(hour)}:30:00+05:30`).toISOString();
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

  const day = demoStartAt;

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

import 'dotenv/config';
import bcrypt from 'bcrypt';
import { EventCategory, PrismaClient, Role } from '@prisma/client';

const prisma = new PrismaClient();
const BCRYPT_COST = 12;

async function main(): Promise<void> {
  const adminEmail = process.env.SEED_ADMIN_EMAIL?.trim().toLowerCase();
  const adminPassword = process.env.SEED_ADMIN_PASSWORD;

  if (!adminEmail || !adminPassword) {
    throw new Error(
      'SEED_ADMIN_EMAIL and SEED_ADMIN_PASSWORD must be set before running seed.'
    );
  }

  const adminPasswordHash = await bcrypt.hash(adminPassword, BCRYPT_COST);

  await prisma.user.upsert({
    where: { email: adminEmail },
    update: {},
    create: {
      name: 'System Admin',
      email: adminEmail,
      passwordHash: adminPasswordHash,
      role: Role.ADMIN,
    },
  });

  const userEmail = process.env.SEED_USER_EMAIL?.trim().toLowerCase();
  const userPassword = process.env.SEED_USER_PASSWORD;

  if (userEmail && userPassword) {
    const userPasswordHash = await bcrypt.hash(userPassword, BCRYPT_COST);
    await prisma.user.upsert({
      where: { email: userEmail },
      update: {},
      create: {
        name: 'Sample User',
        email: userEmail,
        passwordHash: userPasswordHash,
        role: Role.USER,
      },
    });
  }

  const now = Date.now();
  const daysFromNow = (days: number): Date =>
    new Date(now + days * 24 * 60 * 60 * 1000);

  const sampleEvents = [
    {
      eventCode: 'CONC-2027-01',
      name: 'Midnight Symphony Live',
      venue: 'Grand Concert Hall',
      category: EventCategory.CONCERT,
      eventDate: daysFromNow(14),
      price: '79.99',
      availableSeats: 150,
    },
    {
      eventCode: 'CONF-2027-01',
      name: 'TypeScript Architecture Summit',
      venue: 'Metro Convention Center',
      category: EventCategory.CONFERENCE,
      eventDate: daysFromNow(28),
      price: '149.00',
      availableSeats: 200,
    },
    {
      eventCode: 'SPRT-2027-01',
      name: 'City Championship Finals',
      venue: 'National Stadium',
      category: EventCategory.SPORTS,
      eventDate: daysFromNow(35),
      price: '55.50',
      availableSeats: 500,
    },
    {
      eventCode: 'THTR-2027-01',
      name: 'Hamlet: Modern Staging',
      venue: 'Royal Playhouse',
      category: EventCategory.THEATRE,
      eventDate: daysFromNow(21),
      price: '42.00',
      availableSeats: 80,
    },
  ];

  for (const event of sampleEvents) {
    await prisma.event.upsert({
      where: { eventCode: event.eventCode },
      update: {},
      create: event,
    });
  }

  console.log('Seed completed successfully.');
}

main()
  .catch((error) => {
    console.error('Seed failed:', error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });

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
        name: 'Aarav Sharma',
        email: userEmail,
        passwordHash: userPasswordHash,
        role: Role.USER,
      },
    });
  }

  const now = Date.now();
  const daysFromNow = (days: number): Date =>
    new Date(now + days * 24 * 60 * 60 * 1000);

  // Fresh, realistic Indian events priced natively in INR (₹)
  const sampleEvents = [
    {
      eventCode: 'CONC-MUM-01',
      name: 'Indie Echoes: Monsoon Tour',
      venue: 'Mahalaxmi Racecourse Arena',
      city: 'Mumbai',
      state: 'Maharashtra',
      country: 'India',
      posterUrl: '/posters/events/indie-echoes.webp',
      category: EventCategory.CONCERT,
      eventDate: daysFromNow(10),
      price: '1499.00',
      availableSeats: 240,
    },
    {
      eventCode: 'CONF-BLR-01',
      name: 'India TypeScript & AI Summit',
      venue: 'Bangalore International Exhibition Centre',
      city: 'Bengaluru',
      state: 'Karnataka',
      country: 'India',
      posterUrl: '/posters/events/typescript-summit.webp',
      category: EventCategory.CONFERENCE,
      eventDate: daysFromNow(18),
      price: '2999.00',
      availableSeats: 180,
    },
    {
      eventCode: 'SPRT-HYD-01',
      name: 'Deccan Premier T20 Clash',
      venue: 'Rajiv Gandhi International Stadium',
      city: 'Hyderabad',
      state: 'Telangana',
      country: 'India',
      posterUrl: '/posters/events/deccan-t20.webp',
      category: EventCategory.SPORTS,
      eventDate: daysFromNow(25),
      price: '799.00',
      availableSeats: 450,
    },
    {
      eventCode: 'THTR-DEL-01',
      name: 'Dastangoi: Stories of Old Delhi',
      venue: 'Kamani Auditorium',
      city: 'Delhi NCR',
      state: 'Delhi',
      country: 'India',
      posterUrl: '/posters/events/dastangoi.webp',
      category: EventCategory.THEATRE,
      eventDate: daysFromNow(14),
      price: '1199.00',
      availableSeats: 8,
    },
    {
      eventCode: 'CONC-CHN-01',
      name: 'Carnatic Fusion Night',
      venue: 'Music Academy Auditorium',
      city: 'Chennai',
      state: 'Tamil Nadu',
      country: 'India',
      posterUrl: '/posters/events/carnatic-fusion.webp',
      category: EventCategory.CONCERT,
      eventDate: daysFromNow(30),
      price: '650.00',
      availableSeats: 120,
    },
    {
      eventCode: 'OTHR-PUN-01',
      name: 'Pune Stand-Up Gala (Sold Out)',
      venue: 'Bal Gandharva Rang Mandir',
      city: 'Pune',
      state: 'Maharashtra',
      country: 'India',
      posterUrl: '/posters/events/standup-gala.webp',
      category: EventCategory.OTHER,
      eventDate: daysFromNow(12),
      price: '999.00',
      availableSeats: 0,
    },
    {
      eventCode: 'CONC-KOL-01',
      name: 'Kolkata Live: Monsoon Sessions',
      venue: 'Mohor Kunja Open Air Theatre',
      city: 'Kolkata',
      state: 'West Bengal',
      country: 'India',
      posterUrl: '/posters/events/kolkata-live.webp',
      category: EventCategory.CONCERT,
      eventDate: daysFromNow(34),
      price: '1299.00',
      availableSeats: 320,
    },
    {
      eventCode: 'CONF-AMD-01',
      name: 'Designing for Bharat Summit',
      venue: 'Ahmedabad University Convention Centre',
      city: 'Ahmedabad',
      state: 'Gujarat',
      country: 'India',
      posterUrl: '/posters/events/designing-for-bharat.webp',
      category: EventCategory.CONFERENCE,
      eventDate: daysFromNow(39),
      price: '1799.00',
      availableSeats: 260,
    },
    {
      eventCode: 'SPRT-MUM-02',
      name: 'Mumbai Night T20',
      venue: 'Wankhede Stadium',
      city: 'Mumbai',
      state: 'Maharashtra',
      country: 'India',
      posterUrl: '/posters/events/mumbai-night-t20.webp',
      category: EventCategory.SPORTS,
      eventDate: daysFromNow(45),
      price: '899.00',
      availableSeats: 520,
    },
    {
      eventCode: 'THTR-PUN-01',
      name: 'Pune Theatre Festival: New Voices',
      venue: 'Balgandharva Rangmandir',
      city: 'Pune',
      state: 'Maharashtra',
      country: 'India',
      posterUrl: '/posters/events/pune-theatre.webp',
      category: EventCategory.THEATRE,
      eventDate: daysFromNow(52),
      price: '749.00',
      availableSeats: 140,
    },
  ];

  for (const event of sampleEvents) {
    await prisma.event.upsert({
      where: { eventCode: event.eventCode },
      update: {
        city: event.city,
        state: event.state,
        country: event.country,
        posterUrl: event.posterUrl,
      },
      create: event,
    });
  }

  console.log('Indian INR seed completed successfully.');
}

main()
  .catch((error) => {
    console.error('Seed failed:', error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });

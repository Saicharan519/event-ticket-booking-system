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
      description:
        'A live music night built around independent sounds and the energy of the monsoon season. Indie Echoes brings a concert experience to the Mahalaxmi Racecourse Arena, with a set designed for fans who enjoy discovering fresh voices and singing along with a crowd. Check this page closer to the date for any organizer updates about performers and the running order.',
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
      description:
        'A gathering for developers and technology teams interested in TypeScript, modern web engineering, and practical uses of AI. The summit is designed to make room for learning, exchanging ideas, and meeting people building software across India. Session titles, speakers, and the day schedule should be confirmed by the event organizer before you travel.',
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
      description:
        'An evening T20 cricket fixture at Hyderabad’s Rajiv Gandhi International Stadium. Follow the action from the first delivery through the finish and enjoy the atmosphere of a live match with fellow supporters. Team and match-day announcements are not listed in this event record, so check organizer updates before the event.',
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
      description:
        'An intimate evening of Dastangoi, the Urdu oral storytelling tradition, at Kamani Auditorium. The performance centers on the spoken word, expressive narration, and stories shaped for a live audience. Arrive with time to find your place and settle in before the performance begins; any language or entry guidance will be provided by the organizer.',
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
      description:
        'A concert bringing Carnatic musical roots into a contemporary live setting at Music Academy Auditorium. Expect an evening focused on melody, rhythm, and the meeting of classical and modern influences. The performer list and program are not specified in this listing; refer to organizer announcements for the confirmed line-up.',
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
      description:
        'A stand-up comedy night at Bal Gandharva Rang Mandir, planned as a shared live show for Pune audiences. The listing is currently sold out, so new tickets cannot be reserved at this time. Performer details and any waitlist updates are controlled by the event organizer.',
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
      description:
        'An open-air concert at Mohor Kunja celebrating live music and Kolkata’s monsoon-season mood. The setting is suited to an evening of performances under the open sky, with the crowd and the city becoming part of the experience. Check the organizer’s updates for performer announcements, entry timing, and weather guidance.',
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
      description:
        'A conference for people shaping digital products and services for the many languages, contexts, and communities of India. Designing for Bharat brings the design conversation to Ahmedabad University Convention Centre, with space to share ideas and learn from practitioners. The session agenda and speakers are not included in this listing; check for organizer updates as the date approaches.',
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
      description:
        'A night-time T20 cricket fixture at Wankhede Stadium. Watch a fast-paced match in one of Mumbai’s best-known cricket venues and enjoy the live stadium atmosphere from the opening over to the final result. Match teams and gate-opening details are not specified here, so check organizer communications before setting out.',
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
      description:
        'A theatre festival spotlighting new voices and contemporary stories at Balgandharva Rangmandir. The event is intended for audiences curious about fresh work on stage and the ideas emerging from today’s theatre makers. Individual play titles, timings, and language details are not included in this listing; look for the organizer’s program announcement.',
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
        description: event.description,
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

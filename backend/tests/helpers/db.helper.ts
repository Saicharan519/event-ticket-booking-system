import { PrismaClient } from '@prisma/client';

const LOCAL_HOST_ALIASES = new Set(['localhost', '127.0.0.1', '::1', '[::1]']);

interface ParsedDatabaseTarget {
  host: string;
  port: string;
  database: string;
}

export function parseDatabaseTarget(connectionUrl: string): ParsedDatabaseTarget {
  const parsed = new URL(connectionUrl);
  const rawHost = parsed.hostname.toLowerCase();
  const host = LOCAL_HOST_ALIASES.has(rawHost) ? 'localhost' : rawHost;
  const port = parsed.port || '5432';
  const database = decodeURIComponent(parsed.pathname.replace(/^\/+/, ''));

  if (!database) {
    throw new Error('Database URL must specify a database name.');
  }

  return { host, port, database };
}

export function assertSafeTestDatabaseUrl(
  options: {
    nodeEnv?: string;
    testDatabaseUrl?: string;
    devDatabaseUrl?: string;
  } = {}
): string {
  const nodeEnv = options.nodeEnv ?? process.env.NODE_ENV;
  const testDatabaseUrl = options.testDatabaseUrl ?? process.env.DATABASE_URL_TEST;
  const devDatabaseUrl =
    options.devDatabaseUrl ??
    process.env.ORIGINAL_DATABASE_URL ??
    process.env.DATABASE_URL;

  if (nodeEnv !== 'test') {
    throw new Error(
      `Refusing to reset database: NODE_ENV must be "test" (got "${nodeEnv ?? 'undefined'}").`
    );
  }

  if (!testDatabaseUrl) {
    throw new Error(
      'Refusing to reset database: DATABASE_URL_TEST must be explicitly defined.'
    );
  }

  const testTarget = parseDatabaseTarget(testDatabaseUrl);

  if (!testTarget.database.endsWith('_test')) {
    throw new Error(
      `Refusing to reset database: test database name "${testTarget.database}" must end with "_test".`
    );
  }

  if (devDatabaseUrl) {
    const devTarget = parseDatabaseTarget(devDatabaseUrl);
    if (
      testTarget.host === devTarget.host &&
      testTarget.port === devTarget.port &&
      testTarget.database === devTarget.database
    ) {
      throw new Error(
        `Refusing to reset database: DATABASE_URL_TEST targets the same database (${testTarget.host}:${testTarget.port}/${testTarget.database}) as DATABASE_URL.`
      );
    }
  }

  return testDatabaseUrl;
}

export async function resetTestDatabase(prisma: PrismaClient): Promise<void> {
  assertSafeTestDatabaseUrl();
  await prisma.$executeRawUnsafe(
    'TRUNCATE TABLE bookings, events, users RESTART IDENTITY CASCADE;'
  );
}

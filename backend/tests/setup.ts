import dotenv from 'dotenv';
import { assertSafeTestDatabaseUrl } from './helpers/db.helper.js';

dotenv.config({ path: '.env.test', override: true });

// Validate DATABASE_URL_TEST differs from DATABASE_URL BEFORE redirecting PrismaClient.
const originalDevDatabaseUrl = process.env.DATABASE_URL;
const safeTestUrl = assertSafeTestDatabaseUrl({
  nodeEnv: process.env.NODE_ENV,
  testDatabaseUrl: process.env.DATABASE_URL_TEST,
  devDatabaseUrl: originalDevDatabaseUrl,
});

// Preserve original dev URL so subsequent resetTestDatabase() calls still guard against it.
process.env.ORIGINAL_DATABASE_URL = originalDevDatabaseUrl;

// Point runtime PrismaClient strictly at the validated test database.
process.env.DATABASE_URL = safeTestUrl;

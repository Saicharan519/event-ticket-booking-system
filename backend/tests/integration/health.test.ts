import { describe, expect, it } from 'vitest';
import request from 'supertest';
import { app } from '../../src/app.js';
import { assertSafeTestDatabaseUrl } from '../helpers/db.helper.js';

describe('Phase 0 Health Check & Test DB Safety Guard', () => {
  it('GET /api/health returns 200 with status ok', async () => {
    const response = await request(app).get('/api/health');

    expect(response.status).toBe(200);
    expect(response.body).toEqual({ status: 'ok' });
  });

  it('rejects reset when NODE_ENV is not test', () => {
    expect(() =>
      assertSafeTestDatabaseUrl({
        nodeEnv: 'development',
        testDatabaseUrl: 'postgresql://postgres:pw@localhost:5434/event_booking_test',
      })
    ).toThrow(/NODE_ENV must be "test"/);
  });

  it('rejects reset when DATABASE_URL_TEST is missing', () => {
    expect(() =>
      assertSafeTestDatabaseUrl({
        nodeEnv: 'test',
        testDatabaseUrl: '',
      })
    ).toThrow(/DATABASE_URL_TEST must be explicitly defined/);
  });

  it('rejects reset when test database name does not end with _test', () => {
    expect(() =>
      assertSafeTestDatabaseUrl({
        nodeEnv: 'test',
        testDatabaseUrl: 'postgresql://postgres:pw@localhost:5434/event_booking_dev',
      })
    ).toThrow(/must end with "_test"/);
  });

  it('rejects reset when test target matches dev target (including localhost aliases)', () => {
    expect(() =>
      assertSafeTestDatabaseUrl({
        nodeEnv: 'test',
        testDatabaseUrl: 'postgresql://postgres:pw@127.0.0.1:5433/event_booking_test',
        devDatabaseUrl: 'postgresql://postgres:pw@localhost:5433/event_booking_test',
      })
    ).toThrow(/targets the same database/);
  });

  it('accepts safe test database target distinct from dev database', () => {
    const url = 'postgresql://postgres:pw@localhost:5434/event_booking_test';
    expect(
      assertSafeTestDatabaseUrl({
        nodeEnv: 'test',
        testDatabaseUrl: url,
        devDatabaseUrl: 'postgresql://postgres:pw@localhost:5433/event_booking_dev',
      })
    ).toBe(url);
  });
});

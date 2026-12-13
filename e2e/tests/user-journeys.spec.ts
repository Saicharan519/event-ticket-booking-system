import { test, expect } from '@playwright/test';

const ADMIN_EMAIL = process.env.E2E_ADMIN_EMAIL ?? 'admin@example.com';
const ADMIN_PASSWORD = process.env.E2E_ADMIN_PASSWORD ?? 'AdminLocalDev123!';

const uniqueId = Date.now().toString(36).toUpperCase();
const testUserEmail = `e2e.user.${uniqueId.toLowerCase()}@example.com`;
const testUserPassword = 'StrongE2EPassword123!';
const testEventCode = `E2E-${uniqueId}`;
const testEventName = `Playwright Live ${uniqueId}`;
const soldOutEventCode = `SOLD-${uniqueId}`;
const soldOutEventName = `Sold Out Show ${uniqueId}`;

test.describe.serial('EventPass Core User Journeys (E2E - INR & Location)', () => {
  test('1. Admin event creation and management (create, edit, add seats)', async ({
    page,
  }) => {
    await page.goto('/login');
    await page.getByLabel('Email').fill(ADMIN_EMAIL);
    await page.getByLabel('Password', { exact: true }).fill(ADMIN_PASSWORD);
    await page.getByRole('button', { name: 'Sign in' }).click();

    await expect(
      page.getByRole('heading', { name: 'Upcoming events' })
    ).toBeVisible();

    await page.getByRole('link', { name: 'Admin' }).click();
    await expect(
      page.getByRole('heading', { name: 'Manage Events' })
    ).toBeVisible();

    // Create upcoming bookable event in Hyderabad
    await page.getByRole('button', { name: 'Create event' }).first().click();
    await page.getByLabel('Event code').fill(testEventCode);
    await page.getByLabel('Event name').fill(testEventName);
    await page.getByLabel('Venue').fill('Gachibowli Arena');
    await page.getByLabel('City', { exact: true }).fill('Hyderabad');
    await page.getByLabel('State').fill('Telangana');
    await page.getByLabel('Country').fill('India');
    await page.getByLabel('Ticket price (₹)').fill('750.00');
    await page.getByLabel('Available seats').fill('5');
    await page.getByRole('dialog').getByRole('button', { name: 'Create event' }).click();

    // Edit non-inventory details (confirm availableSeats is absent)
    const row = page.locator('tr', { hasText: testEventName });
    await expect(row).toBeVisible();
    await row.getByRole('button', { name: 'Edit' }).click();
    await expect(page.getByLabel('Available seats')).toHaveCount(0);
    await page.getByLabel('Venue').fill('Gachibowli Indoor Stadium');
    await page.getByRole('button', { name: 'Save changes' }).click();
    await expect(row.getByText('Gachibowli Indoor Stadium')).toBeVisible();

    // Add seats
    await row.getByRole('button', { name: 'Add Seats' }).click();
    await page.getByLabel('Seats to add').fill('5');
    await page.getByRole('button', { name: 'Confirm add seats' }).click();
    await expect(page.getByText(/Available seats: 10/)).toBeVisible();

    // Create sold-out event (0 seats) for journey #4
    await page.getByRole('button', { name: 'Create event' }).first().click();
    await page.getByLabel('Event code').fill(soldOutEventCode);
    await page.getByLabel('Event name').fill(soldOutEventName);
    await page.getByLabel('Venue').fill('Sold Out Hall');
    await page.getByLabel('City', { exact: true }).fill('Pune');
    await page.getByLabel('State').fill('Maharashtra');
    await page.getByLabel('Ticket price (₹)').fill('499.00');
    await page.getByLabel('Available seats').fill('0');
    await page.getByRole('dialog').getByRole('button', { name: 'Create event' }).click();
    await expect(page.locator('tr', { hasText: soldOutEventName })).toBeVisible();
  });

  test('2. User registration (with Confirm Password) and login', async ({ page }) => {
    await page.goto('/register');
    await page.getByLabel('Full name').fill('E2E Tester');
    await page.getByLabel('Email', { exact: true }).fill(testUserEmail);
    await page.getByLabel('Password', { exact: true }).fill(testUserPassword);
    await page.getByLabel('Confirm password').fill(testUserPassword);
    await page.getByRole('button', { name: 'Create account' }).click();

    await expect(
      page.getByRole('heading', { name: 'Upcoming events' })
    ).toBeVisible();

    await page.getByRole('button', { name: 'Log out' }).click();
    await expect(
      page.getByRole('heading', { name: 'Welcome back' })
    ).toBeVisible();

    await page.getByLabel('Email').fill(testUserEmail);
    await page.getByLabel('Password', { exact: true }).fill(testUserPassword);
    await page.getByRole('button', { name: 'Sign in' }).click();

    await expect(
      page.getByRole('heading', { name: 'Upcoming events' })
    ).toBeVisible();
  });

  test('3. Event discovery and searching by city and name', async ({ page }) => {
    await page.goto('/login');
    await page.getByLabel('Email').fill(testUserEmail);
    await page.getByLabel('Password', { exact: true }).fill(testUserPassword);
    await page.getByRole('button', { name: 'Sign in' }).click();

    await page.getByLabel('Event name').fill(testEventName);
    await page.getByLabel('City', { exact: true }).selectOption('Hyderabad');
    await page.getByRole('button', { name: 'Search', exact: true }).click();

    await expect(
      page.locator('article', { hasText: testEventName })
    ).toBeVisible();
    await expect(page.getByText(soldOutEventName)).toHaveCount(0);
  });

  test('4. Booking failure when sold out (button disabled)', async ({ page }) => {
    await page.goto('/login');
    await page.getByLabel('Email').fill(testUserEmail);
    await page.getByLabel('Password', { exact: true }).fill(testUserPassword);
    await page.getByRole('button', { name: 'Sign in' }).click();

    const soldOutCard = page.locator('article', { hasText: soldOutEventName });
    await expect(soldOutCard).toBeVisible();
    await expect(
      soldOutCard.getByRole('button', { name: 'Sold out' })
    ).toBeDisabled();
  });

  test('5. Successful ticket booking with INR total and confirmation receipt', async ({
    page,
  }) => {
    await page.goto('/login');
    await page.getByLabel('Email').fill(testUserEmail);
    await page.getByLabel('Password', { exact: true }).fill(testUserPassword);
    await page.getByRole('button', { name: 'Sign in' }).click();

    const card = page.locator('article', { hasText: testEventName });
    await card.getByRole('button', { name: 'Book tickets' }).click();
    await page.getByRole('button', { name: 'Increase tickets' }).click();
    await expect(page.getByText('₹1,500').first()).toBeVisible();
    await page.getByRole('button', { name: 'Confirm booking' }).click();

    await expect(
      page.getByRole('heading', { name: 'Booking confirmed' })
    ).toBeVisible();
    await page.getByRole('button', { name: 'Done' }).click();
    await expect(card.getByText('Only 8 tickets left')).toBeVisible();
  });

  test('6. Booking cancellation restores seats and cleans up E2E events', async ({
    page,
  }) => {
    await page.goto('/login');
    await page.getByLabel('Email').fill(testUserEmail);
    await page.getByLabel('Password', { exact: true }).fill(testUserPassword);
    await page.getByRole('button', { name: 'Sign in' }).click();

    await page.getByRole('link', { name: 'My Bookings' }).click();
    const bookingCard = page.locator('article', { hasText: testEventName });
    await expect(bookingCard.getByText('₹1,500')).toBeVisible();
    await bookingCard.getByRole('button', { name: 'Cancel booking' }).click();
    await page.getByRole('button', { name: 'Yes, cancel booking' }).click();

    await expect(page.getByText(/Booking cancelled/)).toBeVisible();
    await expect(bookingCard.getByText('Cancelled', { exact: true })).toBeVisible();

    await page.getByRole('link', { name: 'Events', exact: true }).click();
    const eventCard = page.locator('article', { hasText: testEventName });
    await expect(eventCard.getByText('Only 10 tickets left')).toBeVisible();

    // Admin cleanup
    await page.getByRole('button', { name: 'Log out' }).click();
    await page.getByLabel('Email').fill(ADMIN_EMAIL);
    await page.getByLabel('Password', { exact: true }).fill(ADMIN_PASSWORD);
    await page.getByRole('button', { name: 'Sign in' }).click();
    await page.getByRole('link', { name: 'Admin' }).click();

    for (const name of [testEventName, soldOutEventName]) {
      const row = page.locator('tr', { hasText: name });
      await row.getByRole('button', { name: 'Delete' }).click();
      await page.getByRole('button', { name: 'Confirm delete' }).click();
      await expect(page.getByText(`Deleted event "${name}".`)).toBeVisible();
    }
  });
});

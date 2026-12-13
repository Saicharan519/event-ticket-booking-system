import { describe, expect, it, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { AppRoutes } from '../src/App';
import { AuthProvider } from '../src/context/AuthContext';

function renderAt(path: string) {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <AuthProvider>
        <AppRoutes />
      </AuthProvider>
    </MemoryRouter>
  );
}

describe('Frontend Auth & Route Protection', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    localStorage.clear();
  });

  it('renders public LandingPage at / with calls to action', async () => {
    renderAt('/');
    expect(
      await screen.findByRole('heading', { name: /book india's best/i })
    ).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /explore upcoming events/i })).toBeInTheDocument();
  });

  it('redirects unauthenticated users from /events to /login', async () => {
    renderAt('/events');
    expect(await screen.findByRole('heading', { name: /welcome back/i })).toBeInTheDocument();
  });

  it('validates login form and shows API error message on failed login', async () => {
    const user = userEvent.setup();
    vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(
      new Response(
        JSON.stringify({ error: { code: 'UNAUTHORIZED', message: 'Invalid email or password' } }),
        { status: 401, headers: { 'Content-Type': 'application/json' } }
      )
    );

    renderAt('/login');

    await user.type(screen.getByLabelText(/email/i), 'alice@example.com');
    await user.type(screen.getByLabelText(/^password$/i), 'WrongPass123!');
    await user.click(screen.getByRole('button', { name: /sign in/i }));

    expect(await screen.findByText(/invalid email or password/i)).toBeInTheDocument();
  });

  it('validates confirm password mismatch on registration', async () => {
    const user = userEvent.setup();
    renderAt('/register');

    await user.type(screen.getByLabelText(/full name/i), 'Alice');
    await user.type(screen.getByLabelText(/^email$/i), 'alice@example.com');
    await user.type(screen.getByLabelText(/^password$/i), 'StrongPass123!');
    await user.type(screen.getByLabelText(/confirm password/i), 'Mismatch123!');
    await user.click(screen.getByRole('button', { name: /create account/i }));

    expect(await screen.findByText(/passwords do not match/i)).toBeInTheDocument();
    expect(localStorage.getItem('eventpass_token')).toBeNull();
  });

  it('registers a user, persists JWT in localStorage, and navigates to /events', async () => {
    const user = userEvent.setup();
    vi.spyOn(globalThis, 'fetch')
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            token: 'fake.jwt.token',
            user: { id: 'u1', name: 'Alice', email: 'alice@example.com', role: 'USER' },
          }),
          { status: 201, headers: { 'Content-Type': 'application/json' } }
        )
      )
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ events: [] }), {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        })
      );

    renderAt('/register');

    await user.type(screen.getByLabelText(/full name/i), 'Alice');
    await user.type(screen.getByLabelText(/^email$/i), 'alice@example.com');
    await user.type(screen.getByLabelText(/^password$/i), 'StrongPass123!');
    await user.type(screen.getByLabelText(/confirm password/i), 'StrongPass123!');
    await user.click(screen.getByRole('button', { name: /create account/i }));

    await waitFor(() => {
      expect(localStorage.getItem('eventpass_token')).toBe('fake.jwt.token');
    });
    expect(
      await screen.findByRole('heading', { name: /upcoming events/i })
    ).toBeInTheDocument();
  });

  it('blocks non-admin USER from /admin/events', async () => {
    localStorage.setItem('eventpass_token', 'user.jwt.token');
    localStorage.setItem(
      'eventpass_user',
      JSON.stringify({ id: 'u1', name: 'Alice', email: 'alice@example.com', role: 'USER' })
    );

    renderAt('/admin/events');

    expect(await screen.findByText(/access denied/i)).toBeInTheDocument();
  });

  it('allows ADMIN to access /admin/events', async () => {
    localStorage.setItem('eventpass_token', 'admin.jwt.token');
    localStorage.setItem(
      'eventpass_user',
      JSON.stringify({ id: 'a1', name: 'Admin', email: 'admin@example.com', role: 'ADMIN' })
    );

    renderAt('/admin/events');

    expect(await screen.findByRole('heading', { name: /manage events/i })).toBeInTheDocument();
  });
});

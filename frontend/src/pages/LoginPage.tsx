import { useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ApiError } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { Button } from '../components/common/Button';
import { Input } from '../components/common/Input';

export function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);

    try {
      await login(email.trim(), password);
      navigate('/events');
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err.message
          : 'Unable to sign in. Please try again.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <main className="grid min-h-[calc(100vh-4rem)] grid-cols-1 bg-surface lg:grid-cols-12">
      {/* Full-height photographic left panel */}
      <section className="relative hidden overflow-hidden bg-ink lg:col-span-6 lg:block">
        <img
          src="/posters/concert.jpg"
          alt="Live music stage in India"
          className="h-full w-full object-cover opacity-80"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-ink via-ink/55 to-ink/25" />

        <div className="absolute inset-0 flex flex-col justify-end p-12 text-white">
          <h2 className="max-w-md text-4xl font-extrabold leading-[1.08] tracking-tight">
            Your seat at the next big night out.
          </h2>
          <p className="mt-3 max-w-md text-sm leading-relaxed text-slate-200">
            Discover concerts, summits, stadium matches, and stage plays across
            Mumbai, Bengaluru, Hyderabad, Delhi NCR, Chennai, and Pune.
          </p>
        </div>
      </section>

      {/* Clean sign-in panel */}
      <div className="flex items-center justify-center bg-canvas px-4 py-12 lg:col-span-6 lg:px-12">
        <div className="ep-animate-hero w-full max-w-md rounded-xl border border-hairline bg-surface p-8 shadow-sm sm:p-10">
          <div className="mb-6">
            <h1 className="text-2xl font-extrabold tracking-tight text-ink">
              Welcome back
            </h1>
            <p className="mt-1 text-sm text-ink-muted">
              Sign in to browse events and manage your bookings.
            </p>
          </div>

          {error && (
            <div
              role="alert"
              className="mb-4 rounded-lg border border-rose-200 bg-marquee-soft px-3.5 py-2.5 text-sm text-marquee"
            >
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <Input
              label="Email"
              type="email"
              autoComplete="email"
              placeholder="you@example.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
            <Input
              label="Password"
              type="password"
              autoComplete="current-password"
              placeholder="Enter your password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
            <Button type="submit" className="w-full" size="lg" loading={submitting}>
              Sign in
            </Button>
          </form>

          <p className="mt-6 text-center text-sm text-ink-muted">
            New to EventPass?{' '}
            <Link
              to="/register"
              className="font-semibold text-marquee hover:text-marquee-hover"
            >
              Create an account
            </Link>
          </p>
        </div>
      </div>
    </main>
  );
}

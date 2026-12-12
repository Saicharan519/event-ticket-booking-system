import { useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ApiError } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { Button } from '../components/common/Button';
import { Input } from '../components/common/Input';

export function RegisterPage() {
  const { register } = useAuth();
  const navigate = useNavigate();

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);

    if (name.trim().length < 2) {
      setError('Name must be at least 2 characters.');
      return;
    }
    if (password.length < 8) {
      setError('Password must be at least 8 characters.');
      return;
    }
    if (password !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }

    setSubmitting(true);
    try {
      await register(name.trim(), email.trim(), password);
      navigate('/events');
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err.message
          : 'Unable to create account. Please try again.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <main className="grid min-h-[calc(100vh-4rem)] grid-cols-1 bg-surface lg:grid-cols-12">
      <section className="relative hidden overflow-hidden bg-ink lg:col-span-6 lg:block">
        <img
          src="/posters/theatre.jpg"
          alt="Stage theatre lighting"
          className="h-full w-full object-cover opacity-80"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-ink via-ink/55 to-ink/25" />

        <div className="absolute inset-0 flex flex-col justify-end p-12 text-white">
          <h2 className="max-w-md text-4xl font-extrabold leading-[1.08] tracking-tight">
            Book in seconds. Keep every price locked in.
          </h2>
          <p className="mt-3 max-w-md text-sm leading-relaxed text-slate-200">
            Create an account to reserve seats with real-time inventory
            protection, transparent ₹ pricing, and cancellation before any show
            starts.
          </p>
        </div>
      </section>

      <div className="flex items-center justify-center bg-canvas px-4 py-12 lg:col-span-6 lg:px-12">
        <div className="ep-animate-hero w-full max-w-md rounded-xl border border-hairline bg-surface p-8 shadow-sm sm:p-10">
          <div className="mb-6">
            <h1 className="text-2xl font-extrabold tracking-tight text-ink">
              Create your account
            </h1>
            <p className="mt-1 text-sm text-ink-muted">
              Start discovering live events across India.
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
              label="Full name"
              type="text"
              autoComplete="name"
              placeholder="Aarav Sharma"
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
            />
            <Input
              label="Email"
              type="email"
              autoComplete="email"
              placeholder="aarav@example.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
            <Input
              label="Password"
              type="password"
              autoComplete="new-password"
              placeholder="At least 8 characters"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
            <Input
              label="Confirm password"
              type="password"
              autoComplete="new-password"
              placeholder="Re-enter your password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              required
            />
            <Button type="submit" className="w-full" size="lg" loading={submitting}>
              Create account
            </Button>
          </form>

          <p className="mt-6 text-center text-sm text-ink-muted">
            Already have an account?{' '}
            <Link
              to="/login"
              className="font-semibold text-marquee hover:text-marquee-hover"
            >
              Sign in
            </Link>
          </p>
        </div>
      </div>
    </main>
  );
}

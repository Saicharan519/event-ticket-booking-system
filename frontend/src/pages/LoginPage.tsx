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
    <main className="mx-auto grid min-h-[calc(100vh-4rem)] max-w-6xl grid-cols-1 items-center gap-8 px-4 py-10 lg:grid-cols-2 lg:px-6">
      {/* Editorial showcase panel */}
      <section className="relative hidden overflow-hidden rounded-3xl bg-gradient-to-br from-slate-950 via-indigo-950 to-rose-950 p-10 text-white shadow-xl lg:flex lg:min-h-[520px] lg:flex-col lg:justify-between">
        <div className="absolute -right-20 -top-20 h-64 w-64 rounded-full bg-rose-500/20 blur-3xl" />
        <div className="absolute -bottom-24 -left-16 h-72 w-72 rounded-full bg-indigo-500/25 blur-3xl" />

        <div className="relative z-10">
          <span className="inline-flex rounded-full bg-white/10 px-3 py-1 text-xs font-semibold tracking-wider text-rose-200 backdrop-blur-sm">
            LIVE ACROSS INDIA
          </span>
          <h2 className="mt-5 text-4xl font-extrabold leading-tight tracking-tight">
            Concerts, summits, sports &amp; theatre — all in one pass.
          </h2>
          <p className="mt-4 max-w-md text-sm leading-relaxed text-slate-300">
            Book verified tickets in INR with real-time seat inventory,
            locked-in price history, and instant cancellations before showtime.
          </p>
        </div>

        <div className="relative z-10 grid grid-cols-3 gap-3 border-t border-white/10 pt-6 text-center">
          <div className="rounded-2xl bg-white/5 p-3">
            <p className="text-lg font-bold text-white">6+</p>
            <p className="text-xs text-slate-300">Major Cities</p>
          </div>
          <div className="rounded-2xl bg-white/5 p-3">
            <p className="text-lg font-bold text-white">₹ INR</p>
            <p className="text-xs text-slate-300">Transparent Pricing</p>
          </div>
          <div className="rounded-2xl bg-white/5 p-3">
            <p className="text-lg font-bold text-white">100%</p>
            <p className="text-xs text-slate-300">Safe Inventory</p>
          </div>
        </div>
      </section>

      {/* Sign in card */}
      <div className="mx-auto w-full max-w-md rounded-3xl border border-slate-200 bg-white p-8 shadow-sm sm:p-10">
        <div className="mb-7">
          <h1 className="text-2xl font-extrabold tracking-tight text-slate-900">
            Welcome back
          </h1>
          <p className="mt-1.5 text-sm text-slate-500">
            Sign in to discover events and manage your bookings.
          </p>
        </div>

        {error && (
          <div
            role="alert"
            className="mb-4 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-sm text-rose-700"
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
            placeholder="••••••••"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
          />
          <Button type="submit" className="w-full" size="lg" loading={submitting}>
            Sign in
          </Button>
        </form>

        <p className="mt-6 text-center text-sm text-slate-600">
          Don&apos;t have an account?{' '}
          <Link
            to="/register"
            className="font-semibold text-rose-600 hover:text-rose-500"
          >
            Create one
          </Link>
        </p>
      </div>
    </main>
  );
}

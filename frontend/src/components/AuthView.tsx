import { useState, type FormEvent } from 'react';
import { CalendarCheck2, Lock, Mail, Sparkles, Ticket, User as UserIcon } from 'lucide-react';
import { api, ApiError } from '../api/client';
import type { AuthResponse } from '../types/api';

interface AuthViewProps {
  onAuthenticated: (auth: AuthResponse) => void;
}

export function AuthView({ onAuthenticated }: AuthViewProps) {
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);

    try {
      const response =
        mode === 'login'
          ? await api.login({ email, password })
          : await api.register({ name, email, password });
      onAuthenticated(response);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Unable to reach server. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  const fillDemoAdmin = () => {
    setMode('login');
    setEmail('admin@eventhub.com');
    setPassword('Admin@123');
    setError(null);
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-950 via-indigo-950 to-slate-900 px-4 py-10 text-white sm:px-6 lg:px-8">
      <div className="mx-auto grid max-w-6xl items-center gap-10 lg:grid-cols-12">
        {/* Left editorial showcase */}
        <div className="space-y-7 lg:col-span-6">
          <div className="inline-flex items-center gap-2 rounded-full border border-indigo-400/30 bg-indigo-500/15 px-3.5 py-1.5 text-xs font-semibold tracking-wide text-indigo-200">
            <Sparkles className="h-3.5 w-3.5" />
            <span>StagePass Event Ticketing Platform</span>
          </div>

          <h1 className="font-display text-4xl font-extrabold leading-tight tracking-tight sm:text-5xl">
            Discover unforgettable live experiences &amp; book seats in seconds.
          </h1>

          <p className="max-w-xl text-base leading-relaxed text-slate-300">
            Browse curated concerts, tech conferences, championship matches, and theatre premieres.
            Real-time seat availability, instant ticket confirmation, and hassle-free cancellations.
          </p>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="rounded-2xl border border-white/10 bg-white/5 p-4 backdrop-blur-sm">
              <Ticket className="mb-2.5 h-5 w-5 text-indigo-400" />
              <h3 className="font-semibold text-white">Live Seat Inventory</h3>
              <p className="mt-1 text-xs leading-relaxed text-slate-300">
                Atomic ticket reservations ensure accurate seat counts and instant booking records.
              </p>
            </div>
            <div className="rounded-2xl border border-white/10 bg-white/5 p-4 backdrop-blur-sm">
              <CalendarCheck2 className="mb-2.5 h-5 w-5 text-emerald-400" />
              <h3 className="font-semibold text-white">Flexible Management</h3>
              <p className="mt-1 text-xs leading-relaxed text-slate-300">
                Filter by category, date, or budget, and cancel upcoming bookings before showtime.
              </p>
            </div>
          </div>
        </div>

        {/* Right authentication card */}
        <div className="lg:col-span-6">
          <div className="mx-auto max-w-md rounded-3xl border border-slate-200/15 bg-white p-7 text-slate-900 shadow-2xl sm:p-8">
            <div className="mb-6 flex rounded-xl bg-slate-100 p-1">
              <button
                type="button"
                onClick={() => {
                  setMode('login');
                  setError(null);
                }}
                className={`flex-1 rounded-lg py-2.5 text-sm font-semibold transition ${
                  mode === 'login' ? 'bg-white text-indigo-700 shadow-sm' : 'text-slate-600'
                }`}
              >
                Sign In
              </button>
              <button
                type="button"
                onClick={() => {
                  setMode('register');
                  setError(null);
                }}
                className={`flex-1 rounded-lg py-2.5 text-sm font-semibold transition ${
                  mode === 'register' ? 'bg-white text-indigo-700 shadow-sm' : 'text-slate-600'
                }`}
              >
                Create Account
              </button>
            </div>

            <h2 className="font-display text-2xl font-bold text-slate-900">
              {mode === 'login' ? 'Welcome back' : 'Join StagePass'}
            </h2>
            <p className="mt-1 text-sm text-slate-500">
              {mode === 'login'
                ? 'Sign in to browse upcoming events and manage your bookings.'
                : 'Create a free account to reserve tickets for upcoming events.'}
            </p>

            {error && (
              <div
                role="alert"
                className="mt-4 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-700"
              >
                {error}
              </div>
            )}

            <form onSubmit={handleSubmit} className="mt-6 space-y-4">
              {mode === 'register' && (
                <div>
                  <label htmlFor="auth-name" className="mb-1.5 block text-sm font-medium text-slate-700">
                    Full Name
                  </label>
                  <div className="relative">
                    <UserIcon className="pointer-events-none absolute left-3.5 top-3 h-4 w-4 text-slate-400" />
                    <input
                      id="auth-name"
                      type="text"
                      required
                      minLength={2}
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="Alex Rivera"
                      className="w-full rounded-xl border border-slate-200 py-2.5 pl-10 pr-3.5 text-sm outline-none transition focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20"
                    />
                  </div>
                </div>
              )}

              <div>
                <label htmlFor="auth-email" className="mb-1.5 block text-sm font-medium text-slate-700">
                  Email Address
                </label>
                <div className="relative">
                  <Mail className="pointer-events-none absolute left-3.5 top-3 h-4 w-4 text-slate-400" />
                  <input
                    id="auth-email"
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@example.com"
                    className="w-full rounded-xl border border-slate-200 py-2.5 pl-10 pr-3.5 text-sm outline-none transition focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="auth-password" className="mb-1.5 block text-sm font-medium text-slate-700">
                  Password
                </label>
                <div className="relative">
                  <Lock className="pointer-events-none absolute left-3.5 top-3 h-4 w-4 text-slate-400" />
                  <input
                    id="auth-password"
                    type="password"
                    required
                    minLength={6}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Minimum 6 characters"
                    className="w-full rounded-xl border border-slate-200 py-2.5 pl-10 pr-3.5 text-sm outline-none transition focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="w-full rounded-xl bg-indigo-600 px-4 py-3 text-sm font-semibold text-white shadow-md shadow-indigo-600/20 transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {submitting
                  ? 'Please wait...'
                  : mode === 'login'
                    ? 'Sign In to StagePass'
                    : 'Create Account'}
              </button>
            </form>

            <div className="mt-6 rounded-2xl border border-slate-200 bg-slate-50 p-3.5 text-xs text-slate-600">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <span className="font-semibold text-slate-800">Demo Admin Account:</span>{' '}
                  <code>admin@eventhub.com</code> / <code>Admin@123</code>
                </div>
                <button
                  type="button"
                  onClick={fillDemoAdmin}
                  className="shrink-0 rounded-lg bg-white px-2.5 py-1 font-semibold text-indigo-600 shadow-xs ring-1 ring-slate-200 transition hover:bg-indigo-50"
                >
                  Auto-fill
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

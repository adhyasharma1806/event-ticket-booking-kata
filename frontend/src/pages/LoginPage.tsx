import { useState } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { ApiError } from '../api/client';

/** Sign-in form. Redirects back to whatever the user was trying to reach. */
export function LoginPage() {
  const { login, user } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const from = (location.state as { from?: string } | null)?.from ?? '/';

  if (user) {
    return <Navigate to={from} replace />;
  }

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    setBusy(true);
    setError(null);
    try {
      await login(email.trim(), password);
      navigate(from, { replace: true });
    } catch (caught) {
      setError(caught instanceof ApiError ? caught.message : 'Could not sign in. Please try again.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="mx-auto grid w-full max-w-5xl gap-8 py-6 lg:grid-cols-2 lg:items-center lg:py-16">
      <section className="hidden lg:block">
        <p className="badge border-accent-400/40 text-accent-400">Event ticket booking</p>
        <h1 className="mt-4 font-display text-4xl font-semibold leading-tight text-white">
          Find your next night out.
        </h1>
        <p className="mt-4 max-w-md text-slate-400">
          Browse concerts, conferences, sports and theatre, book seats in a couple of taps, and manage every
          booking in one place.
        </p>
        <ul className="mt-8 space-y-3 text-sm text-slate-300">
          <li>• Live seat counts, so you always know what is left.</li>
          <li>• Prices locked at the moment you book.</li>
          <li>• Cancel before the doors open and your seats come back.</li>
        </ul>
      </section>

      <section className="card p-6 sm:p-8">
        <h2 className="font-display text-2xl font-semibold text-white">Welcome back</h2>
        <p className="mt-1 text-sm text-slate-400">Sign in to book tickets and see your bookings.</p>

        <form className="mt-6 space-y-4" onSubmit={submit}>
          <div>
            <label className="label" htmlFor="email">
              Email
            </label>
            <input
              id="email"
              className="field"
              type="email"
              autoComplete="email"
              required
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              placeholder="you@example.com"
            />
          </div>
          <div>
            <label className="label" htmlFor="password">
              Password
            </label>
            <input
              id="password"
              className="field"
              type="password"
              autoComplete="current-password"
              required
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              placeholder="Your password"
            />
          </div>

          {error ? (
            <p role="alert" className="rounded-xl border border-rose-400/30 bg-rose-500/10 px-3 py-2 text-sm text-rose-200">
              {error}
            </p>
          ) : null}

          <button type="submit" className="btn-primary w-full" disabled={busy}>
            {busy ? 'Signing in...' : 'Sign in'}
          </button>
        </form>

        <p className="mt-6 text-center text-sm text-slate-400">
          New here?{' '}
          <Link to="/register" className="font-semibold text-accent-400 hover:text-accent-500">
            Create an account
          </Link>
        </p>
      </section>
    </div>
  );
}

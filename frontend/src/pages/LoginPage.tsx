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
    <div className="grid min-h-screen lg:grid-cols-[1.1fr_1fr]">
      <section className="relative hidden flex-col justify-between bg-ink p-10 text-paper lg:flex">
        <div className="flex items-baseline justify-between">
          <span className="font-display text-2xl uppercase leading-none tracking-tightest">Ticketly</span>
          <span className="font-display text-[10px] uppercase tracking-micro text-paper/50">Event ticket booking</span>
        </div>
        <div>
          <h1 className="font-display text-[clamp(3rem,6vw,5.5rem)] uppercase leading-[0.84] tracking-tightest">
            Find your next night out.
          </h1>
          <p className="mt-6 max-w-sm font-serif text-lg leading-snug text-paper/70">
            Concerts, conferences, sport and theatre, with live seat counts and prices locked at the moment you book.
          </p>
        </div>
        <div className="grid grid-cols-3 gap-6 border-t border-paper/20 pt-6 font-display text-[10px] uppercase tracking-micro text-paper/60">
          <span>Seats update live</span>
          <span>Cancel before doors</span>
          <span>Prices frozen</span>
        </div>
      </section>

      <section className="flex items-center justify-center bg-paper px-6 py-12 sm:px-12">
        <div className="w-full max-w-sm">
          <p className="font-display text-[10px] uppercase tracking-micro text-ink/50">Welcome back</p>
          <h2 className="mt-2 font-display text-4xl uppercase leading-[0.9] tracking-tightest text-ink">
            Sign in
          </h2>

          <form className="mt-8 space-y-6" onSubmit={submit}>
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
              <p role="alert" className="border border-oxblood bg-oxblood/5 px-3 py-2 font-serif text-sm text-oxblood">
                {error}
              </p>
            ) : null}

            <button type="submit" className="btn-primary w-full" disabled={busy}>
              {busy ? 'Signing in' : 'Sign in'}
            </button>
          </form>

          <p className="mt-8 font-serif text-sm text-ink/60">
            New here?{' '}
            <Link to="/register" className="font-semibold text-ink underline decoration-flame decoration-2">
              Create an account
            </Link>
          </p>
        </div>
      </section>
    </div>
  );
}

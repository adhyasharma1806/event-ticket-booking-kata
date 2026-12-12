import { useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { ApiError } from '../api/client';

/** Sign-up form. The API returns a token, so the user is signed in immediately. */
export function RegisterPage() {
  const { register, user } = useAuth();
  const navigate = useNavigate();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  if (user) {
    return <Navigate to="/" replace />;
  }

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    setBusy(true);
    setError(null);
    try {
      await register(name.trim(), email.trim(), password);
      navigate('/', { replace: true });
    } catch (caught) {
      setError(caught instanceof ApiError ? caught.message : 'Could not create the account.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="grid min-h-screen lg:grid-cols-[1fr_1.1fr]">
      <section className="flex items-center justify-center bg-paper px-6 py-12 sm:px-12">
        <div className="w-full max-w-sm">
          <p className="font-display text-[10px] uppercase tracking-micro text-ink/50">Free account</p>
          <h2 className="mt-2 font-display text-4xl uppercase leading-[0.9] tracking-tightest text-ink">
            Create account
          </h2>

          <form className="mt-8 space-y-6" onSubmit={submit}>
            <div>
              <label className="label" htmlFor="name">
                Name
              </label>
              <input
                id="name"
                className="field"
                required
                value={name}
                onChange={(event) => setName(event.target.value)}
                placeholder="Your name"
              />
            </div>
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
                autoComplete="new-password"
                required
                minLength={8}
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                placeholder="At least 8 characters"
              />
            </div>

            {error ? (
              <p role="alert" className="border border-oxblood bg-oxblood/5 px-3 py-2 font-serif text-sm text-oxblood">
                {error}
              </p>
            ) : null}

            <button type="submit" className="btn-primary w-full" disabled={busy}>
              {busy ? 'Creating account' : 'Create account'}
            </button>
          </form>

          <p className="mt-8 font-serif text-sm text-ink/60">
            Already have an account?{' '}
            <Link to="/login" className="font-semibold text-ink underline decoration-flame decoration-2">
              Sign in
            </Link>
          </p>
        </div>
      </section>

      <section className="relative hidden flex-col justify-between bg-oxblood p-10 text-paper lg:flex">
        <div className="flex items-baseline justify-between">
          <span className="font-display text-2xl uppercase leading-none tracking-tightest">Ticketly</span>
          <span className="font-display text-[10px] uppercase tracking-micro text-paper/50">Join in a minute</span>
        </div>
        <div>
          <h1 className="font-display text-[clamp(3rem,6vw,5.5rem)] uppercase leading-[0.84] tracking-tightest">
            Book in seconds.
          </h1>
          <p className="mt-6 max-w-sm font-serif text-lg leading-snug text-paper/70">
            One account holds every booking: the seats you picked, the price you paid, and the ones you cancelled.
          </p>
        </div>
        <div className="border-t border-paper/20 pt-6 font-display text-[10px] uppercase tracking-micro text-paper/60">
          No card stored · Cancel before doors
        </div>
      </section>
    </div>
  );
}

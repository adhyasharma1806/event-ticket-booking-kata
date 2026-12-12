import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const navLinkClass = ({ isActive }: { isActive: boolean }) =>
  `font-display text-[11px] uppercase tracking-micro transition-colors duration-150 ease-editorial ${
    isActive ? 'text-flame' : 'text-ink/60 hover:text-ink'
  }`;

/**
 * App shell.
 *
 * The layout borrows the reference's editorial habits: a full-bleed header with
 * a hairline rule, a thin vertical rail of rotated micro type on wide screens,
 * and content that sits on the edges rather than floating in a rounded card.
 */
export function Layout() {
  const { user, logout, isAdmin } = useAuth();
  const navigate = useNavigate();

  return (
    <div className="flex min-h-screen flex-col">
      <header className="sticky top-0 z-40 border-b border-ink/20 bg-paper/95 backdrop-blur-sm">
        <div className="flex items-stretch justify-between gap-4 px-5 py-4 sm:px-8">
          <Link to="/" className="group flex items-baseline gap-3">
            <span className="font-display text-2xl uppercase leading-none tracking-tightest">Ticketly</span>
            <span className="hidden font-serif text-sm italic text-ink/50 sm:inline">event ticket booking</span>
          </Link>

          <nav className="flex items-center gap-5 sm:gap-7">
            <NavLink to="/" end className={navLinkClass}>
              Events
            </NavLink>
            <NavLink to="/bookings" className={navLinkClass}>
              My bookings
            </NavLink>
            {isAdmin ? (
              <NavLink to="/admin" className={navLinkClass}>
                Admin
              </NavLink>
            ) : null}
          </nav>

          <div className="flex items-center gap-3">
            {user ? (
              <>
                <div className="hidden text-right sm:block">
                  <p className="font-display text-[10px] uppercase tracking-micro text-ink/50">{user.role}</p>
                  <p className="font-serif text-sm text-ink/80">{user.email}</p>
                </div>
                <button
                  type="button"
                  className="btn-ghost px-3 py-2"
                  onClick={() => {
                    logout();
                    navigate('/login');
                  }}
                >
                  Sign out
                </button>
              </>
            ) : (
              <>
                <Link to="/login" className="btn-ghost px-3 py-2">
                  Sign in
                </Link>
                <Link to="/register" className="btn-primary px-3 py-2">
                  Create account
                </Link>
              </>
            )}
          </div>
        </div>
      </header>

      <div className="flex flex-1">
        <div className="relative hidden w-14 shrink-0 border-r border-ink/20 lg:block">
          <p className="absolute left-1/2 top-24 -translate-x-1/2 -rotate-90 whitespace-nowrap font-display text-[10px] uppercase tracking-micro text-ink/40">
            Seats, prices, bookings
          </p>
        </div>

        <main className="min-w-0 flex-1 px-5 py-8 sm:px-8 sm:py-12">
          <div className="mx-auto w-full max-w-[1320px]">
            <Outlet />
          </div>
        </main>
      </div>

      <footer className="border-t border-ink/20 px-5 py-6 sm:px-8">
        <div className="mx-auto flex w-full max-w-[1320px] flex-col gap-2 sm:flex-row sm:items-baseline sm:justify-between">
          <p className="font-display text-[10px] uppercase tracking-micro text-ink/50">
            Ticketly · test-driven event ticket booking
          </p>
          <p className="flex items-baseline gap-4 font-serif text-sm italic text-ink/50">
            <span>Node, Express, Postgres, React, Tailwind</span>
            <a
              className="not-italic underline decoration-ink/30 underline-offset-4 hover:text-ink"
              href="https://github.com/adhyasharma1806/event-ticket-booking-kata"
              rel="noreferrer"
              target="_blank"
            >
              source
            </a>
          </p>
        </div>
      </footer>
    </div>
  );
}

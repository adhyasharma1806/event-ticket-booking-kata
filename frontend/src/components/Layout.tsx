import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { TicketIcon } from './icons';

const navLinkClass = ({ isActive }: { isActive: boolean }) =>
  `rounded-lg px-3 py-2 text-sm font-medium transition ${
    isActive ? 'bg-white/10 text-white' : 'text-slate-400 hover:text-slate-100'
  }`;

/** App shell: brand, navigation and the signed-in user. */
export function Layout() {
  const { user, logout, isAdmin } = useAuth();
  const navigate = useNavigate();

  return (
    <div className="flex min-h-screen flex-col">
      <header className="sticky top-0 z-40 border-b border-white/5 bg-ink-950/80 backdrop-blur">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-3 px-4 py-3 sm:px-6">
          <Link to="/" className="flex items-center gap-2">
            <span className="grid h-9 w-9 place-items-center rounded-xl bg-accent-500/20 text-accent-400">
              <TicketIcon className="h-5 w-5" />
            </span>
            <span className="font-display text-lg font-semibold tracking-tight">Ticketly</span>
          </Link>

          <nav className="ml-auto flex items-center gap-1">
            <NavLink to="/" end className={navLinkClass}>
              Events
            </NavLink>
            <NavLink to="/bookings" className={navLinkClass}>
              My Bookings
            </NavLink>
            {isAdmin ? (
              <NavLink to="/admin" className={navLinkClass}>
                Admin
              </NavLink>
            ) : null}
          </nav>

          <div className="flex items-center gap-2">
            {user ? (
              <>
                <div className="hidden text-right sm:block">
                  <p className="text-sm font-medium leading-tight text-slate-200">{user.email}</p>
                  <p className="text-[11px] uppercase tracking-wider text-slate-500">{user.role}</p>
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

      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-6 sm:px-6 sm:py-10">
        <Outlet />
      </main>

      <footer className="border-t border-white/5 px-4 py-6 text-center text-xs text-slate-500">
        Ticketly · a test-driven event ticket booking kata · Node, Express, SQLite, React and Tailwind
      </footer>
    </div>
  );
}

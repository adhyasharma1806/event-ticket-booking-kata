import type { ReactNode } from 'react';
import { TicketIcon } from './icons';

export function Spinner({ label = 'Loading' }: { label?: string }) {
  return (
    <div className="flex items-center justify-center gap-3 py-16 text-sm text-slate-400" role="status">
      <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/20 border-t-accent-400" />
      {label}
    </div>
  );
}

export function EmptyState({ title, hint, action }: { title: string; hint?: string; action?: ReactNode }) {
  return (
    <div className="card flex flex-col items-center gap-3 px-6 py-14 text-center">
      <div className="grid h-12 w-12 place-items-center rounded-full border border-white/10 bg-white/5 text-slate-300">
        <TicketIcon className="h-6 w-6" />
      </div>
      <p className="font-display text-lg text-slate-100">{title}</p>
      {hint ? <p className="max-w-sm text-sm text-slate-400">{hint}</p> : null}
      {action}
    </div>
  );
}

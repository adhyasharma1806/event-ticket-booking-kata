import type { ReactNode } from 'react';

export function Spinner({ label = 'Loading' }: { label?: string }) {
  return (
    <div className="flex items-center gap-3 py-20" role="status">
      <span className="h-2 w-16 animate-pulse bg-flame" />
      <span className="font-display text-[11px] uppercase tracking-micro text-ink/60">{label}</span>
    </div>
  );
}

export function EmptyState({ title, hint, action }: { title: string; hint?: string; action?: ReactNode }) {
  return (
    <div className="flex flex-col items-start gap-4 border border-ink/25 bg-cream px-8 py-16">
      <p className="font-display text-3xl uppercase leading-[0.9] tracking-tightest text-ink">{title}</p>
      {hint ? <p className="max-w-md font-serif text-base italic text-ink/65">{hint}</p> : null}
      {action}
    </div>
  );
}

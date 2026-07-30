import type { LucideIcon } from 'lucide-react';
import { TrendingUp, TrendingDown } from 'lucide-react';
import clsx from 'clsx';

type Accent = 'green' | 'gold' | 'blue' | 'rose';

const accents: Record<Accent, { ring: string; icon: string }> = {
  green: { ring: 'bg-primary-50 dark:bg-primary-500/10', icon: 'text-primary-600 dark:text-primary-300' },
  gold: { ring: 'bg-gold-100 dark:bg-gold-500/10', icon: 'text-gold-600 dark:text-gold-300' },
  blue: { ring: 'bg-sky-50 dark:bg-sky-500/10', icon: 'text-sky-600 dark:text-sky-300' },
  rose: { ring: 'bg-rose-50 dark:bg-rose-500/10', icon: 'text-rose-600 dark:text-rose-300' },
};

interface StatCardProps {
  label: string;
  value: string;
  icon: LucideIcon;
  accent?: Accent;
  hint?: string;
  trend?: { value: string; positive?: boolean };
}

export function StatCard({ label, value, icon: Icon, accent = 'green', hint, trend }: StatCardProps) {
  return (
    <div className="card p-5 animate-fade-in">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-sm font-medium text-slate-500 dark:text-slate-400">{label}</p>
          <p className="mt-1.5 truncate font-display text-2xl font-bold text-slate-900 dark:text-white">{value}</p>
        </div>
        <div className={clsx('flex h-11 w-11 shrink-0 items-center justify-center rounded-xl', accents[accent].ring)}>
          <Icon className={clsx('h-5 w-5', accents[accent].icon)} />
        </div>
      </div>
      {(hint || trend) && (
        <div className="mt-3 flex items-center gap-2 text-xs">
          {trend && (
            <span
              className={clsx(
                'inline-flex items-center gap-0.5 font-semibold',
                trend.positive === false ? 'text-red-500' : 'text-primary-600 dark:text-primary-400'
              )}
            >
              {trend.positive === false ? <TrendingDown className="h-3.5 w-3.5" /> : <TrendingUp className="h-3.5 w-3.5" />}
              {trend.value}
            </span>
          )}
          {hint && <span className="text-slate-400">{hint}</span>}
        </div>
      )}
    </div>
  );
}

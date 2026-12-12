import React from 'react'

export function PageHeader({ title, subtitle, actions }: { title: string; subtitle?: string; actions?: React.ReactNode }) {
  return (
    <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
      <div>
        <h1 className="text-2xl font-extrabold tracking-tight text-navy-900 dark:text-white sm:text-[28px]">{title}</h1>
        {subtitle && <p className="mt-1 text-sm text-navy-500 dark:text-navy-400">{subtitle}</p>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </div>
  )
}

export function StatCard({ label, value, sub, icon, tone = 'navy' }: { label: string; value: React.ReactNode; sub?: string; icon?: React.ReactNode; tone?: 'navy' | 'med' | 'ok' | 'bad' | 'amber' }) {
  const tones: Record<string, string> = {
    navy: 'bg-navy-50 text-navy-700 dark:bg-navy-800 dark:text-navy-200',
    med: 'bg-med-50 text-med-700 dark:bg-med-900/30 dark:text-med-300',
    ok: 'bg-ok-50 text-ok-700 dark:bg-ok-700/20 dark:text-ok-300',
    bad: 'bg-bad-50 text-bad-700 dark:bg-bad-700/20 dark:text-bad-300',
    amber: 'bg-amber-50 text-amber-700 dark:bg-amber-900/20 dark:text-amber-300',
  }
  return (
    <div className="card p-4">
      <div className="flex items-start justify-between gap-2">
        <span className="text-[12px] font-semibold uppercase tracking-wide text-navy-500 dark:text-navy-400">{label}</span>
        {icon && <span className={`rounded-lg p-1.5 ${tones[tone]}`}>{icon}</span>}
      </div>
      <div className="mt-2 text-[26px] font-extrabold leading-none tracking-tight text-navy-900 dark:text-white">{value}</div>
      {sub && <div className="mt-1.5 text-xs text-navy-500 dark:text-navy-400">{sub}</div>}
    </div>
  )
}

export function EmptyState({ title, body, action }: { title: string; body?: string; action?: React.ReactNode }) {
  return (
    <div className="card flex flex-col items-center justify-center gap-2 px-6 py-14 text-center">
      <div className="mb-1 flex h-12 w-12 items-center justify-center rounded-2xl bg-navy-50 text-navy-300 dark:bg-navy-800 dark:text-navy-600">
        <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="12" cy="12" r="9" /><path d="M12 8v5M12 16h.01" /></svg>
      </div>
      <h3 className="text-base font-bold text-navy-900 dark:text-white">{title}</h3>
      {body && <p className="max-w-sm text-sm text-navy-500 dark:text-navy-400">{body}</p>}
      {action && <div className="mt-2">{action}</div>}
    </div>
  )
}

export function Skeleton({ className = '' }: { className?: string }) {
  return <div className={`skeleton ${className}`} />
}

export function Segmented<T extends string>({ value, onChange, options }: { value: T; onChange: (v: T) => void; options: { value: T; label: string }[] }) {
  return (
    <div className="inline-flex rounded-xl border border-navy-200 bg-white p-1 dark:border-navy-700 dark:bg-navy-900">
      {options.map(o => (
        <button
          key={o.value}
          onClick={() => onChange(o.value)}
          className={`rounded-lg px-3 py-1.5 text-xs font-bold transition-colors ${value === o.value ? 'bg-navy-900 text-white dark:bg-white dark:text-navy-900' : 'text-navy-500 hover:text-navy-800 dark:text-navy-400 dark:hover:text-white'}`}
        >
          {o.label}
        </button>
      ))}
    </div>
  )
}

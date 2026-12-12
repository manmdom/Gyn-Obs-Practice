import React from 'react'
import { Flame, Zap, Target, Trophy } from 'lucide-react'
import type { Badge } from '../lib/gamify'
import { levelOf, levelProgress } from '../lib/gamify'

export function XpBar({ xp }: { xp: number }) {
  const l = levelOf(xp)
  const p = levelProgress(xp)
  return (
    <div className="card p-4">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-amber-50 text-amber-600 dark:bg-amber-900/30 dark:text-amber-300"><Zap size={17} /></span>
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-wide text-navy-500 dark:text-navy-400">Level {l.n}</p>
            <p className="text-sm font-extrabold text-navy-900 dark:text-white">{l.name}</p>
          </div>
        </div>
        <div className="text-right">
          <p className="text-lg font-extrabold leading-none text-navy-900 dark:text-white">{xp}</p>
          <p className="text-[11px] text-navy-400">XP</p>
        </div>
      </div>
      <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-navy-100 dark:bg-navy-800">
        <div className="h-full rounded-full bg-gradient-to-r from-amber-400 to-amber-500 transition-[width] duration-700" style={{ width: `${p * 100}%` }} />
      </div>
      <p className="mt-1.5 text-[11px] text-navy-400">{l.next > l.min ? `${l.next - xp} XP to the next level` : 'Top level reached'}</p>
    </div>
  )
}

export function DailyGoal({ done, goal, onSet }: { done: number; goal: number; onSet: (n: number) => void }) {
  const p = Math.min(1, goal ? done / goal : 0)
  const size = 92, stroke = 9, r = (size - stroke) / 2, c = 2 * Math.PI * r
  return (
    <div className="card flex items-center gap-4 p-4">
      <div className="relative" style={{ width: size, height: size }}>
        <svg width={size} height={size} className="-rotate-90">
          <circle cx={size / 2} cy={size / 2} r={r} fill="none" strokeWidth={stroke} className="stroke-navy-100 dark:stroke-navy-800" />
          <circle cx={size / 2} cy={size / 2} r={r} fill="none" strokeWidth={stroke} strokeLinecap="round" className="stroke-ok-500 transition-[stroke-dashoffset] duration-700" strokeDasharray={c} strokeDashoffset={c * (1 - p)} />
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <span className="text-base font-extrabold text-navy-900 dark:text-white">{done}</span>
          <span className="text-[10px] text-navy-400">of {goal}</span>
        </div>
      </div>
      <div className="min-w-0 flex-1">
        <p className="flex items-center gap-1.5 text-sm font-extrabold text-navy-900 dark:text-white"><Target size={15} className="text-ok-600" /> Daily goal</p>
        <p className="mt-0.5 text-xs text-navy-500 dark:text-navy-400">{p >= 1 ? 'Done for today. Nice work.' : `${Math.max(0, goal - done)} more question${goal - done === 1 ? '' : 's'} to hit today's goal.`}</p>
        <select className="input mt-2 py-1 text-xs" value={goal} onChange={e => onSet(parseInt(e.target.value, 10))}>
          {[10, 20, 30, 50, 80].map(n => <option key={n} value={n}>{n} questions a day</option>)}
        </select>
      </div>
    </div>
  )
}

export function StreakCard({ streak }: { streak: number }) {
  return (
    <div className="card flex items-center gap-3 p-4">
      <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-orange-50 text-orange-500 dark:bg-orange-900/25"><Flame size={19} /></span>
      <div>
        <p className="text-xl font-extrabold leading-none text-navy-900 dark:text-white">{streak}</p>
        <p className="text-[11px] font-semibold text-navy-500 dark:text-navy-400">day streak</p>
      </div>
    </div>
  )
}

export function BadgeGrid({ badges }: { badges: Badge[] }) {
  const earned = badges.filter(b => b.earned).length
  return (
    <div className="card p-5">
      <div className="mb-3 flex items-center justify-between">
        <h2 className="flex items-center gap-2 text-sm font-extrabold text-navy-900 dark:text-white"><Trophy size={15} className="text-amber-500" /> Achievements</h2>
        <span className="text-xs font-semibold text-navy-400">{earned} / {badges.length}</span>
      </div>
      <div className="grid grid-cols-3 gap-2 sm:grid-cols-4">
        {badges.map(b => (
          <div key={b.id} title={`${b.name} — ${b.desc}`} className={`rounded-xl border p-2.5 text-center transition-colors ${b.earned ? 'border-amber-200 bg-amber-50/70 dark:border-amber-700/40 dark:bg-amber-900/20' : 'border-navy-100 bg-navy-50/40 dark:border-navy-800 dark:bg-navy-800/40'}`}>
            <div className={`text-xl ${b.earned ? '' : 'opacity-30 grayscale'}`}>{b.icon}</div>
            <p className={`mt-1 text-[10.5px] font-bold leading-tight ${b.earned ? 'text-navy-800 dark:text-navy-100' : 'text-navy-400'}`}>{b.name}</p>
            {!b.earned && b.target > 1 && (
              <div className="mt-1 h-1 w-full overflow-hidden rounded-full bg-navy-200 dark:bg-navy-700">
                <div className="h-full rounded-full bg-med-400" style={{ width: `${b.progress * 100}%` }} />
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  )
}

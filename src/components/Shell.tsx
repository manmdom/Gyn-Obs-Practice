import React from 'react'
import { LayoutDashboard, Library, GraduationCap, Timer, RotateCcw, Bookmark, Moon, Sun, Menu, X, Settings2, Flame, Layers, Zap, Sparkles } from 'lucide-react'
import { useStore } from '../lib/store'

export type RouteName = 'dashboard' | 'bank' | 'practice' | 'exam' | 'review' | 'bookmarks' | 'admin' | 'import' | 'flashcards' | 'challenge' | 'tutor'

const NAV: { name: RouteName; label: string; short?: string; icon: React.ReactNode }[] = [
  { name: 'dashboard', label: 'Dashboard', icon: <LayoutDashboard size={18} /> },
  { name: 'bank', label: 'Question bank', short: 'Bank', icon: <Library size={18} /> },
  { name: 'practice', label: 'Practice', icon: <GraduationCap size={18} /> },
  { name: 'exam', label: 'Exam mode', icon: <Timer size={18} /> },
  { name: 'review', label: 'Review', icon: <RotateCcw size={18} /> },
  { name: 'flashcards', label: 'Flashcards', icon: <Layers size={18} /> },
  { name: 'challenge', label: 'Timed challenge', icon: <Zap size={18} /> },
  { name: 'tutor', label: 'AI Tutor', icon: <Sparkles size={18} /> },
  { name: 'bookmarks', label: 'Bookmarks', icon: <Bookmark size={18} /> },
]

export function Shell({ route, go, children }: { route: RouteName; go: (r: RouteName, params?: Record<string, string>) => void; children: React.ReactNode }) {
  const { theme, setTheme, stats } = useStore()
  const [open, setOpen] = React.useState(false)

  const NavList = ({ onPick }: { onPick?: () => void }) => (
    <nav className="flex flex-col gap-1">
      {NAV.map(item => {
        const active = route === item.name
        return (
          <button
            key={item.name}
            onClick={() => { go(item.name); onPick?.() }}
            className={`flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold transition-colors ${active ? 'bg-navy-900 text-white shadow-sm dark:bg-white dark:text-navy-900' : 'text-navy-600 hover:bg-navy-50 dark:text-navy-300 dark:hover:bg-navy-800'}`}
          >
            <span className={active ? 'opacity-100' : 'opacity-70'}>{item.icon}</span>
            {item.label}
          </button>
        )
      })}
    </nav>
  )

  return (
    <div className="min-h-screen">
      {/* Desktop sidebar */}
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-[264px] flex-col border-r border-navy-100 bg-white px-4 py-5 dark:border-navy-800 dark:bg-navy-900 lg:flex">
        <button onClick={() => go('dashboard')} className="mb-6 flex items-center gap-2.5 px-2 text-left">
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-navy-900 text-sm font-black text-white dark:bg-med-500">GO</span>
          <span>
            <span className="block text-[15px] font-extrabold leading-tight text-navy-900 dark:text-white">Gyn-Obs</span>
            <span className="block text-[11px] font-semibold uppercase tracking-widest text-navy-400">Practice</span>
          </span>
        </button>
        <NavList />
        <div className="mt-auto space-y-3">
          <div className="rounded-xl border border-navy-100 bg-navy-50/60 p-3 dark:border-navy-800 dark:bg-navy-800/40">
            <div className="flex items-center gap-2 text-xs font-bold text-navy-700 dark:text-navy-200"><Flame size={14} className="text-orange-500" /> {stats.streak} day streak</div>
            <p className="mt-1 text-[11px] leading-4 text-navy-500 dark:text-navy-400">{stats.attempted} of {stats.total} questions answered</p>
          </div>
          <div className="flex items-center gap-2">
            <button onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')} className="btn-ghost flex-1 py-2 text-xs">
              {theme === 'dark' ? <><Sun size={15} /> Light</> : <><Moon size={15} /> Dark</>}
            </button>
            <button onClick={() => go('admin')} className="btn-ghost p-2" aria-label="Admin"><Settings2 size={16} /></button>
          </div>
        </div>
      </aside>

      {/* Mobile top bar */}
      <header className="sticky top-0 z-30 flex items-center gap-3 border-b border-navy-100 bg-white/90 px-4 py-3 backdrop-blur dark:border-navy-800 dark:bg-navy-900/90 lg:hidden">
        <button onClick={() => setOpen(true)} className="rounded-lg p-1.5 text-navy-600 hover:bg-navy-50 dark:text-navy-300 dark:hover:bg-navy-800" aria-label="Menu"><Menu size={20} /></button>
        <span className="text-sm font-extrabold text-navy-900 dark:text-white">Gyn-Obs Practice</span>
        <button onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')} className="ml-auto rounded-lg p-1.5 text-navy-600 dark:text-navy-300" aria-label="Theme">
          {theme === 'dark' ? <Sun size={18} /> : <Moon size={18} />}
        </button>
      </header>

      {open && (
        <div className="fixed inset-0 z-40 lg:hidden">
          <div className="absolute inset-0 bg-navy-950/40" onClick={() => setOpen(false)} />
          <div className="absolute inset-y-0 left-0 w-[280px] bg-white p-4 dark:bg-navy-900">
            <div className="mb-4 flex items-center justify-between">
              <span className="text-sm font-extrabold text-navy-900 dark:text-white">Menu</span>
              <button onClick={() => setOpen(false)} className="rounded-lg p-1.5 text-navy-500"><X size={18} /></button>
            </div>
            <NavList onPick={() => setOpen(false)} />
            <button onClick={() => { go('admin'); setOpen(false) }} className="mt-3 flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold text-navy-600 dark:text-navy-300">
              <Settings2 size={18} className="opacity-70" /> Admin
            </button>
          </div>
        </div>
      )}

      <main className="mx-auto w-full max-w-[1100px] px-4 pb-24 pt-5 sm:px-6 lg:pl-[288px] lg:pr-6 lg:pb-10">{children}</main>

      {/* Mobile bottom nav */}
      <nav className="fixed inset-x-0 bottom-0 z-30 grid grid-cols-5 border-t border-navy-100 bg-white/95 pb-[env(safe-area-inset-bottom)] backdrop-blur dark:border-navy-800 dark:bg-navy-900/95 lg:hidden">
        {NAV.slice(0, 5).map(item => {
          const active = route === item.name
          return (
            <button key={item.name} onClick={() => go(item.name)} className={`flex flex-col items-center gap-1 py-2.5 text-[10px] font-bold ${active ? 'text-med-600 dark:text-med-400' : 'text-navy-400'}`}>
              {item.icon}{item.short || item.label.split(' ')[0]}
            </button>
          )
        })}
      </nav>
    </div>
  )
}

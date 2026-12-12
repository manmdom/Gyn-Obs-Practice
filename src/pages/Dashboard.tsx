import React from 'react'
import { Layers, CheckCircle2, Target, Bookmark, ArrowRight, Timer, RotateCcw, Library, Shuffle, TrendingUp, Flame, Brain, Layers3 } from 'lucide-react'
import { useStore } from '../lib/store'
import { XpBar, DailyGoal, BadgeGrid, StreakCard } from '../components/Gamify'
import { xpOf, todayCount, badges as makeBadges } from '../lib/gamify'
import { allExams } from '../lib/db'
import { getMeta, setMeta } from '../lib/db'
import { PageHeader, StatCard, EmptyState } from '../components/ui'
import { Ring, AreaChart, Bar } from '../components/Charts'
import type { RouteName } from '../components/Shell'
import { getQuestion } from '../lib/bank'

export function Dashboard({ go }: { go: (r: RouteName, p?: Record<string, string>) => void }) {
  const { stats, bookmarks, attempts, ready, due } = useStore()
  const recent = attempts.slice(-6).reverse()
  const [examCount, setExamCount] = React.useState(0)
  const [goal, setGoal] = React.useState(20)

  React.useEffect(() => {
    allExams().then(l => setExamCount(l.filter(e => e.finished).length))
    getMeta<number>('daily-goal').then(g => { if (g) setGoal(g) })
  }, [])

  const xp = xpOf(attempts)
  const today = todayCount(attempts)
  const perfectChapters = stats.perChapter.filter(c => c.attempted >= 5 && c.accuracy === 1).length
  const badgeList = makeBadges(attempts, stats, { exams: examCount, perfectChapters })
  const setDailyGoal = (n: number) => { setGoal(n); setMeta('daily-goal', n) }

  const quick = [
    { label: "Today's review", desc: due > 0 ? `${due} card${due === 1 ? '' : 's'} due now` : 'Nothing due — come back later', icon: <Brain size={18} />, onClick: () => go('review', { bucket: 'due' }), primary: true },
    { label: 'Flashcards', desc: 'Flip, recall, repeat', icon: <Layers3 size={18} />, onClick: () => go('flashcards') },
    { label: 'Continue practising', desc: 'Pick up where you left off', icon: <ArrowRight size={18} />, onClick: () => go('practice') },
    { label: 'Random quiz', desc: '10 mixed questions', icon: <Shuffle size={18} />, onClick: () => go('practice', { random: '10' }) },
    { label: 'Exam mode', desc: 'Timed, no feedback', icon: <Timer size={18} />, onClick: () => go('exam') },
    { label: 'Review wrong answers', desc: `${stats.incorrect} to review`, icon: <RotateCcw size={18} />, onClick: () => go('review', { bucket: 'wrong' }) },
    { label: 'Browse question bank', desc: `${stats.total} questions`, icon: <Library size={18} />, onClick: () => go('bank') },
  ]

  return (
    <div>
      <PageHeader
        title="Dashboard"
        subtitle="Your OB/GYN practice at a glance"
        actions={<span className="chip"><Flame size={13} className="text-orange-500" /> {stats.streak} day streak</span>}
      />

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <StatCard label="Total questions" value={stats.total} sub="MCQ + EMQ" icon={<Layers size={15} />} />
        <StatCard label="Solved" value={stats.attempted} sub={`${Math.round(stats.progressPct * 100)}% of the bank`} icon={<CheckCircle2 size={15} />} tone="med" />
        <StatCard label="Accuracy" value={stats.attempted ? `${Math.round(stats.accuracy * 100)}%` : '—'} sub={`${stats.correct} correct`} icon={<Target size={15} />} tone="ok" />
        <StatCard label="Bookmarked" value={bookmarks.size} sub="Saved for revision" icon={<Bookmark size={15} />} tone="amber" />
      </div>

      <div className="mt-3 grid items-stretch gap-3 lg:grid-cols-3">
        <XpBar xp={xp} />
        <DailyGoal done={today} goal={goal} onSet={setDailyGoal} />
        <StreakCard streak={stats.streak} />
      </div>

      <div className="mt-3 grid items-start gap-3 lg:grid-cols-3">
        <div className="card p-5 lg:col-span-2">
          <div className="mb-3 flex items-center justify-between">
            <div>
              <h2 className="text-sm font-extrabold text-navy-900 dark:text-white">Questions answered</h2>
              <p className="text-xs text-navy-500 dark:text-navy-400">Last 14 days</p>
            </div>
            <span className="chip"><TrendingUp size={13} /> {stats.last7.count} this week</span>
          </div>
          <AreaChart data={stats.daily} />
          <div className="mt-2 flex justify-between text-[10px] font-semibold text-navy-400">
            <span>{stats.daily[0]?.day.slice(5)}</span>
            <span>Today</span>
          </div>
        </div>

        <div className="card flex flex-col items-center justify-center gap-3 p-5">
          <Ring value={stats.progressPct} label={`${Math.round(stats.progressPct * 100)}%`} sub="bank covered" />
          <div className="w-full space-y-2">
            <div className="flex items-center justify-between text-xs font-semibold text-navy-600 dark:text-navy-300">
              <span>{stats.correct} correct</span><span>{stats.incorrect} wrong</span>
            </div>
            <Bar value={stats.accuracy} tone="ok" />
            <p className="text-center text-[11px] text-navy-400">{stats.unanswered} questions still unanswered</p>
          </div>
        </div>
      </div>

      <div className="mt-3 grid items-start gap-3 lg:grid-cols-3">
        <div className="card p-5 lg:col-span-2">
          <h2 className="mb-3 text-sm font-extrabold text-navy-900 dark:text-white">Weakest topics</h2>
          {stats.weakest.length === 0 ? (
            <p className="py-6 text-center text-sm text-navy-400">Answer at least 3 questions in a topic to see it here.</p>
          ) : (
            <div className="space-y-3">
              {stats.weakest.map(c => (
                <button
                  key={`${c.area}-${c.chapter}`}
                  onClick={() => go('practice', { area: c.area, chapter: c.chapter })}
                  className="w-full text-left"
                >
                  <div className="mb-1 flex items-baseline justify-between gap-2">
                    <span className="truncate text-sm font-semibold text-navy-800 dark:text-navy-100">{c.chapter}</span>
                    <span className={`text-xs font-bold ${c.accuracy < 0.5 ? 'text-bad-600' : c.accuracy < 0.75 ? 'text-amber-600' : 'text-ok-600'}`}>{Math.round(c.accuracy * 100)}%</span>
                  </div>
                  <Bar value={c.accuracy} tone={c.accuracy < 0.5 ? 'bad' : c.accuracy < 0.75 ? 'med' : 'ok'} />
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="card p-5">
          <h2 className="mb-3 text-sm font-extrabold text-navy-900 dark:text-white">Quick actions</h2>
          <div className="space-y-2">
            {quick.map(a => (
              <button
                key={a.label}
                onClick={a.onClick}
                className={`flex w-full items-center gap-3 rounded-xl border px-3 py-2.5 text-left transition-colors ${a.primary ? 'border-navy-900 bg-navy-900 text-white hover:bg-navy-800 dark:border-white dark:bg-white dark:text-navy-900' : 'border-navy-100 hover:bg-navy-50 dark:border-navy-800 dark:hover:bg-navy-800'}`}
              >
                <span className={a.primary ? '' : 'text-navy-400'}>{a.icon}</span>
                <span className="flex-1">
                  <span className="block text-[13px] font-bold">{a.label}</span>
                  <span className={`block text-[11px] ${a.primary ? 'text-white/70 dark:text-navy-700' : 'text-navy-400'}`}>{a.desc}</span>
                </span>
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="mt-3">
        <BadgeGrid badges={badgeList} />
      </div>

      <div className="mt-3 card p-5">
        <h2 className="mb-3 text-sm font-extrabold text-navy-900 dark:text-white">Recent activity</h2>
        {recent.length === 0 ? (
          <p className="py-4 text-center text-sm text-navy-400">No attempts yet. Start with a practice session.</p>
        ) : (
          <ul className="divide-y divide-navy-100 dark:divide-navy-800">
            {recent.map(a => {
              const q = getQuestion(a.qid)
              return (
                <li key={a.id} className="flex items-center gap-3 py-2.5">
                  <span className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg ${a.correct ? 'bg-ok-50 text-ok-600 dark:bg-ok-700/20' : 'bg-bad-50 text-bad-600 dark:bg-bad-700/20'}`}>
                    {a.correct ? <CheckCircle2 size={15} /> : <RotateCcw size={15} />}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-[13px] font-semibold text-navy-800 dark:text-navy-100">{q ? q.chapter : `Question ${a.qid}`}</span>
                    <span className="block truncate text-[11px] text-navy-400">{q ? q.stem.slice(0, 70) : ''}…</span>
                  </span>
                  <span className="shrink-0 text-[11px] font-medium text-navy-400">{new Date(a.ts).toLocaleDateString()}</span>
                </li>
              )
            })}
          </ul>
        )}
      </div>
    </div>
  )
}

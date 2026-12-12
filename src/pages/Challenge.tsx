import React, { useEffect, useMemo, useRef, useState } from 'react'
import { Timer, Zap, Trophy, RotateCcw, Flame } from 'lucide-react'
import { PageHeader, EmptyState } from '../components/ui'
import { allQuestions, getQuestion, LETTERS, shuffle } from '../lib/bank'
import { useStore } from '../lib/store'
import type { Question } from '../lib/types'

const DURATIONS = [60, 120, 180]

export function Challenge({ go }: { go: (r: any) => void }) {
  const { addAttempt } = useStore()
  const [phase, setPhase] = useState<'setup' | 'run' | 'done'>('setup')
  const [duration, setDuration] = useState(60)
  const [left, setLeft] = useState(60)
  const [deck, setDeck] = useState<number[]>([])
  const [i, setI] = useState(0)
  const [picked, setPicked] = useState<number | null>(null)
  const [score, setScore] = useState(0)
  const [streak, setStreak] = useState(0)
  const [best, setBest] = useState(0)
  const [answered, setAnswered] = useState(0)
  const shownAt = useRef(Date.now())

  useEffect(() => {
    const saved = localStorage.getItem('gynobs-challenge-best')
    if (saved) setBest(parseInt(saved, 10))
  }, [])

  useEffect(() => {
    if (phase !== 'run') return
    const t = window.setInterval(() => {
      setLeft(l => {
        if (l <= 1) { window.clearInterval(t); setPhase('done'); return 0 }
        return l - 1
      })
    }, 1000)
    return () => window.clearInterval(t)
  }, [phase])

  const q: Question | undefined = deck.length ? getQuestion(deck[i]) : undefined

  const start = () => {
    const ids = shuffle(allQuestions().map(q => q.id)).slice(0, 120)
    setDeck(ids); setI(0); setPicked(null); setScore(0); setStreak(0); setAnswered(0)
    setLeft(duration); setPhase('run'); shownAt.current = Date.now()
  }

  const answer = (idx: number) => {
    if (!q || picked !== null) return
    setPicked(idx)
    const ok = idx === q.answer
    const bonus = ok ? 10 + Math.min(10, streak * 2) : 0
    setScore(s => s + bonus)
    setStreak(s => (ok ? s + 1 : 0))
    setAnswered(a => a + 1)
    addAttempt({ qid: q.id, ts: Date.now(), choice: idx, correct: ok, ms: Date.now() - shownAt.current, mode: 'practice' })
    window.setTimeout(() => {
      setPicked(null)
      setI(v => (v + 1 < deck.length ? v + 1 : 0))
      shownAt.current = Date.now()
    }, ok ? 420 : 900)
  }

  useEffect(() => {
    if (phase === 'done') {
      if (score > best) { setBest(score); localStorage.setItem('gynobs-challenge-best', String(score)) }
    }
  }, [phase])

  if (phase === 'setup') {
    return (
      <div>
        <PageHeader title="Timed challenge" subtitle="Answer as many as you can before the clock runs out" />
        <div className="card mx-auto max-w-lg p-6 text-center">
          <div className="mx-auto mb-3 flex h-14 w-14 items-center justify-center rounded-2xl bg-orange-50 text-orange-500 dark:bg-orange-900/25"><Timer size={26} /></div>
          <p className="text-sm text-navy-600 dark:text-navy-300">Correct answers earn XP, and consecutive correct answers add a bonus. Wrong answers reset the streak.</p>
          <div className="mt-5 flex justify-center gap-2">
            {DURATIONS.map(d => (
              <button key={d} onClick={() => setDuration(d)} className={`rounded-xl border px-4 py-2 text-sm font-bold ${duration === d ? 'border-navy-900 bg-navy-900 text-white dark:border-white dark:bg-white dark:text-navy-900' : 'border-navy-200 text-navy-600 dark:border-navy-700 dark:text-navy-300'}`}>
                {d}s
              </button>
            ))}
          </div>
          <button className="btn-primary mt-5 w-full py-3" onClick={start}><Zap size={16} /> Start challenge</button>
          {best > 0 && <p className="mt-3 text-xs font-semibold text-navy-400">Your best: {best} XP</p>}
        </div>
      </div>
    )
  }

  if (phase === 'done') {
    return (
      <div>
        <PageHeader title="Challenge over" subtitle={`${answered} questions answered`} />
        <div className="card mx-auto max-w-lg p-8 text-center">
          <div className="mx-auto mb-3 flex h-14 w-14 items-center justify-center rounded-2xl bg-amber-50 text-amber-500 dark:bg-amber-900/25"><Trophy size={26} /></div>
          <p className="text-4xl font-black tracking-tight text-navy-900 dark:text-white">{score} XP</p>
          <p className="mt-1 text-sm text-navy-500 dark:text-navy-400">{answered} answered · {score > best ? 'new personal best' : `best ${best} XP`}</p>
          <div className="mt-6 flex justify-center gap-2">
            <button className="btn-ghost" onClick={() => setPhase('setup')}><RotateCcw size={15} /> Change</button>
            <button className="btn-primary" onClick={start}>Play again</button>
          </div>
        </div>
      </div>
    )
  }

  if (!q) return null

  return (
    <div>
      <div className="mb-3 flex items-center gap-3">
        <span className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-sm font-extrabold tabular-nums ${left <= 10 ? 'bg-bad-100 text-bad-700 dark:bg-bad-700/30 dark:text-bad-300' : 'bg-navy-900 text-white dark:bg-white dark:text-navy-900'}`}>
          <Timer size={15} /> {left}s
        </span>
        <span className="text-sm font-bold text-navy-700 dark:text-navy-200">{score} XP</span>
        {streak > 1 && <span className="inline-flex items-center gap-1 rounded-full bg-orange-100 px-2.5 py-1 text-[11px] font-bold text-orange-700 dark:bg-orange-900/30 dark:text-orange-300"><Flame size={12} /> {streak} in a row</span>}
        <button className="ml-auto btn-ghost py-1.5 text-xs" onClick={() => setPhase('done')}>Stop</button>
      </div>

      <div className="card q-enter p-5" key={q.id}>
        <p className="mb-1 text-[11px] font-bold uppercase tracking-wide text-navy-400">{q.chapter}</p>
        <p className="text-[15.5px] font-semibold leading-7 text-navy-900 dark:text-navy-100">{q.stem}</p>
        <div className="mt-4 space-y-2">
          {q.options.map((o, idx) => {
            const state = picked === null ? 'idle' : idx === q.answer ? 'correct' : idx === picked ? 'wrong' : 'idle'
            const cls = state === 'correct' ? 'border-ok-500 bg-ok-50 dark:bg-ok-700/15' : state === 'wrong' ? 'border-bad-500 bg-bad-50 dark:bg-bad-700/15' : 'border-navy-200 hover:border-med-300 dark:border-navy-700'
            return (
              <button key={idx} disabled={picked !== null} onClick={() => answer(idx)} className={`flex w-full items-center gap-3 rounded-xl border px-3.5 py-2.5 text-left transition-colors ${cls}`}>
                <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-navy-100 text-[11px] font-bold text-navy-600 dark:bg-navy-800 dark:text-navy-300">{LETTERS[idx]}</span>
                <span className="text-sm text-navy-800 dark:text-navy-200">{o}</span>
              </button>
            )
          })}
        </div>
      </div>
    </div>
  )
}

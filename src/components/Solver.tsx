import React, { useEffect, useMemo, useRef, useState } from 'react'
import { CheckCircle2, XCircle, Trophy, ArrowRight, RotateCcw } from 'lucide-react'
import { getQuestion } from '../lib/bank'
import { useStore } from '../lib/store'
import type { Mode } from '../lib/types'
import { QuestionView } from './QuestionView'
import { setMeta } from '../lib/db'

interface Props {
  qids: number[]
  mode: Mode
  title: string
  onExit: () => void
  onRestart?: () => void
  persistKey?: string
}

export function Solver({ qids, mode, title, onExit, onRestart, persistKey }: Props) {
  const { addAttempt } = useStore()
  const [idx, setIdx] = useState(0)
  const [answers, setAnswers] = useState<Record<number, number | null>>({})
  const [submitted, setSubmitted] = useState<Set<number>>(new Set())
  const [done, setDone] = useState(false)
  const shownAt = useRef(Date.now())

  const q = getQuestion(qids[idx])
  const selected = q ? (answers[q.id] ?? null) : null
  const isSubmitted = q ? submitted.has(q.id) : false

  useEffect(() => { shownAt.current = Date.now() }, [idx])

  // autosave position for practice sessions
  useEffect(() => {
    if (!persistKey) return
    setMeta(persistKey, { idx, answers, submitted: [...submitted], qids, title, at: Date.now() })
  }, [persistKey, idx, answers, submitted, qids, title])

  const answeredCount = useMemo(() => qids.filter(id => submitted.has(id)).length, [qids, submitted])
  const correctCount = useMemo(
    () => qids.filter(id => {
      const qq = getQuestion(id)
      return qq && submitted.has(id) && answers[id] === qq.answer
    }).length,
    [qids, submitted, answers],
  )

  if (!q) {
    return (
      <div className="card p-8 text-center">
        <p className="text-sm text-navy-500">No questions in this session.</p>
        <button className="btn-primary mt-4" onClick={onExit}>Back</button>
      </div>
    )
  }

  if (done) {
    const pct = qids.length ? Math.round((correctCount / qids.length) * 100) : 0
    return (
      <div className="card mx-auto max-w-lg p-8 text-center">
        <div className="mx-auto mb-3 flex h-14 w-14 items-center justify-center rounded-2xl bg-med-50 text-med-600 dark:bg-med-900/30"><Trophy size={26} /></div>
        <h2 className="text-xl font-extrabold text-navy-900 dark:text-white">Session complete</h2>
        <p className="mt-1 text-sm text-navy-500 dark:text-navy-400">{title}</p>
        <div className="mt-5 grid grid-cols-3 gap-2">
          <div className="rounded-xl bg-navy-50 p-3 dark:bg-navy-800"><div className="text-lg font-extrabold text-navy-900 dark:text-white">{qids.length}</div><div className="text-[11px] text-navy-500">questions</div></div>
          <div className="rounded-xl bg-ok-50 p-3 dark:bg-ok-700/20"><div className="text-lg font-extrabold text-ok-700 dark:text-ok-300">{correctCount}</div><div className="text-[11px] text-ok-600">correct</div></div>
          <div className="rounded-xl bg-med-50 p-3 dark:bg-med-900/30"><div className="text-lg font-extrabold text-med-700 dark:text-med-300">{pct}%</div><div className="text-[11px] text-med-600">score</div></div>
        </div>
        <div className="mt-6 flex justify-center gap-2">
          {onRestart && <button className="btn-ghost" onClick={onRestart}><RotateCcw size={16} /> Again</button>}
          <button className="btn-primary" onClick={onExit}>Done <ArrowRight size={16} /></button>
        </div>
      </div>
    )
  }

  const submit = () => {
    if (selected === null || isSubmitted) return
    setSubmitted(prev => new Set(prev).add(q.id))
    addAttempt({ qid: q.id, ts: Date.now(), choice: selected, correct: selected === q.answer, ms: Date.now() - shownAt.current, mode })
  }

  const next = () => {
    if (idx + 1 >= qids.length) { setDone(true); return }
    setIdx(i => i + 1)
  }

  return (
    <div>
      <div className="mb-3 flex items-center justify-between gap-3">
        <div className="min-w-0">
          <h1 className="truncate text-lg font-extrabold text-navy-900 dark:text-white">{title}</h1>
          <p className="text-xs text-navy-500 dark:text-navy-400">{answeredCount} answered · {correctCount} correct</p>
        </div>
        <button className="btn-ghost py-2 text-xs" onClick={() => setDone(true)}>Finish</button>
      </div>
      <div className="mb-4 h-1.5 w-full overflow-hidden rounded-full bg-navy-100 dark:bg-navy-800">
        <div className="h-full rounded-full bg-med-500 transition-[width] duration-500" style={{ width: `${((idx + (isSubmitted ? 1 : 0)) / qids.length) * 100}%` }} />
      </div>

      <QuestionView
        q={q}
        index={idx + 1}
        total={qids.length}
        selected={selected}
        submitted={isSubmitted}
        onSelect={i => setAnswers(a => ({ ...a, [q.id]: i }))}
        onSubmit={submit}
        onPrev={() => setIdx(i => Math.max(0, i - 1))}
        onNext={next}
        canPrev={idx > 0}
        canNext={isSubmitted || idx < qids.length - 1}
        showExplanation
        modeLabel={mode === 'review' ? 'Review mode' : 'Practice mode'}
      />
      <div className="mt-3 flex justify-center gap-2 text-[11px] text-navy-400">
        <span className="inline-flex items-center gap-1"><CheckCircle2 size={12} className="text-ok-500" /> {correctCount}</span>
        <span className="inline-flex items-center gap-1"><XCircle size={12} className="text-bad-500" /> {answeredCount - correctCount}</span>
      </div>
    </div>
  )
}

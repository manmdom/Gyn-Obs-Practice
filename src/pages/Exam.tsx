import React, { useEffect, useMemo, useRef, useState } from 'react'
import { Timer, Flag, ChevronLeft, ChevronRight, Check, X, AlertTriangle, Play, RotateCcw } from 'lucide-react'
import { allQuestions, AREAS, chaptersOf, getQuestion, LETTERS } from '../lib/bank'
import { useStore } from '../lib/store'
import { PageHeader } from '../components/ui'
import { QuestionView } from '../components/QuestionView'
import { saveExam, unfinishedExam, getExam } from '../lib/db'
import type { ExamSession } from '../lib/types'

const fmt = (s: number) => `${Math.floor(s / 60)}:${String(Math.max(0, s % 60)).padStart(2, '0')}`

export function Exam({ go }: { go: (r: any, p?: any) => void }) {
  const { addAttempt } = useStore()
  const [phase, setPhase] = useState<'setup' | 'running' | 'result'>('setup')
  const [count, setCount] = useState('30')
  const [minutes, setMinutes] = useState('30')
  const [area, setArea] = useState('all')
  const [chapter, setChapter] = useState('all')
  const [kind, setKind] = useState('all')
  const [session, setSession] = useState<ExamSession | null>(null)
  const [idx, setIdx] = useState(0)
  const [left, setLeft] = useState(0)
  const [showNav, setShowNav] = useState(false)
  const [confirming, setConfirming] = useState(false)
  const [resumable, setResumable] = useState<ExamSession | null>(null)
  const startedAt = useRef(Date.now())
  const tick = useRef<number | null>(null)

  useEffect(() => { unfinishedExam().then(s => setResumable(s || null)) }, [])

  useEffect(() => {
    if (phase !== 'running' || !session) return
    tick.current = window.setInterval(() => {
      setLeft(l => {
        if (l <= 1) { window.clearInterval(tick.current!); submitExam(true); return 0 }
        return l - 1
      })
    }, 1000)
    return () => { if (tick.current) window.clearInterval(tick.current) }
  }, [phase, session])

  const chapters = chaptersOf(area as any)

  const start = (resume?: ExamSession) => {
    if (resume) {
      setSession(resume); setIdx(0)
      const spent = Math.floor((Date.now() - resume.startedAt) / 1000)
      setLeft(Math.max(5, resume.limitSec - spent))
      setPhase('running'); startedAt.current = resume.startedAt
      return
    }
    let pool = allQuestions().filter(q => (area === 'all' || q.area === area) && (chapter === 'all' || q.chapter === chapter) && (kind === 'all' || q.kind === kind)).map(q => q.id)
    for (let i = pool.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1));[pool[i], pool[j]] = [pool[j], pool[i]] }
    const n = Math.min(parseInt(count, 10) || 30, pool.length)
    const s: ExamSession = {
      startedAt: Date.now(),
      limitSec: (parseInt(minutes, 10) || 30) * 60,
      qids: pool.slice(0, n),
      answers: {},
      flags: [],
      finished: false,
    }
    setSession(s); setIdx(0); setLeft(s.limitSec); setPhase('running'); startedAt.current = Date.now()
    saveExam(s)
  }

  const submitExam = async (auto = false) => {
    if (!session) return
    if (tick.current) window.clearInterval(tick.current)
    const elapsed = Math.floor((Date.now() - session.startedAt) / 1000)
    const finished: ExamSession = { ...session, finished: true, endedAt: Date.now(), elapsedMs: elapsed * 1000 }
    const id = await saveExam(finished)
    for (const qid of finished.qids) {
      const choice = finished.answers[qid]
      if (choice === undefined) continue
      const q = getQuestion(qid)!
      await addAttempt({ qid, ts: Date.now(), choice, correct: choice === q.answer, ms: 0, mode: 'exam', sessionId: id })
    }
    setSession({ ...finished, id })
    setResumable(null)
    setPhase('result')
    setConfirming(false)
  }

  // ---------- SETUP ----------
  if (phase === 'setup') {
    return (
      <div>
        <PageHeader title="Exam mode" subtitle="Timed, no feedback until you submit" />
        {resumable && (
          <div className="card mb-3 flex flex-wrap items-center gap-3 border-med-200 bg-med-50/60 p-4 dark:border-med-800 dark:bg-med-900/20">
            <AlertTriangle size={18} className="text-med-600" />
            <p className="flex-1 text-sm font-semibold text-navy-800 dark:text-navy-100">
              You have an unfinished exam ({resumable.qids.length} questions, started {new Date(resumable.startedAt).toLocaleString()}).
            </p>
            <button className="btn-primary py-2 text-xs" onClick={() => start(resumable)}>Resume</button>
          </div>
        )}
        <div className="card mx-auto max-w-2xl p-5 sm:p-6">
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="label">Number of questions</label>
              <select className="input" value={count} onChange={e => setCount(e.target.value)}>
                {['10', '20', '30', '50', '100'].map(n => <option key={n} value={n}>{n}</option>)}
              </select>
            </div>
            <div>
              <label className="label">Time limit</label>
              <select className="input" value={minutes} onChange={e => setMinutes(e.target.value)}>
                {[['10', '10 minutes'], ['20', '20 minutes'], ['30', '30 minutes'], ['60', '1 hour'], ['90', '1 hour 30'], ['120', '2 hours']].map(([v, l]) => <option key={v} value={v}>{l}</option>)}
              </select>
            </div>
            <div>
              <label className="label">Discipline</label>
              <select className="input" value={area} onChange={e => { setArea(e.target.value); setChapter('all') }}>
                <option value="all">All disciplines</option>
                {AREAS.map(a => <option key={a} value={a}>{a}</option>)}
              </select>
            </div>
            <div>
              <label className="label">Chapter</label>
              <select className="input" value={chapter} onChange={e => setChapter(e.target.value)}>
                <option value="all">All chapters</option>
                {chapters.map(c => <option key={c.name} value={c.name}>{c.name} ({c.count})</option>)}
              </select>
            </div>
            <div>
              <label className="label">Question type</label>
              <select className="input" value={kind} onChange={e => setKind(e.target.value)}>
                <option value="all">MCQ + EMQ</option>
                <option value="MCQ">MCQ only</option>
                <option value="EMQ">EMQ only</option>
              </select>
            </div>
            <div className="flex items-end">
              <p className="text-xs font-semibold text-navy-500 dark:text-navy-400">
                {allQuestions().filter(q => (area === 'all' || q.area === area) && (chapter === 'all' || q.chapter === chapter) && (kind === 'all' || q.kind === kind)).length} questions available
              </p>
            </div>
          </div>
          <button className="btn-primary mt-5 w-full py-3" onClick={() => start()}>
            <Play size={17} /> Start exam
          </button>
          <p className="mt-3 text-center text-xs text-navy-400">Answers and explanations are hidden until you submit.</p>
        </div>
      </div>
    )
  }

  if (!session) return null

  // ---------- RESULT ----------
  if (phase === 'result') {
    const correct = session.qids.filter(id => session.answers[id] === getQuestion(id)!.answer).length
    const answered = Object.keys(session.answers).length
    const pct = session.qids.length ? Math.round((correct / session.qids.length) * 100) : 0
    return (
      <div>
        <PageHeader title="Exam result" subtitle={`Submitted ${session.endedAt ? new Date(session.endedAt).toLocaleString() : ''}`} />
        <div className="card mb-3 p-6 text-center">
          <div className="text-5xl font-black tracking-tight text-navy-900 dark:text-white">{pct}%</div>
          <p className="mt-1 text-sm text-navy-500 dark:text-navy-400">{correct} of {session.qids.length} correct</p>
          <div className="mx-auto mt-5 grid max-w-lg grid-cols-4 gap-2">
            <div className="rounded-xl bg-ok-50 p-3 dark:bg-ok-700/20"><div className="text-lg font-extrabold text-ok-700 dark:text-ok-300">{correct}</div><div className="text-[11px] text-ok-600">correct</div></div>
            <div className="rounded-xl bg-bad-50 p-3 dark:bg-bad-700/20"><div className="text-lg font-extrabold text-bad-700 dark:text-bad-300">{answered - correct}</div><div className="text-[11px] text-bad-600">wrong</div></div>
            <div className="rounded-xl bg-navy-50 p-3 dark:bg-navy-800"><div className="text-lg font-extrabold text-navy-900 dark:text-white">{session.qids.length - answered}</div><div className="text-[11px] text-navy-500">skipped</div></div>
            <div className="rounded-xl bg-med-50 p-3 dark:bg-med-900/30"><div className="text-lg font-extrabold text-med-700 dark:text-med-300">{fmt(Math.floor((session.elapsedMs || 0) / 1000))}</div><div className="text-[11px] text-med-600">time</div></div>
          </div>
          <div className="mt-5 flex justify-center gap-2">
            <button className="btn-ghost" onClick={() => { setPhase('setup'); setSession(null) }}><RotateCcw size={16} /> New exam</button>
            <button className="btn-primary" onClick={() => go('dashboard')}>Done</button>
          </div>
        </div>

        <h2 className="mb-2 px-1 text-sm font-extrabold text-navy-900 dark:text-white">Answer review</h2>
        <div className="space-y-2">
          {session.qids.map((qid, i) => {
            const q = getQuestion(qid)!
            const choice = session.answers[qid]
            const ok = choice === q.answer
            return (
              <details key={qid} className="card overflow-hidden">
                <summary className="flex cursor-pointer list-none items-center gap-3 px-4 py-3">
                  <span className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-xs font-bold ${choice === undefined ? 'bg-navy-100 text-navy-500 dark:bg-navy-800' : ok ? 'bg-ok-100 text-ok-700 dark:bg-ok-700/30' : 'bg-bad-100 text-bad-700 dark:bg-bad-700/30'}`}>
                    {choice === undefined ? i + 1 : ok ? <Check size={14} /> : <X size={14} />}
                  </span>
                  <span className="min-w-0 flex-1 truncate text-[13px] font-semibold text-navy-800 dark:text-navy-100">{q.chapter} — {q.stem.slice(0, 80)}…</span>
                  <span className="shrink-0 text-[11px] font-bold text-navy-400">{choice !== undefined ? `You: ${LETTERS[choice]}` : 'Skipped'} · Key: {LETTERS[q.answer]}</span>
                </summary>
                <div className="border-t border-navy-100 px-4 py-3 dark:border-navy-800">
                  <p className="text-sm leading-7 text-navy-800 dark:text-navy-200">{q.stem}</p>
                  <p className="mt-2 text-sm font-semibold text-ok-700 dark:text-ok-300">Answer {LETTERS[q.answer]}: {q.options[q.answer]}</p>
                  <p className="mt-1 text-sm leading-7 text-navy-600 dark:text-navy-400">{q.why}</p>
                </div>
              </details>
            )
          })}
        </div>
      </div>
    )
  }

  // ---------- RUNNING ----------
  const q = getQuestion(session.qids[idx])!
  const answeredCount = Object.keys(session.answers).length
  const flagged = session.flags.includes(q.id)

  const setAnswer = (i: number) => {
    const next = { ...session, answers: { ...session.answers, [q.id]: i } }
    setSession(next); saveExam(next)
  }
  const toggleFlag = () => {
    const flags = flagged ? session.flags.filter(x => x !== q.id) : [...session.flags, q.id]
    const next = { ...session, flags }
    setSession(next); saveExam(next)
  }

  return (
    <div>
      <div className="sticky top-0 z-20 -mx-4 mb-3 border-b border-navy-100 bg-[#f6f8fb]/95 px-4 py-3 backdrop-blur dark:border-navy-800 dark:bg-navy-950/95 lg:-mx-0 lg:rounded-b-2xl">
        <div className="flex items-center gap-3">
          <span className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-sm font-extrabold tabular-nums ${left < 300 ? 'bg-bad-100 text-bad-700 dark:bg-bad-700/30 dark:text-bad-300' : 'bg-navy-900 text-white dark:bg-white dark:text-navy-900'}`}>
            <Timer size={15} /> {fmt(left)}
          </span>
          <span className="text-xs font-semibold text-navy-500 dark:text-navy-400">{idx + 1} / {session.qids.length} · {answeredCount} answered</span>
          <button className="ml-auto btn-ghost py-1.5 text-xs" onClick={() => setShowNav(s => !s)}>Navigator</button>
          <button className="btn-primary py-1.5 text-xs" onClick={() => setConfirming(true)}>Submit</button>
        </div>
        {showNav && (
          <div className="mt-3 grid grid-cols-8 gap-1.5 sm:grid-cols-12">
            {session.qids.map((qid, i) => {
              const answered = session.answers[qid] !== undefined
              const fl = session.flags.includes(qid)
              return (
                <button
                  key={qid}
                  onClick={() => { setIdx(i); setShowNav(false) }}
                  className={`relative h-9 rounded-lg text-xs font-bold transition-colors ${i === idx ? 'bg-navy-900 text-white dark:bg-white dark:text-navy-900' : answered ? 'bg-med-100 text-med-800 dark:bg-med-900/40 dark:text-med-200' : 'bg-navy-100 text-navy-500 dark:bg-navy-800 dark:text-navy-400'}`}
                >
                  {i + 1}
                  {fl && <span className="absolute right-0.5 top-0.5 h-1.5 w-1.5 rounded-full bg-amber-500" />}
                </button>
              )
            })}
          </div>
        )}
      </div>

      <QuestionView
        q={q}
        index={idx + 1}
        total={session.qids.length}
        selected={session.answers[q.id] ?? null}
        submitted={false}
        onSelect={setAnswer}
        onSubmit={() => {}}
        onPrev={() => setIdx(i => Math.max(0, i - 1))}
        onNext={() => setIdx(i => Math.min(session.qids.length - 1, i + 1))}
        canPrev={idx > 0}
        canNext={idx < session.qids.length - 1}
        showExplanation={false}
        hideSubmit
        flagged={flagged}
        onToggleFlag={toggleFlag}
        modeLabel="Exam mode"
      />

      {confirming && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-navy-950/50 p-4">
          <div className="card w-full max-w-sm p-5">
            <h3 className="text-base font-extrabold text-navy-900 dark:text-white">Submit the exam?</h3>
            <p className="mt-1 text-sm text-navy-500 dark:text-navy-400">
              {answeredCount} of {session.qids.length} answered. {session.qids.length - answeredCount} will be marked as skipped.
            </p>
            <div className="mt-4 flex gap-2">
              <button className="btn-ghost flex-1" onClick={() => setConfirming(false)}>Keep going</button>
              <button className="btn-primary flex-1" onClick={() => submitExam(false)}>Submit</button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

import React, { useEffect, useMemo, useState } from 'react'
import { RotateCw, ChevronLeft, ChevronRight, Layers, Check } from 'lucide-react'
import { PageHeader, EmptyState } from '../components/ui'
import { allQuestions, chaptersOf, getQuestion, LETTERS } from '../lib/bank'
import { useStore } from '../lib/store'
import { allCards, review } from '../lib/srs'
import type { Card } from '../lib/srs'

type Grade = 'again' | 'hard' | 'good' | 'easy'

export function Flashcards({ params, go }: { params: Record<string, string>; go: (r: any, p?: any) => void }) {
  const { attempts, bumpDue } = useStore()
  const [pool, setPool] = useState<number[] | null>(null)
  const [i, setI] = useState(0)
  const [flipped, setFlipped] = useState(false)
  const [done, setDone] = useState(0)
  const [chapter, setChapter] = useState(params.chapter || 'all')
  const [mode, setMode] = useState<'due' | 'all'>('due')

  useEffect(() => {
    ;(async () => {
      const cards = await allCards()
      const now = Date.now()
      const due = cards.filter(c => c.due <= now).map(c => c.qid)
      let ids = due
      if (ids.length === 0 || mode === 'all') {
        let all = allQuestions().filter(q => chapter === 'all' || q.chapter === chapter).map(q => q.id)
        // weakest-first: never-seen and previously-wrong questions come first
        const seen = new Set(attempts.map(a => a.qid))
        const wrong = new Set(attempts.filter(a => !a.correct).map(a => a.qid))
        all = all.sort((a, b) => {
          const sa = (wrong.has(a) ? 0 : seen.has(a) ? 2 : 1)
          const sb = (wrong.has(b) ? 0 : seen.has(b) ? 2 : 1)
          return sa - sb
        })
        ids = all
      }
      setPool(ids)
      setI(0); setFlipped(false); setDone(0)
    })()
  }, [mode, chapter, attempts])

  const q = pool && pool.length ? getQuestion(pool[i]) : undefined

  if (pool && pool.length === 0) {
    return (
      <div>
        <PageHeader title="Flashcards" subtitle="Flip, recall, repeat" />
        <EmptyState title="Nothing due right now" body="Come back when cards are due, or study the whole bank as flashcards." action={<button className="btn-primary" onClick={() => setMode('all')}>Study all questions</button>} />
      </div>
    )
  }
  if (!q) {
    return (
      <div className="flex min-h-[50vh] items-center justify-center">
        <div className="text-center">
          <div className="mx-auto mb-3 h-9 w-9 animate-spin rounded-full border-[3px] border-navy-200 border-t-med-500" />
          <p className="text-sm font-semibold text-navy-400">Building your deck…</p>
        </div>
      </div>
    )
  }

  const grade = async (g: Grade) => {
    await review(q.id, g)
    bumpDue()
    setDone(d => d + 1)
    if (i + 1 >= (pool?.length || 0)) { setPool(pool!.slice(0, i + 1)); setI(i); setFlipped(false); return }
    setI(i + 1); setFlipped(false)
  }

  const finished = done >= (pool?.length || 0)

  return (
    <div>
      <PageHeader
        title="Flashcards"
        subtitle={`${done} reviewed · ${(pool?.length || 0) - done} left`}
        actions={
          <select className="input w-auto py-1.5 text-xs" value={chapter} onChange={e => setChapter(e.target.value)}>
            <option value="all">All chapters</option>
            {chaptersOf('all').map(c => <option key={c.name} value={c.name}>{c.name}</option>)}
          </select>
        }
      />

      {finished ? (
        <EmptyState title="Deck finished" body={`You reviewed ${done} card${done === 1 ? '' : 's'}. The scheduler will bring them back at the right time.`} action={<button className="btn-primary" onClick={() => go('dashboard')}>Back to dashboard</button>} />
      ) : (
        <>
          <div className="mb-3 h-1.5 w-full overflow-hidden rounded-full bg-navy-100 dark:bg-navy-800">
            <div className="h-full rounded-full bg-med-500 transition-[width] duration-500" style={{ width: `${(done / Math.max(1, pool!.length)) * 100}%` }} />
          </div>

          <div className="card relative min-h-[300px] p-6 text-center" onClick={() => setFlipped(f => !f)} role="button" tabIndex={0} onKeyDown={e => { if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); setFlipped(f => !f) } }}>
            <div className="mb-2 flex items-center justify-center gap-2 text-[11px] font-bold uppercase tracking-wide text-navy-400">
              <Layers size={13} /> {q.chapter} · {q.kind}
            </div>
            <p className="mx-auto max-w-2xl text-[16px] font-semibold leading-8 text-navy-900 dark:text-navy-100">{q.stem}</p>

            {!flipped && (
              <div className="mt-6">
                <p className="text-xs font-semibold text-navy-400">Think of the answer, then flip the card</p>
                <button className="btn-soft mt-3" onClick={e => { e.stopPropagation(); setFlipped(true) }}><RotateCw size={15} /> Show answer</button>
              </div>
            )}

            {flipped && (
              <div className="mt-5 animate-[fadeIn_.25s_ease] text-left">
                <div className="rounded-xl border border-ok-200 bg-ok-50 px-4 py-3 dark:border-ok-700/40 dark:bg-ok-700/15">
                  <p className="text-[11px] font-bold uppercase tracking-wide text-ok-700 dark:text-ok-300">Answer {LETTERS[q.answer]}</p>
                  <p className="mt-0.5 text-sm font-bold text-navy-900 dark:text-white">{q.options[q.answer]}</p>
                </div>
                {q.why && <p className="mt-3 text-sm leading-7 text-navy-700 dark:text-navy-300">{q.why}</p>}
                {q.hy && <p className="mt-2 rounded-lg bg-med-50 p-3 text-xs leading-6 text-navy-700 dark:bg-med-900/20 dark:text-navy-300">{q.hy}</p>}
              </div>
            )}
          </div>

          {flipped ? (
            <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-4">
              <button className="btn-ghost border-bad-200 text-bad-600 hover:bg-bad-50" onClick={() => grade('again')}>Again</button>
              <button className="btn-ghost border-amber-200 text-amber-600 hover:bg-amber-50" onClick={() => grade('hard')}>Hard</button>
              <button className="btn-ghost border-med-200 text-med-700 hover:bg-med-50" onClick={() => grade('good')}>Good</button>
              <button className="btn-primary" onClick={() => grade('easy')}>Easy</button>
            </div>
          ) : (
            <div className="mt-4 flex items-center justify-between">
              <button className="btn-ghost py-2 text-xs" disabled={i === 0} onClick={() => { setI(i - 1); setFlipped(false) }}><ChevronLeft size={15} /> Back</button>
              <span className="text-xs font-semibold text-navy-400">{i + 1} / {pool!.length}</span>
              <button className="btn-ghost py-2 text-xs" onClick={() => { setI(Math.min(pool!.length - 1, i + 1)); setFlipped(false) }}>Skip <ChevronRight size={15} /></button>
            </div>
          )}
        </>
      )}
    </div>
  )
}

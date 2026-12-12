import React, { useEffect, useState } from 'react'
import { Bookmark, Flag, ChevronLeft, ChevronRight, Check, X, Circle } from 'lucide-react'
import type { Question } from '../lib/types'
import { LETTERS } from '../lib/bank'
import { figureFor } from '../lib/media'
import { useStore } from '../lib/store'
import { Explanation } from './Explanation'
import { AITutor } from './AITutor'
import { Lightbox } from './Lightbox'

interface Props {
  q: Question
  index: number
  total: number
  selected: number | null
  submitted: boolean
  onSelect: (i: number) => void
  onSubmit: () => void
  onPrev?: () => void
  onNext?: () => void
  canPrev: boolean
  canNext: boolean
  showExplanation: boolean
  flagged?: boolean
  onToggleFlag?: () => void
  modeLabel?: string
  hideSubmit?: boolean
}

export function QuestionView(p: Props) {
  const { bookmarks, toggleBookmark } = useStore()
  const [zoom, setZoom] = useState(false)
  const q = p.q
  const fig = figureFor(q)
  const marked = bookmarks.has(q.id)
  const correctIdx = q.answer

  // keyboard shortcuts: A-H select, Enter submit, arrows navigate
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement
      if (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.tagName === 'SELECT')) return
      const k = e.key.toUpperCase()
      const idx = LETTERS.indexOf(k)
      if (idx >= 0 && idx < q.options.length && !p.submitted) { p.onSelect(idx); return }
      if (e.key === 'Enter' && !p.submitted && p.selected !== null) { p.onSubmit(); return }
      if (e.key === 'ArrowRight' && p.canNext) { p.onNext?.(); return }
      if (e.key === 'ArrowLeft' && p.canPrev) { p.onPrev?.() }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [p, q.options.length])

  const optionState = (i: number): 'idle' | 'selected' | 'correct' | 'wrong' => {
    if (!p.submitted) return p.selected === i ? 'selected' : 'idle'
    if (i === correctIdx) return 'correct'
    if (i === p.selected) return 'wrong'
    return 'idle'
  }

  const styles: Record<string, string> = {
    idle: 'border-navy-200 bg-white hover:border-med-300 hover:bg-med-50/40 dark:border-navy-700 dark:bg-navy-900 dark:hover:border-med-700 dark:hover:bg-med-900/20',
    selected: 'border-med-500 bg-med-50 ring-4 ring-med-100 dark:border-med-400 dark:bg-med-900/30 dark:ring-med-900/40',
    correct: 'border-ok-500 bg-ok-50 ring-4 ring-ok-100 dark:border-ok-500 dark:bg-ok-700/15 dark:ring-ok-700/20',
    wrong: 'border-bad-500 bg-bad-50 ring-4 ring-bad-100 dark:border-bad-500 dark:bg-bad-700/15 dark:ring-bad-700/20',
  }
  const badge: Record<string, string> = {
    idle: 'bg-navy-100 text-navy-600 dark:bg-navy-800 dark:text-navy-300',
    selected: 'bg-med-500 text-white',
    correct: 'bg-ok-500 text-white',
    wrong: 'bg-bad-500 text-white',
  }

  return (
    <div>
      <div className="mb-3 flex flex-wrap items-center gap-2">
        <span className="rounded-full bg-navy-900 px-3 py-1 text-xs font-bold text-white dark:bg-white dark:text-navy-900">
          Question {p.index} <span className="opacity-60">/ {p.total}</span>
        </span>
        <span className="chip">{q.area}</span>
        <span className="chip">{q.chapter}</span>
        <span className="chip">{q.kind}</span>
        {p.modeLabel && <span className="chip border-med-200 bg-med-50 text-med-700 dark:border-med-800 dark:bg-med-900/30 dark:text-med-300">{p.modeLabel}</span>}
        <div className="ml-auto flex items-center gap-1">
          {p.onToggleFlag && (
            <button
              onClick={p.onToggleFlag}
              className={`rounded-lg p-2 transition-colors ${p.flagged ? 'bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-300' : 'text-navy-400 hover:bg-navy-100 dark:hover:bg-navy-800'}`}
              aria-label="Flag for review" title="Flag for review"
            >
              <Flag size={18} fill={p.flagged ? 'currentColor' : 'none'} />
            </button>
          )}
          <button
            onClick={() => toggleBookmark(q.id)}
            className={`rounded-lg p-2 transition-colors ${marked ? 'bg-med-100 text-med-700 dark:bg-med-900/30 dark:text-med-300' : 'text-navy-400 hover:bg-navy-100 dark:hover:bg-navy-800'}`}
            aria-label="Bookmark" title="Bookmark"
          >
            <Bookmark size={18} fill={marked ? 'currentColor' : 'none'} />
          </button>
        </div>
      </div>

      <div className="card p-5 sm:p-6">
        <p className="whitespace-pre-line text-[16.5px] font-medium leading-8 text-navy-900 dark:text-navy-100">{q.stem}</p>

        {fig && (
          <figure className="mt-4">
            <button onClick={() => setZoom(true)} className="group relative mx-auto block overflow-hidden rounded-xl border border-navy-100 dark:border-navy-800">
              <img src={fig.src} alt={fig.alt || ''} loading="lazy" className="max-h-[340px] w-auto max-w-full object-contain" />
              <span className="absolute bottom-2 right-2 rounded-md bg-navy-900/80 px-2 py-1 text-[11px] font-semibold text-white opacity-0 transition-opacity group-hover:opacity-100">Tap to zoom</span>
            </button>
            <figcaption className="mt-1.5 text-xs text-navy-500 dark:text-navy-400">
              {fig.caption} {!fig.ai && fig.credit && <>{fig.credit}, {fig.licence}.</>}
            </figcaption>
          </figure>
        )}

        <div className="mt-5 space-y-2.5">
          {q.options.map((opt, i) => {
            const st = optionState(i)
            return (
              <button
                key={i}
                disabled={p.submitted}
                onClick={() => p.onSelect(i)}
                className={`flex w-full items-start gap-3 rounded-xl border px-3.5 py-3 text-left transition-all ${styles[st]} ${p.submitted ? 'cursor-default' : 'cursor-pointer'}`}
              >
                <span className={`mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-xs font-extrabold ${badge[st]}`}>
                  {st === 'correct' ? <Check size={15} /> : st === 'wrong' ? <X size={15} /> : LETTERS[i]}
                </span>
                <span className="flex-1 text-[15px] leading-7 text-navy-800 dark:text-navy-200">{opt}</span>
              </button>
            )
          })}
        </div>

        {!p.submitted && !p.hideSubmit && (
          <div className="mt-5 flex items-center gap-3">
            <button className="btn-primary px-6" disabled={p.selected === null} onClick={p.onSubmit}>Submit answer</button>
            {p.selected === null && <span className="text-xs text-navy-400">Choose an option to continue</span>}
          </div>
        )}

        {p.submitted && (
          <div className={`mt-5 flex items-center gap-2 rounded-xl px-3.5 py-3 text-sm font-bold ${p.selected === correctIdx ? 'bg-ok-50 text-ok-700 dark:bg-ok-700/15 dark:text-ok-300' : 'bg-bad-50 text-bad-700 dark:bg-bad-700/15 dark:text-bad-300'}`}>
            {p.selected === correctIdx ? <><Check size={17} /> Correct</> : <><X size={17} /> Incorrect — the answer is {LETTERS[correctIdx]}</>}
          </div>
        )}
      </div>

      {p.showExplanation && p.submitted && <Explanation q={q} />}

      <AITutor q={q} selected={p.selected} submitted={p.submitted} examMode={p.hideSubmit} />

      <div className="mt-4 flex items-center justify-between gap-3">
        <button className="btn-ghost" disabled={!p.canPrev} onClick={p.onPrev}><ChevronLeft size={17} /> Previous</button>
        <div className="hidden items-center gap-1 sm:flex">
          {Array.from({ length: Math.min(p.total, 9) }).map((_, i) => (
            <Circle key={i} size={6} className={i === p.index - 1 ? 'fill-med-500 text-med-500' : 'fill-navy-200 text-navy-200 dark:fill-navy-700 dark:text-navy-700'} />
          ))}
        </div>
        <button className="btn-primary" disabled={!p.canNext} onClick={p.onNext}>Next <ChevronRight size={17} /></button>
      </div>

      {zoom && fig && <Lightbox fig={fig} onClose={() => setZoom(false)} />}
    </div>
  )
}

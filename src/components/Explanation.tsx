import React, { useState } from 'react'
import { ChevronDown, BookOpen, Stethoscope, Star, Flag, StickyNote, Save, CheckCircle2 } from 'lucide-react'
import type { Question } from '../lib/types'
import { optionWhy, figureFor, videosFor, isUnverified } from '../lib/media'
import { LETTERS } from '../lib/bank'
import { useStore } from '../lib/store'
import { Lightbox } from './Lightbox'

function Section({ icon, title, children, defaultOpen = true }: { icon: React.ReactNode; title: string; children: React.ReactNode; defaultOpen?: boolean }) {
  const [open, setOpen] = useState(defaultOpen)
  return (
    <div className="border-t border-navy-100 first:border-t-0 dark:border-navy-800">
      <button className="flex w-full items-center gap-2.5 px-4 py-3 text-left" onClick={() => setOpen(o => !o)}>
        <span className="text-navy-400 dark:text-navy-500">{icon}</span>
        <span className="flex-1 text-sm font-bold text-navy-800 dark:text-navy-100">{title}</span>
        <ChevronDown size={16} className={`text-navy-400 transition-transform ${open ? 'rotate-180' : ''}`} />
      </button>
      {open && <div className="px-4 pb-4 text-[15px] leading-7 text-navy-700 dark:text-navy-300">{children}</div>}
    </div>
  )
}

export function Explanation({ q }: { q: Question }) {
  const { notes, saveNote, addReport } = useStore()
  const [note, setNote] = useState(notes.get(q.id) || '')
  const [saved, setSaved] = useState(false)
  const [reporting, setReporting] = useState(false)
  const [reportText, setReportText] = useState('')
  const [reported, setReported] = useState(false)
  const [zoom, setZoom] = useState(false)

  const fig = figureFor(q)
  const vids = videosFor(q)
  const unverified = isUnverified(q)

  return (
    <div className="mt-4 overflow-hidden rounded-2xl border border-navy-100 bg-white shadow-card dark:border-navy-800 dark:bg-navy-900">
      <div className="flex items-center gap-2 bg-navy-50/60 px-4 py-3 dark:bg-navy-800/40">
        <CheckCircle2 size={17} className="text-ok-600" />
        <h3 className="text-sm font-extrabold text-navy-900 dark:text-white">Explanation</h3>
        <span className="ml-auto rounded-full bg-ok-100 px-2.5 py-0.5 text-[11px] font-bold text-ok-700 dark:bg-ok-700/20 dark:text-ok-200">
          Answer {LETTERS[q.answer]}
        </span>
      </div>

      {unverified && (
        <div className="mx-4 mt-3 rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-xs font-semibold text-amber-800 dark:border-amber-700/40 dark:bg-amber-900/20 dark:text-amber-200">
          UNVERIFIED — the key for this answer is not confirmed from the source. Treat with caution.
        </div>
      )}

      <div className="mt-1">
        <Section icon={<BookOpen size={16} />} title="Why this answer is correct">
          <p>{q.why}</p>
        </Section>

        <Section icon={<Flag size={16} />} title="Why the other options are wrong">
          <ul className="space-y-3">
            {q.options.map((opt, i) => {
              if (i === q.answer) return null
              const why = optionWhy(q, i)
              return (
                <li key={i} className="flex gap-3">
                  <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-bad-50 text-[11px] font-bold text-bad-600 dark:bg-bad-700/20 dark:text-bad-300">{LETTERS[i]}</span>
                  <div>
                    <p className="font-semibold text-navy-800 dark:text-navy-100">{opt}</p>
                    <p className="text-sm text-navy-600 dark:text-navy-400">{why || 'No specific note recorded for this option.'}</p>
                  </div>
                </li>
              )
            })}
          </ul>
        </Section>

        {q.hy && (
          <Section icon={<Star size={16} />} title="High-yield points">
            <p className="rounded-xl bg-med-50 p-3 text-navy-800 dark:bg-med-900/20 dark:text-navy-200">{q.hy}</p>
          </Section>
        )}

        {q.pearl && (
          <Section icon={<Stethoscope size={16} />} title="Clinical pearl">
            <p className="rounded-xl border-l-4 border-ok-400 bg-ok-50/60 p-3 dark:bg-ok-700/10">{q.pearl}</p>
          </Section>
        )}

        {(fig || vids.length > 0) && (
          <Section icon={<BookOpen size={16} />} title="Visual explanation">
            <div className="space-y-4">
              {fig && (
                <figure>
                  <button onClick={() => setZoom(true)} className="group relative block w-full overflow-hidden rounded-xl border border-navy-100 dark:border-navy-800">
                    <img src={fig.src} alt={fig.alt || ''} loading="lazy" className="w-full object-cover" />
                    <span className="absolute bottom-2 right-2 rounded-md bg-navy-900/80 px-2 py-1 text-[11px] font-semibold text-white opacity-0 transition-opacity group-hover:opacity-100">Tap to zoom</span>
                  </button>
                  <figcaption className="mt-1.5 text-xs text-navy-500 dark:text-navy-400">
                    {fig.caption} {!fig.ai && fig.credit && <>{fig.credit}, {fig.licence}.</>}
                  </figcaption>
                </figure>
              )}
              {vids.map(v => (
                <figure key={v.title}>
                  <video controls preload="none" playsInline className="w-full rounded-xl border border-navy-100 dark:border-navy-800">
                    <source src={v.src} type="video/webm" />
                  </video>
                  <figcaption className="mt-1.5 text-xs text-navy-500 dark:text-navy-400">
                    <b>{v.title}</b> — {v.credit}, {v.licence}.{' '}
                    <a className="underline" href={v.url} target="_blank" rel="noreferrer">Source</a>
                  </figcaption>
                </figure>
              ))}
            </div>
          </Section>
        )}

        {q.refs && (
          <Section icon={<BookOpen size={16} />} title="References" defaultOpen={false}>
            <p className="text-sm text-navy-600 dark:text-navy-400">{q.refs}</p>
          </Section>
        )}

        <Section icon={<StickyNote size={16} />} title="My note" defaultOpen={!!note}>
          <textarea
            className="input min-h-[90px] resize-y"
            placeholder="Write your own note for this question…"
            value={note}
            onChange={e => { setNote(e.target.value); setSaved(false) }}
          />
          <div className="mt-2 flex items-center gap-2">
            <button
              className="btn-soft"
              onClick={async () => { await saveNote(q.id, note); setSaved(true) }}
            >
              <Save size={15} /> Save note
            </button>
            {saved && <span className="text-xs font-semibold text-ok-600">Saved</span>}
          </div>
        </Section>

        <div className="border-t border-navy-100 px-4 py-3 dark:border-navy-800">
          {!reporting ? (
            <button className="text-xs font-semibold text-navy-500 hover:text-bad-600 dark:text-navy-400" onClick={() => setReporting(true)}>
              Report an error in this question or explanation
            </button>
          ) : reported ? (
            <p className="text-xs font-semibold text-ok-600">Report sent. Thank you.</p>
          ) : (
            <div className="space-y-2">
              <textarea className="input min-h-[70px]" placeholder="What is wrong?" value={reportText} onChange={e => setReportText(e.target.value)} />
              <div className="flex gap-2">
                <button
                  className="btn-primary py-1.5 text-xs"
                  disabled={!reportText.trim()}
                  onClick={async () => {
                    await addReport({ qid: q.id, kind: 'question', text: reportText.trim(), ts: Date.now(), status: 'open' })
                    setReported(true); setReporting(false); setReportText('')
                  }}
                >
                  Send report
                </button>
                <button className="btn-ghost py-1.5 text-xs" onClick={() => setReporting(false)}>Cancel</button>
              </div>
            </div>
          )}
        </div>
      </div>

      {zoom && fig && <Lightbox fig={fig} onClose={() => setZoom(false)} />}
    </div>
  )
}

import React, { useMemo, useState } from 'react'
import { Search, CheckCircle2, XCircle, Circle, ChevronLeft, ChevronRight, Bookmark } from 'lucide-react'
import { allQuestions, AREAS, chaptersOf, search } from '../lib/bank'
import { useStore } from '../lib/store'
import { latestMap } from '../lib/progress'
import { PageHeader } from '../components/ui'
import { Solver } from '../components/Solver'

const PAGE = 20

export function Bank({ go }: { go: (r: any, p?: any) => void }) {
  const { attempts, bookmarks } = useStore()
  const latest = useMemo(() => latestMap(attempts), [attempts])
  const [term, setTerm] = useState('')
  const [area, setArea] = useState('all')
  const [chapter, setChapter] = useState('all')
  const [status, setStatus] = useState('all')
  const [page, setPage] = useState(0)
  const [open, setOpen] = useState<number | null>(null)

  const list = useMemo(() => {
    let l = allQuestions().filter(q => (area === 'all' || q.area === area) && (chapter === 'all' || q.chapter === chapter) && search(q, term))
    if (status === 'unanswered') l = l.filter(q => !latest.has(q.id))
    if (status === 'wrong') l = l.filter(q => { const a = latest.get(q.id); return a && !a.correct })
    if (status === 'correct') l = l.filter(q => latest.get(q.id)?.correct)
    if (status === 'bookmarked') l = l.filter(q => bookmarks.has(q.id))
    return l
  }, [term, area, chapter, status, latest, bookmarks])

  if (open !== null) {
    return (
      <Solver
        qids={[open]}
        mode="practice"
        title="Question"
        onExit={() => { setOpen(null); go('bank') }}
      />
    )
  }

  const pages = Math.max(1, Math.ceil(list.length / PAGE))
  const slice = list.slice(page * PAGE, page * PAGE + PAGE)

  return (
    <div>
      <PageHeader title="Question bank" subtitle={`${allQuestions().length} questions across ${chaptersOf('all').length} chapters`} />

      <div className="card mb-3 p-3">
        <div className="relative">
          <Search size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-navy-400" />
          <input className="input pl-9" placeholder="Search a topic, keyword or option…" value={term} onChange={e => { setTerm(e.target.value); setPage(0) }} />
        </div>
        <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-3">
          <select className="input" value={area} onChange={e => { setArea(e.target.value); setChapter('all'); setPage(0) }}>
            <option value="all">All disciplines</option>
            {AREAS.map(a => <option key={a} value={a}>{a}</option>)}
          </select>
          <select className="input" value={chapter} onChange={e => { setChapter(e.target.value); setPage(0) }}>
            <option value="all">All chapters</option>
            {chaptersOf(area as any).map(c => <option key={c.name} value={c.name}>{c.name} ({c.count})</option>)}
          </select>
          <select className="input col-span-2 sm:col-span-1" value={status} onChange={e => { setStatus(e.target.value); setPage(0) }}>
            <option value="all">Any status</option>
            <option value="unanswered">Not answered</option>
            <option value="wrong">Wrong</option>
            <option value="correct">Correct</option>
            <option value="bookmarked">Bookmarked</option>
          </select>
        </div>
        <p className="mt-2 px-1 text-xs font-semibold text-navy-500 dark:text-navy-400">{list.length} results</p>
      </div>

      <div className="card divide-y divide-navy-100 overflow-hidden dark:divide-navy-800">
        {slice.map(q => {
          const a = latest.get(q.id)
          const Icon = !a ? Circle : a.correct ? CheckCircle2 : XCircle
          const tone = !a ? 'text-navy-300 dark:text-navy-600' : a.correct ? 'text-ok-500' : 'text-bad-500'
          return (
            <button key={q.id} onClick={() => setOpen(q.id)} className="flex w-full items-start gap-3 px-4 py-3 text-left hover:bg-navy-50/70 dark:hover:bg-navy-800/50">
              <Icon size={17} className={`mt-0.5 shrink-0 ${tone}`} />
              <span className="min-w-0 flex-1">
                <span className="mb-0.5 flex flex-wrap items-center gap-1.5">
                  <span className="text-[11px] font-bold uppercase tracking-wide text-med-600 dark:text-med-400">{q.chapter}</span>
                  <span className="rounded bg-navy-100 px-1.5 py-0.5 text-[10px] font-bold text-navy-600 dark:bg-navy-800 dark:text-navy-300">{q.kind}</span>
                  {bookmarks.has(q.id) && <Bookmark size={11} className="text-med-500" fill="currentColor" />}
                </span>
                <span className="line-clamp-2 text-[13.5px] leading-6 text-navy-800 dark:text-navy-200">{q.stem}</span>
              </span>
            </button>
          )
        })}
        {slice.length === 0 && <p className="px-4 py-10 text-center text-sm text-navy-400">No questions match these filters.</p>}
      </div>

      {pages > 1 && (
        <div className="mt-3 flex items-center justify-center gap-2">
          <button className="btn-ghost py-1.5 text-xs" disabled={page === 0} onClick={() => setPage(p => p - 1)}><ChevronLeft size={15} /> Prev</button>
          <span className="text-xs font-semibold text-navy-500">Page {page + 1} of {pages}</span>
          <button className="btn-ghost py-1.5 text-xs" disabled={page >= pages - 1} onClick={() => setPage(p => p + 1)}>Next <ChevronRight size={15} /></button>
        </div>
      )}
    </div>
  )
}

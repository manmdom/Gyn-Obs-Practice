import React, { useMemo, useState } from 'react'
import { Flag, Download, Database, Upload, CheckCircle2, ListChecks, Plus, Search, Pencil } from 'lucide-react'
import { QuestionEditor } from '../components/QuestionEditor'
import { isCustom, search as qsearch } from '../lib/bank'
import { nextCustomId } from '../lib/db'
import type { Question } from '../lib/types'
import { useStore } from '../lib/store'
import { PageHeader, EmptyState } from '../components/ui'
import { allQuestions } from '../lib/bank'
import { resolveReport } from '../lib/db'

export function Admin({ go }: { go: (r: any) => void }) {
  const { reports, attempts, stats, reload } = useStore()
  const [tab, setTab] = useState<'reports' | 'questions' | 'data'>('reports')
  const [term, setTerm] = useState('')
  const [editing, setEditing] = useState<Question | null>(null)
  const [shown, setShown] = useState(40)

  const list = useMemo(() => allQuestions().filter(q => qsearch(q, term)), [term])

  const addNew = async () => {
    const id = await nextCustomId()
    setEditing({
      id, area: 'Obstetrics', kind: 'MCQ', chapter: 'Unassigned', stem: '', options: ['', '', '', ''],
      answer: 0, why: '', wrong: [null, null, null, null], refs: '', hy: '', pearl: '',
    })
  }

  const open = reports.filter(r => r.status === 'open')

  const exportJson = (name: string, data: unknown) => {
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' })
    const a = document.createElement('a')
    a.href = URL.createObjectURL(blob)
    a.download = name
    a.click()
    URL.revokeObjectURL(a.href)
  }

  return (
    <div>
      <PageHeader title="Admin" subtitle="Reports, data and content management" />

      <div className="mb-4 flex gap-2">
        <button className={`btn ${tab === 'reports' ? 'btn-primary' : 'btn-ghost'}`} onClick={() => setTab('reports')}><Flag size={15} /> Reports {open.length > 0 && <span className="rounded-full bg-bad-500 px-1.5 text-[10px] text-white">{open.length}</span>}</button>
        <button className={`btn ${tab === 'questions' ? 'btn-primary' : 'btn-ghost'}`} onClick={() => setTab('questions')}><ListChecks size={15} /> Questions</button>
        <button className={`btn ${tab === 'data' ? 'btn-primary' : 'btn-ghost'}`} onClick={() => setTab('data')}><Database size={15} /> Data</button>
      </div>

      {tab === 'reports' && (
        open.length === 0 ? (
          <EmptyState title="No open reports" body="Reports submitted from the explanation panel appear here." />
        ) : (
          <div className="space-y-2">
            {open.map(r => (
              <div key={r.id} className="card p-4">
                <div className="flex items-start gap-3">
                  <Flag size={16} className="mt-0.5 text-bad-500" />
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-semibold text-navy-900 dark:text-white">Question {r.qid} · {r.kind}</p>
                    <p className="mt-1 text-sm text-navy-600 dark:text-navy-300">{r.text}</p>
                    <p className="mt-1 text-[11px] text-navy-400">{new Date(r.ts).toLocaleString()}</p>
                  </div>
                  <button className="btn-ghost py-1.5 text-xs" onClick={async () => { await resolveReport(r.id!); await reload() }}>
                    <CheckCircle2 size={14} /> Resolve
                  </button>
                </div>
              </div>
            ))}
          </div>
        )
      )}

      {tab === 'questions' && (
        <div>
          <div className="mb-3 flex flex-wrap gap-2">
            <div className="relative min-w-[200px] flex-1">
              <Search size={15} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-navy-400" />
              <input className="input pl-9" placeholder="Search questions…" value={term} onChange={e => { setTerm(e.target.value); setShown(40) }} />
            </div>
            <button className="btn-primary text-xs" onClick={addNew}><Plus size={14} /> Add question</button>
          </div>
          <p className="mb-2 px-1 text-xs font-semibold text-navy-500 dark:text-navy-400">{list.length} questions</p>
          <div className="card divide-y divide-navy-100 overflow-hidden dark:divide-navy-800">
            {list.slice(0, shown).map(q => (
              <div key={q.id} className="flex items-start gap-3 px-4 py-2.5">
                <span className="mt-0.5 shrink-0 rounded bg-navy-100 px-1.5 py-0.5 text-[10px] font-bold text-navy-600 dark:bg-navy-800 dark:text-navy-300">{isCustom(q.id) ? 'NEW' : q.id}</span>
                <div className="min-w-0 flex-1">
                  <p className="line-clamp-1 text-[13px] font-medium text-navy-800 dark:text-navy-200">{q.stem || '(empty)'}</p>
                  <p className="text-[11px] text-navy-400">{q.chapter} · {q.kind} · Key {String.fromCharCode(65 + q.answer)}</p>
                </div>
                <button className="shrink-0 rounded-lg p-1.5 text-navy-400 hover:bg-navy-100 dark:hover:bg-navy-800" onClick={() => setEditing(q)}><Pencil size={15} /></button>
              </div>
            ))}
          </div>
          {list.length > shown && (
            <button className="btn-ghost mt-3 w-full text-xs" onClick={() => setShown(s => s + 40)}>Show more</button>
          )}
        </div>
      )}

      {editing && <QuestionEditor q={editing} onClose={() => setEditing(null)} />}

      {tab === 'data' && (
        <div className="grid gap-3 sm:grid-cols-2">
          <div className="card p-5">
            <h3 className="text-sm font-extrabold text-navy-900 dark:text-white">Export</h3>
            <p className="mt-1 text-xs text-navy-500 dark:text-navy-400">Your progress stays on this device. Download a copy any time.</p>
            <div className="mt-3 space-y-2">
              <button className="btn-ghost w-full justify-start text-xs" onClick={() => exportJson('gynobs-progress.json', { attempts, exportedAt: new Date().toISOString() })}>
                <Download size={14} /> Progress ({attempts.length} attempts)
              </button>
              <button className="btn-ghost w-full justify-start text-xs" onClick={() => exportJson('gynobs-questions.json', allQuestions())}>
                <Download size={14} /> Question bank ({allQuestions().length})
              </button>
            </div>
          </div>
          <div className="card p-5">
            <h3 className="text-sm font-extrabold text-navy-900 dark:text-white">Question bank</h3>
            <p className="mt-1 text-xs text-navy-500 dark:text-navy-400">{allQuestions().length} questions · {stats.perChapter.length} chapters · all with explanations and references.</p>
            <button className="btn-primary mt-3 w-full text-xs" onClick={() => go('import')}>
              <Upload size={14} /> Open the import centre
            </button>
            <p className="mt-2 text-[11px] text-navy-500 dark:text-navy-400">PDF, Word, text, CSV or a photo. Every question is reviewed before it is saved, and nothing is invented.</p>
          </div>
        </div>
      )}
    </div>
  )
}

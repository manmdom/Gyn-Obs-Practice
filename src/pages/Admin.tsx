import React, { useState } from 'react'
import { Flag, Download, Database, Upload, CheckCircle2 } from 'lucide-react'
import { useStore } from '../lib/store'
import { PageHeader, EmptyState } from '../components/ui'
import { QUESTIONS } from '../lib/bank'
import { resolveReport } from '../lib/db'

export function Admin() {
  const { reports, attempts, stats, reload } = useStore()
  const [tab, setTab] = useState<'reports' | 'data'>('reports')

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

      {tab === 'data' && (
        <div className="grid gap-3 sm:grid-cols-2">
          <div className="card p-5">
            <h3 className="text-sm font-extrabold text-navy-900 dark:text-white">Export</h3>
            <p className="mt-1 text-xs text-navy-500 dark:text-navy-400">Your progress stays on this device. Download a copy any time.</p>
            <div className="mt-3 space-y-2">
              <button className="btn-ghost w-full justify-start text-xs" onClick={() => exportJson('gynobs-progress.json', { attempts, exportedAt: new Date().toISOString() })}>
                <Download size={14} /> Progress ({attempts.length} attempts)
              </button>
              <button className="btn-ghost w-full justify-start text-xs" onClick={() => exportJson('gynobs-questions.json', QUESTIONS)}>
                <Download size={14} /> Question bank ({QUESTIONS.length})
              </button>
            </div>
          </div>
          <div className="card p-5">
            <h3 className="text-sm font-extrabold text-navy-900 dark:text-white">Question bank</h3>
            <p className="mt-1 text-xs text-navy-500 dark:text-navy-400">{QUESTIONS.length} questions · {stats.perChapter.length} chapters · all with explanations and references.</p>
            <div className="mt-3 flex items-center gap-2 rounded-xl border border-dashed border-navy-200 p-3 dark:border-navy-700">
              <Upload size={16} className="text-navy-400" />
              <p className="text-[11px] text-navy-500 dark:text-navy-400">Import centre (PDF, images, Word, CSV with verification) is being built next.</p>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

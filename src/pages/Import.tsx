import React, { useMemo, useRef, useState } from 'react'
import { Upload, FileText, AlertTriangle, Check, Trash2, ChevronDown, Loader2, X } from 'lucide-react'
import { PageHeader } from '../components/ui'
import { extractFile, parseQuestions, findDuplicates, toQuestion, type ParsedFile, type ParsedQuestion } from '../lib/importer'
import { allQuestions, allChapters, AREAS } from '../lib/bank'
import { putCustom, nextCustomId } from '../lib/db'
import { useStore } from '../lib/store'
import type { Area, Kind } from '../lib/types'

export function ImportPage({ go }: { go: (r: any) => void }) {
  const { reload } = useStore()
  const [files, setFiles] = useState<ParsedFile[]>([])
  const [busy, setBusy] = useState(false)
  const [bulkChapter, setBulkChapter] = useState('')
  const [bulkArea, setBulkArea] = useState<Area>('Obstetrics')
  const [imported, setImported] = useState<number | null>(null)
  const [openIdx, setOpenIdx] = useState<string | null>(null)
  const inputRef = useRef<HTMLInputElement>(null)

  const all = useMemo(() => files.flatMap(f => f.questions), [files])
  const chapters = allChapters()

  const addFiles = async (list: FileList | null) => {
    if (!list) return
    const incoming: ParsedFile[] = [...list].map(f => ({ name: f.name, size: f.size, status: 'pending', method: '', questions: [] }))
    setFiles(prev => [...prev, ...incoming])
    setBusy(true)
    for (let i = 0; i < list.length; i++) {
      const file = list[i]
      const idx = files.length + i
      const patch = (p: Partial<ParsedFile>) => setFiles(prev => prev.map((f, j) => (j === idx ? { ...f, ...p } : f)))
      patch({ status: 'reading' })
      try {
        const { text, method } = await extractFile(file, p => patch({ message: `OCR ${Math.round(p * 100)}%` }))
        if (method === 'pdf-scan') {
          patch({ status: 'error', method, message: 'This PDF has no text layer (scanned). Convert the pages to images and import those instead.' })
          continue
        }
        const parsed = findDuplicates(parseQuestions(text, file.name), allQuestions())
        patch({ status: 'done', method, message: `${parsed.length} questions found`, questions: parsed })
        if (parsed.length === 0) patch({ status: 'error', message: 'No questions recognised. Check that questions start with a number and options with A) B) C).' })
      } catch (e: any) {
        patch({ status: 'error', message: e?.message || 'Could not read this file.' })
      }
    }
    setBusy(false)
  }

  const update = (tmpId: string, patch: Partial<ParsedQuestion>) => {
    setFiles(prev => prev.map(f => ({ ...f, questions: f.questions.map(q => (q.tmpId === tmpId ? { ...q, ...patch } : q)) })))
  }

  const remove = (tmpId: string) => {
    setFiles(prev => prev.map(f => ({ ...f, questions: f.questions.filter(q => q.tmpId !== tmpId) })))
  }

  const applyBulk = () => {
    if (!bulkChapter.trim()) return
    setFiles(prev => prev.map(f => ({ ...f, questions: f.questions.map(q => ({ ...q, chapter: bulkChapter.trim(), area: bulkArea })) })))
  }

  const doImport = async () => {
    const valid = all.filter(q => q.answer >= 0 && q.options.length >= 2)
    if (valid.length === 0) return
    let id = await nextCustomId()
    for (const p of valid) {
      const q = toQuestion(p, id++)
      q.chapter = p.chapter === 'Unassigned' && bulkChapter ? bulkChapter : q.chapter
      await putCustom(q)
    }
    await reload()
    setImported(valid.length)
    setFiles([])
  }

  const ready = all.filter(q => q.answer >= 0 && q.options.length >= 2)
  const blocked = all.length - ready.length

  return (
    <div>
      <PageHeader
        title="Import centre"
        subtitle="PDF, Word, text, CSV or a photo of the paper — then check every question before it is saved"
        actions={<button className="btn-ghost text-xs" onClick={() => go('admin')}><X size={14} /> Back to admin</button>}
      />

      {imported !== null && (
        <div className="mb-3 flex items-center gap-2 rounded-xl border border-ok-200 bg-ok-50 px-4 py-3 text-sm font-semibold text-ok-800 dark:border-ok-700/40 dark:bg-ok-700/15 dark:text-ok-200">
          <Check size={16} /> {imported} questions imported and added to the bank.
        </div>
      )}

      <div
        className="card mb-3 flex flex-col items-center justify-center gap-2 border-dashed px-6 py-10 text-center"
        onDragOver={e => e.preventDefault()}
        onDrop={e => { e.preventDefault(); addFiles(e.dataTransfer.files) }}
      >
        <div className="mb-1 flex h-12 w-12 items-center justify-center rounded-2xl bg-med-50 text-med-600 dark:bg-med-900/30"><Upload size={22} /></div>
        <p className="text-sm font-bold text-navy-900 dark:text-white">Drop files here</p>
        <p className="max-w-md text-xs text-navy-500 dark:text-navy-400">PDF with a text layer, .docx, .txt, .csv, or a photo/screenshot (read with OCR). Scanned PDFs need to be converted to images first.</p>
        <input ref={inputRef} type="file" multiple accept=".pdf,.docx,.txt,.md,.csv,.png,.jpg,.jpeg,.webp" className="hidden" onChange={e => addFiles(e.target.files)} />
        <button className="btn-primary mt-2 text-xs" onClick={() => inputRef.current?.click()} disabled={busy}>
          {busy ? <><Loader2 size={14} className="animate-spin" /> Reading…</> : <>Choose files</>}
        </button>
      </div>

      {files.length > 0 && (
        <div className="card mb-3 p-4">
          <h3 className="mb-2 text-sm font-extrabold text-navy-900 dark:text-white">Files</h3>
          <ul className="space-y-1.5">
            {files.map((f, i) => (
              <li key={i} className="flex items-center gap-2 text-xs">
                <FileText size={14} className="shrink-0 text-navy-400" />
                <span className="truncate font-semibold text-navy-700 dark:text-navy-200">{f.name}</span>
                <span className={`ml-auto shrink-0 rounded-full px-2 py-0.5 font-bold ${f.status === 'done' ? 'bg-ok-50 text-ok-700' : f.status === 'error' ? 'bg-bad-50 text-bad-700' : 'bg-navy-100 text-navy-500'}`}>
                  {f.status === 'reading' ? 'reading…' : f.status === 'done' ? f.message : f.status === 'error' ? 'error' : 'queued'}
                </span>
              </li>
            ))}
          </ul>
          {files.some(f => f.status === 'error') && (
            <p className="mt-2 flex items-start gap-1.5 text-[11px] text-bad-600"><AlertTriangle size={13} className="mt-0.5 shrink-0" /> {files.find(f => f.status === 'error')?.message}</p>
          )}
        </div>
      )}

      {all.length > 0 && (
        <>
          <div className="card mb-3 flex flex-wrap items-end gap-2 p-4">
            <div className="min-w-[140px] flex-1">
              <label className="label">Set chapter for all</label>
              <input className="input" list="chapter-list" placeholder="e.g. Endometriosis" value={bulkChapter} onChange={e => setBulkChapter(e.target.value)} />
              <datalist id="chapter-list">{chapters.map(c => <option key={c.name} value={c.name} />)}</datalist>
            </div>
            <div>
              <label className="label">Discipline</label>
              <select className="input" value={bulkArea} onChange={e => setBulkArea(e.target.value as Area)}>
                {AREAS.map(a => <option key={a} value={a}>{a}</option>)}
              </select>
            </div>
            <button className="btn-ghost text-xs" onClick={applyBulk} disabled={!bulkChapter.trim()}>Apply to all</button>
            <button className="btn-primary ml-auto text-xs" onClick={doImport} disabled={ready.length === 0}>
              <Check size={14} /> Import {ready.length} question{ready.length === 1 ? '' : 's'}
            </button>
          </div>

          {blocked > 0 && (
            <p className="mb-2 flex items-center gap-1.5 px-1 text-xs font-semibold text-amber-600">
              <AlertTriangle size={13} /> {blocked} question{blocked === 1 ? '' : 's'} cannot be imported until an answer is set.
            </p>
          )}

          <div className="space-y-2">
            {all.map((q, i) => {
              const ok = q.answer >= 0 && q.options.length >= 2
              const open = openIdx === q.tmpId
              return (
                <div key={q.tmpId} className={`card overflow-hidden ${ok ? '' : 'border-amber-200 dark:border-amber-700/40'}`}>
                  <button className="flex w-full items-start gap-3 px-4 py-3 text-left" onClick={() => setOpenIdx(open ? null : q.tmpId)}>
                    <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-navy-100 text-[11px] font-bold text-navy-600 dark:bg-navy-800 dark:text-navy-300">{i + 1}</span>
                    <span className="min-w-0 flex-1">
                      <span className="line-clamp-2 text-[13px] font-semibold text-navy-800 dark:text-navy-100">{q.stem}</span>
                      <span className="mt-1 flex flex-wrap items-center gap-1.5">
                        <span className="chip py-0.5 text-[10px]">{q.chapter}</span>
                        <span className={`chip py-0.5 text-[10px] ${q.answer >= 0 ? 'border-ok-200 text-ok-700' : 'border-amber-300 text-amber-700'}`}>
                          {q.answer >= 0 ? `Key ${String.fromCharCode(65 + q.answer)}` : 'No key'}
                        </span>
                        {q.duplicateOf && <span className="chip border-amber-300 py-0.5 text-[10px] text-amber-700">Dup of Q{q.duplicateOf}</span>}
                        {q.issues.filter(s => !s.includes('duplicate') && s !== 'No explanation').map(s => <span key={s} className="chip py-0.5 text-[10px]">{s}</span>)}
                      </span>
                    </span>
                    <ChevronDown size={16} className={`mt-1 shrink-0 text-navy-400 transition-transform ${open ? 'rotate-180' : ''}`} />
                  </button>

                  {open && (
                    <div className="space-y-3 border-t border-navy-100 px-4 py-3 dark:border-navy-800">
                      <div>
                        <label className="label">Question</label>
                        <textarea className="input min-h-[80px]" value={q.stem} onChange={e => update(q.tmpId, { stem: e.target.value })} />
                      </div>
                      <div className="space-y-1.5">
                        <label className="label">Options</label>
                        {q.options.map((o, oi) => (
                          <div key={oi} className="flex items-center gap-2">
                            <button
                              onClick={() => update(q.tmpId, { answer: oi })}
                              className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-md text-[11px] font-bold ${q.answer === oi ? 'bg-ok-500 text-white' : 'bg-navy-100 text-navy-600 dark:bg-navy-800 dark:text-navy-300'}`}
                              title="Mark as correct"
                            >
                              {String.fromCharCode(65 + oi)}
                            </button>
                            <input className="input py-1.5 text-xs" value={o} onChange={e => { const opts = q.options.slice(); opts[oi] = e.target.value; update(q.tmpId, { options: opts }) }} />
                            <button className="text-navy-300 hover:text-bad-500" onClick={() => update(q.tmpId, { options: q.options.filter((_, j) => j !== oi) })}><Trash2 size={14} /></button>
                          </div>
                        ))}
                        <button className="text-[11px] font-semibold text-med-600" onClick={() => update(q.tmpId, { options: [...q.options, ''] })}>+ Add option</button>
                      </div>
                      <div className="grid gap-2 sm:grid-cols-2">
                        <div>
                          <label className="label">Chapter</label>
                          <input className="input py-1.5 text-xs" list="chapter-list" value={q.chapter} onChange={e => update(q.tmpId, { chapter: e.target.value })} />
                        </div>
                        <div>
                          <label className="label">Discipline</label>
                          <select className="input py-1.5 text-xs" value={q.area} onChange={e => update(q.tmpId, { area: e.target.value as Area })}>
                            {AREAS.map(a => <option key={a} value={a}>{a}</option>)}
                          </select>
                        </div>
                      </div>
                      <div>
                        <label className="label">Explanation (optional — leave empty rather than invent)</label>
                        <textarea className="input min-h-[60px] text-xs" value={q.why} onChange={e => update(q.tmpId, { why: e.target.value })} />
                      </div>
                      <button className="text-[11px] font-semibold text-bad-600" onClick={() => remove(q.tmpId)}>Remove this question</button>
                    </div>
                  )}
                </div>
              )
            })}
          </div>
        </>
      )}
    </div>
  )
}

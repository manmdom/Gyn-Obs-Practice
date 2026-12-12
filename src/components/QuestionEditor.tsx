import React, { useState } from 'react'
import { Save, Trash2, X } from 'lucide-react'
import type { Question, Area, Kind } from '../lib/types'
import { AREAS, allChapters, isCustom } from '../lib/bank'
import { putCustom, putOverride, deleteCustom } from '../lib/db'
import { useStore } from '../lib/store'

export function QuestionEditor({ q, onClose }: { q: Question; onClose: () => void }) {
  const { reload } = useStore()
  const [draft, setDraft] = useState<Question>({ ...q, options: [...q.options], wrong: [...(q.wrong || [])] })
  const [saving, setSaving] = useState(false)
  const chapters = allChapters()

  const set = (patch: Partial<Question>) => setDraft(d => ({ ...d, ...patch }))

  const save = async () => {
    setSaving(true)
    if (isCustom(draft.id)) {
      await putCustom(draft)
    } else {
      await putOverride(draft.id, {
        stem: draft.stem, options: draft.options, answer: draft.answer, why: draft.why,
        wrong: draft.wrong, refs: draft.refs, hy: draft.hy, pearl: draft.pearl,
        chapter: draft.chapter, area: draft.area, kind: draft.kind, flag: draft.flag,
      })
    }
    await reload()
    setSaving(false)
    onClose()
  }

  const remove = async () => {
    if (!isCustom(draft.id)) return
    await deleteCustom(draft.id)
    await reload()
    onClose()
  }

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center overflow-auto bg-navy-950/50 p-4">
      <div className="card my-6 w-full max-w-2xl p-5">
        <div className="mb-4 flex items-center justify-between">
          <h3 className="text-base font-extrabold text-navy-900 dark:text-white">{isCustom(draft.id) ? 'Edit custom question' : `Edit question ${draft.id}`}</h3>
          <button className="rounded-lg p-1.5 text-navy-400 hover:bg-navy-100 dark:hover:bg-navy-800" onClick={onClose}><X size={18} /></button>
        </div>

        <div className="space-y-3">
          <div>
            <label className="label">Question</label>
            <textarea className="input min-h-[90px]" value={draft.stem} onChange={e => set({ stem: e.target.value })} />
          </div>

          <div className="grid gap-2 sm:grid-cols-3">
            <div>
              <label className="label">Discipline</label>
              <select className="input" value={draft.area} onChange={e => set({ area: e.target.value as Area })}>
                {AREAS.map(a => <option key={a} value={a}>{a}</option>)}
              </select>
            </div>
            <div>
              <label className="label">Chapter</label>
              <input className="input" list="ed-chapters" value={draft.chapter} onChange={e => set({ chapter: e.target.value })} />
              <datalist id="ed-chapters">{chapters.map(c => <option key={c.name} value={c.name} />)}</datalist>
            </div>
            <div>
              <label className="label">Type</label>
              <select className="input" value={draft.kind} onChange={e => set({ kind: e.target.value as Kind })}>
                <option value="MCQ">MCQ</option>
                <option value="EMQ">EMQ</option>
              </select>
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="label">Options — tap a letter to mark the correct answer</label>
            {draft.options.map((o, i) => (
              <div key={i} className="flex items-center gap-2">
                <button
                  onClick={() => set({ answer: i })}
                  className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-md text-[11px] font-bold ${draft.answer === i ? 'bg-ok-500 text-white' : 'bg-navy-100 text-navy-600 dark:bg-navy-800 dark:text-navy-300'}`}
                >
                  {String.fromCharCode(65 + i)}
                </button>
                <input className="input py-1.5 text-xs" value={o} onChange={e => { const opts = draft.options.slice(); opts[i] = e.target.value; set({ options: opts }) }} />
                <button className="text-navy-300 hover:text-bad-500" onClick={() => set({ options: draft.options.filter((_, j) => j !== i), answer: Math.min(draft.answer, draft.options.length - 2) })}><Trash2 size={14} /></button>
              </div>
            ))}
            <button className="text-[11px] font-semibold text-med-600" onClick={() => set({ options: [...draft.options, ''] })}>+ Add option</button>
          </div>

          <div>
            <label className="label">Explanation</label>
            <textarea className="input min-h-[80px] text-xs" value={draft.why} onChange={e => set({ why: e.target.value })} />
          </div>
          <div className="grid gap-2 sm:grid-cols-2">
            <div>
              <label className="label">High-yield</label>
              <textarea className="input min-h-[60px] text-xs" value={draft.hy} onChange={e => set({ hy: e.target.value })} />
            </div>
            <div>
              <label className="label">Clinical pearl</label>
              <textarea className="input min-h-[60px] text-xs" value={draft.pearl} onChange={e => set({ pearl: e.target.value })} />
            </div>
          </div>
          <div>
            <label className="label">References</label>
            <input className="input text-xs" value={draft.refs} onChange={e => set({ refs: e.target.value })} />
          </div>
        </div>

        <div className="mt-4 flex items-center gap-2">
          <button className="btn-primary" onClick={save} disabled={saving || !draft.stem.trim() || draft.options.length < 2}>
            <Save size={15} /> {saving ? 'Saving…' : 'Save'}
          </button>
          <button className="btn-ghost" onClick={onClose}>Cancel</button>
          {isCustom(draft.id) && <button className="btn-ghost ml-auto text-bad-600" onClick={remove}><Trash2 size={15} /> Delete</button>}
        </div>
      </div>
    </div>
  )
}

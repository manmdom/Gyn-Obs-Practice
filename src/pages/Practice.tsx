import React, { useEffect, useMemo, useState } from 'react'
import { Play, Shuffle } from 'lucide-react'
import { allQuestions, AREAS, chaptersOf, search } from '../lib/bank'
import { useStore } from '../lib/store'
import { latestMap } from '../lib/progress'
import { PageHeader, Segmented } from '../components/ui'
import { Solver } from '../components/Solver'
import { figureFor } from '../lib/media'
import { getMeta, setMeta } from '../lib/db'
import { ArrowRight } from 'lucide-react'

export function Practice({ params, go }: { params: Record<string, string>; go: (r: any, p?: any) => void }) {
  const { attempts } = useStore()
  const [area, setArea] = useState<string>(params.area || 'all')
  const [chapter, setChapter] = useState<string>(params.chapter || 'all')
  const [status, setStatus] = useState<string>(params.status || 'all')
  const [kind, setKind] = useState<string>(params.kind || 'all')
  const [preset, setPreset] = useState<string>(params.preset || 'all')
  const [count, setCount] = useState<string>(params.random || '20')
  const [order, setOrder] = useState<'curriculum' | 'shuffle'>('curriculum')
  const [started, setStarted] = useState<number[] | null>(null)
  const [sessionKey, setSessionKey] = useState(0)
  const [resume, setResume] = useState<any>(null)

  useEffect(() => {
    getMeta<any>('practice-session').then(s => {
      if (s && s.qids?.length && s.idx < s.qids.length) setResume(s)
    })
  }, [])

  const latest = useMemo(() => latestMap(attempts), [attempts])

  const poolIds = (): number[] => {
    let pool = allQuestions().filter(q => (area === 'all' || q.area === area) && (chapter === 'all' || q.chapter === chapter) && (kind === 'all' || q.kind === kind))
    if (preset === 'cases') pool = pool.filter(q => q.stem.length > 180 || /^Theme:/i.test(q.stem) || /year-old/i.test(q.stem))
    if (preset === 'images') pool = pool.filter(q => figureFor(q) !== null)
    if (status === 'unanswered') pool = pool.filter(q => !latest.has(q.id))
    if (status === 'wrong') pool = pool.filter(q => { const a = latest.get(q.id); return a && !a.correct })
    if (status === 'correct') pool = pool.filter(q => latest.get(q.id)?.correct)
    return pool.map(q => q.id)
  }

  const build = (): number[] => {
    let ids = poolIds()
    if (order === 'shuffle') {
      for (let i = ids.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1));[ids[i], ids[j]] = [ids[j], ids[i]] }
    }
    const n = parseInt(count, 10)
    if (!Number.isNaN(n) && n > 0) ids = ids.slice(0, n)
    return ids
  }

  if (started) {
    return (
      <Solver
        key={sessionKey}
        qids={started}
        mode="practice"
        title={chapter !== 'all' ? chapter : area !== 'all' ? area : 'Mixed practice'}
        persistKey="practice-session"
        onExit={() => { setStarted(null); go('dashboard') }}
        onRestart={() => { setSessionKey(k => k + 1); setStarted(build()) }}
      />
    )
  }

  const chapters = chaptersOf(area as any)

  return (
    <div>
      <PageHeader title="Practice mode" subtitle="Immediate feedback and full explanations" />
      {resume && (
        <div className="card mx-auto mb-3 flex max-w-2xl flex-wrap items-center gap-3 border-med-200 bg-med-50/60 p-4 dark:border-med-800 dark:bg-med-900/20">
          <div className="min-w-0 flex-1">
            <p className="text-sm font-bold text-navy-900 dark:text-white">Continue where you stopped</p>
            <p className="text-xs text-navy-500 dark:text-navy-400">{resume.title} — question {resume.idx + 1} of {resume.qids.length}</p>
          </div>
          <button className="btn-primary py-2 text-xs" onClick={() => { setStarted(resume.qids); setSessionKey(k => k + 1) }}>Resume <ArrowRight size={14} /></button>
          <button className="btn-ghost py-2 text-xs" onClick={() => { setMeta('practice-session', null); setResume(null) }}>Dismiss</button>
        </div>
      )}
      <div className="card mx-auto max-w-2xl p-5 sm:p-6">
        <div className="grid gap-4 sm:grid-cols-2">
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
          <div>
            <label className="label">Only show</label>
            <select className="input" value={status} onChange={e => setStatus(e.target.value)}>
              <option value="all">All questions</option>
              <option value="unanswered">Not answered yet</option>
              <option value="wrong">Answered wrong</option>
              <option value="correct">Answered right</option>
            </select>
          </div>
          <div>
            <label className="label">Questions in this session</label>
            <select className="input" value={count} onChange={e => setCount(e.target.value)}>
              <option value="10">10</option>
              <option value="20">20</option>
              <option value="30">30</option>
              <option value="50">50</option>
              <option value="0">All matching</option>
            </select>
          </div>
        </div>

        <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
          <Segmented
            value={preset}
            onChange={setPreset}
            options={[{ value: 'all', label: 'All' }, { value: 'cases', label: 'Clinical cases' }, { value: 'images', label: 'With images' }]}
          />
          <Segmented
            value={order}
            onChange={setOrder}
            options={[{ value: 'curriculum', label: 'In order' }, { value: 'shuffle', label: 'Shuffled' }]}
          />
          <button
            className="btn-primary px-6"
            onClick={() => { setStarted(build()); setSessionKey(k => k + 1) }}
          >
            <Play size={16} /> Start practising
          </button>
        </div>
        <p className="mt-3 text-xs text-navy-400">{poolIds().length} questions match your filters.</p>
      </div>
    </div>
  )
}

import React, { useEffect, useMemo, useState } from 'react'
import { RotateCcw, Bookmark, CircleHelp, Play, Brain } from 'lucide-react'
import { allQuestions } from '../lib/bank'
import { useStore } from '../lib/store'
import { latestMap } from '../lib/progress'
import { PageHeader, EmptyState } from '../components/ui'
import { Solver } from '../components/Solver'
import { allCards } from '../lib/srs'

type Bucket = 'due' | 'wrong' | 'unanswered' | 'bookmarked'

export function Review({ params, go }: { params: Record<string, string>; go: (r: any, p?: any) => void }) {
  const { attempts, bookmarks } = useStore()
  const latest = useMemo(() => latestMap(attempts), [attempts])
  const [bucket, setBucket] = useState<Bucket>((params.bucket as Bucket) || 'due')
  const [due, setDue] = useState<number[]>([])

  useEffect(() => { allCards().then(cs => setDue(cs.filter(c => c.due <= Date.now()).map(c => c.qid))) }, [])
  const [started, setStarted] = useState<number[] | null>(null)

  const lists = useMemo(() => ({
    due,
    wrong: allQuestions().filter(q => { const a = latest.get(q.id); return a && !a.correct }).map(q => q.id),
    unanswered: allQuestions().filter(q => !latest.has(q.id)).map(q => q.id),
    bookmarked: allQuestions().filter(q => bookmarks.has(q.id)).map(q => q.id),
  }), [latest, bookmarks, due])

  if (started) {
    return (
      <Solver
        qids={started}
        mode="review"
        title={bucket === 'due' ? 'Today’s review' : bucket === 'wrong' ? 'Reviewing wrong answers' : bucket === 'unanswered' ? 'Unanswered questions' : 'Bookmarked questions'}
        onExit={() => { setStarted(null); go('dashboard') }}
      />
    )
  }

  const tabs: { key: Bucket; label: string; icon: React.ReactNode; count: number }[] = [
    { key: 'due', label: 'Due today', icon: <Brain size={15} />, count: lists.due.length },
    { key: 'wrong', label: 'Wrong answers', icon: <RotateCcw size={15} />, count: lists.wrong.length },
    { key: 'unanswered', label: 'Not answered', icon: <CircleHelp size={15} />, count: lists.unanswered.length },
    { key: 'bookmarked', label: 'Bookmarked', icon: <Bookmark size={15} />, count: lists.bookmarked.length },
  ]
  const ids = lists[bucket]

  return (
    <div>
      <PageHeader title="Review mode" subtitle="Fix the gaps, then retake what you missed" />
      <div className="mb-4 grid gap-2 sm:grid-cols-4">
        {tabs.map(t => (
          <button
            key={t.key}
            onClick={() => setBucket(t.key)}
            className={`flex items-center gap-3 rounded-2xl border p-4 text-left transition-colors ${bucket === t.key ? 'border-navy-900 bg-navy-900 text-white dark:border-white dark:bg-white dark:text-navy-900' : 'card hover:bg-navy-50 dark:hover:bg-navy-800'}`}
          >
            <span className={bucket === t.key ? '' : 'text-navy-400'}>{t.icon}</span>
            <span className="flex-1 text-sm font-bold">{t.label}</span>
            <span className={`text-lg font-extrabold ${bucket === t.key ? '' : 'text-navy-900 dark:text-white'}`}>{t.count}</span>
          </button>
        ))}
      </div>

      {ids.length === 0 ? (
        <EmptyState
          title={bucket === 'due' ? 'Nothing due today' : bucket === 'wrong' ? 'No wrong answers to review' : bucket === 'unanswered' ? 'You have answered everything' : 'No bookmarks yet'}
          body={bucket === 'due' ? 'The spaced-repetition scheduler has nothing waiting. Practise or flip some flashcards and cards will come back here on schedule.' : bucket === 'wrong' ? 'Every question you answered is currently correct. Nice.' : bucket === 'unanswered' ? 'The whole bank is covered. Try an exam to keep it sharp.' : 'Tap the bookmark icon on any question to save it here.'}
          action={<button className="btn-primary" onClick={() => go('practice')}>Start practising</button>}
        />
      ) : (
        <div className="card p-5">
          <p className="text-sm text-navy-600 dark:text-navy-300">
            {ids.length} question{ids.length === 1 ? '' : 's'} ready to work through. You will see the explanation after each answer.
          </p>
          <button className="btn-primary mt-4 w-full py-3 sm:w-auto sm:px-8" onClick={() => setStarted(ids)}>
            <Play size={16} /> Retake {ids.length} question{ids.length === 1 ? '' : 's'}
          </button>
        </div>
      )}
    </div>
  )
}

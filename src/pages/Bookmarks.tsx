import React, { useState } from 'react'
import { Play } from 'lucide-react'
import { allQuestions } from '../lib/bank'
import { useStore } from '../lib/store'
import { PageHeader, EmptyState } from '../components/ui'
import { Solver } from '../components/Solver'

export function Bookmarks({ go }: { go: (r: any, p?: any) => void }) {
  const { bookmarks } = useStore()
  const [started, setStarted] = useState<number[] | null>(null)
  const ids = allQuestions().filter(q => bookmarks.has(q.id)).map(q => q.id)

  if (started) return <Solver qids={started} mode="review" title="Bookmarked questions" onExit={() => { setStarted(null); go('bookmarks') }} />

  return (
    <div>
      <PageHeader title="Bookmarks" subtitle={`${ids.length} saved question${ids.length === 1 ? '' : 's'}`} />
      {ids.length === 0 ? (
        <EmptyState title="Nothing saved yet" body="Tap the bookmark icon on any question to keep it here." action={<button className="btn-primary" onClick={() => go('bank')}>Browse the bank</button>} />
      ) : (
        <div className="card p-5">
          <p className="text-sm text-navy-600 dark:text-navy-300">Work through everything you saved for revision.</p>
          <button className="btn-primary mt-4" onClick={() => setStarted(ids)}><Play size={16} /> Practise bookmarks</button>
        </div>
      )}
    </div>
  )
}

import React, { useCallback, useEffect, useState } from 'react'
import { StoreProvider, useStore } from './lib/store'
import { Shell, type RouteName } from './components/Shell'
import { Dashboard } from './pages/Dashboard'
import { Bank } from './pages/Bank'
import { Practice } from './pages/Practice'
import { Exam } from './pages/Exam'
import { Review } from './pages/Review'
import { Bookmarks } from './pages/Bookmarks'
import { Admin } from './pages/Admin'
import { ImportPage } from './pages/Import'
import { Flashcards } from './pages/Flashcards'
import { Challenge } from './pages/Challenge'
import { Tutor } from './pages/Tutor'

function parseHash(): { route: RouteName; params: Record<string, string> } {
  const raw = window.location.hash.replace(/^#\/?/, '')
  const [path, qs] = raw.split('?')
  const params: Record<string, string> = {}
  if (qs) new URLSearchParams(qs).forEach((v, k) => { params[k] = v })
  const route = (path || 'dashboard') as RouteName
  return { route, params }
}

function Inner() {
  const { ready } = useStore()
  const [state, setState] = useState(parseHash())

  useEffect(() => {
    const onHash = () => setState(parseHash())
    window.addEventListener('hashchange', onHash)
    return () => window.removeEventListener('hashchange', onHash)
  }, [])

  const go = useCallback((route: RouteName, params?: Record<string, string>) => {
    const qs = params && Object.keys(params).length ? `?${new URLSearchParams(params).toString()}` : ''
    window.location.hash = `#/${route}${qs}`
    window.scrollTo({ top: 0 })
  }, [])

  if (!ready) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <div className="text-center">
          <div className="mx-auto mb-3 h-10 w-10 animate-spin rounded-full border-[3px] border-navy-200 border-t-med-500" />
          <p className="text-sm font-semibold text-navy-400">Loading your practice…</p>
        </div>
      </div>
    )
  }

  const { route, params } = state

  return (
    <Shell route={route} go={go}>
      {route === 'dashboard' && <Dashboard go={go} />}
      {route === 'bank' && <Bank go={go} />}
      {route === 'practice' && <Practice key={JSON.stringify(params)} params={params} go={go} />}
      {route === 'exam' && <Exam go={go} />}
      {route === 'review' && <Review key={JSON.stringify(params)} params={params} go={go} />}
      {route === 'flashcards' && <Flashcards key={JSON.stringify(params)} params={params} go={go} />}
      {route === 'challenge' && <Challenge go={go} />}
      {route === 'tutor' && <Tutor go={go} />}
      {route === 'bookmarks' && <Bookmarks go={go} />}
      {route === 'admin' && <Admin go={go} />}
      {route === 'import' && <ImportPage go={go} />}
    </Shell>
  )
}

export default function App() {
  return (
    <StoreProvider>
      <Inner />
    </StoreProvider>
  )
}

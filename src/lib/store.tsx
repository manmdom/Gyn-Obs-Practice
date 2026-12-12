import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import * as dbx from './db'
import { setCustom } from './bank'
import * as srs from './srs'
import { computeStats, latestMap, type Stats } from './progress'
import type { Attempt, Bookmark, Note, Report } from './types'

interface Store {
  ready: boolean
  attempts: Attempt[]
  bookmarks: Set<number>
  notes: Map<number, string>
  reports: Report[]
  latest: Map<number, Attempt>
  stats: Stats
  theme: 'light' | 'dark'
  due: number
  bumpDue: () => void
  addAttempt: (a: Omit<Attempt, 'id'>) => Promise<void>
  toggleBookmark: (qid: number) => Promise<void>
  saveNote: (qid: number, text: string) => Promise<void>
  addReport: (r: Omit<Report, 'id'>) => Promise<void>
  setTheme: (t: 'light' | 'dark') => void
  reload: () => Promise<void>
}

const Ctx = createContext<Store | null>(null)

export function StoreProvider({ children }: { children: React.ReactNode }) {
  const [ready, setReady] = useState(false)
  const [attempts, setAttempts] = useState<Attempt[]>([])
  const [bookmarks, setBookmarks] = useState<Set<number>>(new Set())
  const [notes, setNotes] = useState<Map<number, string>>(new Map())
  const [reports, setReports] = useState<Report[]>([])
  const [theme, setThemeState] = useState<'light' | 'dark'>('light')
  const [dueTick, setDueTick] = useState(0)
  const [due, setDue] = useState(0)

  const reload = useCallback(async () => {
    const [a, b, n, r, custom, overrides] = await Promise.all([
      dbx.allAttempts(), dbx.allBookmarks(), dbx.allNotes(), dbx.allReports(), dbx.allCustom(), dbx.allOverrides(),
    ])
    setCustom(custom, overrides)
    setAttempts(a.sort((x, y) => x.ts - y.ts))
    setBookmarks(new Set(b.map(x => x.qid)))
    setNotes(new Map(n.map(x => [x.qid, x.text])))
    setReports(r)
  }, [])

  useEffect(() => {
    ;(async () => {
      const t = await dbx.getMeta<'light' | 'dark'>('theme')
      if (t) setThemeState(t)
      await reload()
      setDue((await srs.dueCards()).length)
      setReady(true)
    })()
  }, [reload])

  useEffect(() => {
    document.documentElement.classList.toggle('dark', theme === 'dark')
    document.documentElement.style.colorScheme = theme
  }, [theme])

  const setTheme = useCallback((t: 'light' | 'dark') => {
    setThemeState(t)
    dbx.setMeta('theme', t)
  }, [])

  const addAttempt = useCallback(async (a: Omit<Attempt, 'id'>) => {
    await dbx.recordAttempt(a)
    setAttempts(prev => [...prev, { ...a }])
    // feed the spaced-repetition scheduler
    try { await srs.review(a.qid, a.correct ? 'good' : 'again') } catch { /* non-blocking */ }
    setDueTick(t => t + 1)
  }, [])

  const toggleBookmark = useCallback(async (qid: number) => {
    const on = await dbx.toggleBookmark(qid)
    setBookmarks(prev => {
      const next = new Set(prev)
      if (on) next.add(qid); else next.delete(qid)
      return next
    })
  }, [])

  const saveNote = useCallback(async (qid: number, text: string) => {
    await dbx.setNote(qid, text)
    setNotes(prev => {
      const next = new Map(prev)
      if (text.trim()) next.set(qid, text); else next.delete(qid)
      return next
    })
  }, [])

  const addReport = useCallback(async (r: Omit<Report, 'id'>) => {
    const id = await dbx.addReport(r)
    setReports(prev => [...prev, { ...r, id }])
  }, [])

  useEffect(() => { srs.dueCards().then(c => setDue(c.length)) }, [dueTick])

  const stats = useMemo(() => computeStats(attempts), [attempts])
  const latest = useMemo(() => latestMap(attempts), [attempts])

  const value: Store = {
    ready, attempts, bookmarks, notes, reports, latest, stats, theme, due,
    bumpDue: () => setDueTick(t => t + 1),
    addAttempt, toggleBookmark, saveNote, addReport, setTheme, reload,
  }
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>
}

export function useStore(): Store {
  const v = useContext(Ctx)
  if (!v) throw new Error('useStore outside provider')
  return v
}

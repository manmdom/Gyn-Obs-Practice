import { allQuestions, getQuestion, chapterKey } from './bank'
import type { Attempt, Question } from './types'

export interface ChapterStat {
  area: string
  chapter: string
  total: number
  attempted: number
  correct: number
  accuracy: number
}

export interface Stats {
  total: number
  attempted: number
  correct: number
  incorrect: number
  unanswered: number
  accuracy: number
  progressPct: number
  perChapter: ChapterStat[]
  weakest: ChapterStat[]
  daily: { day: string; count: number; correct: number }[]
  last7: { count: number; correct: number }
  streak: number
  timeMs: number
}

const dayKey = (ts: number) => {
  const d = new Date(ts)
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

export function computeStats(attempts: Attempt[]): Stats {
  const total = allQuestions().length
  const latest = new Map<number, Attempt>()
  for (const a of attempts) {
    const cur = latest.get(a.qid)
    if (!cur || a.ts > cur.ts) latest.set(a.qid, a)
  }
  let correct = 0
  for (const a of latest.values()) if (a.correct) correct++
  const attempted = latest.size
  const incorrect = attempted - correct

  const perChapterMap = new Map<string, ChapterStat>()
  for (const q of allQuestions()) {
    const k = chapterKey(q)
    let s = perChapterMap.get(k)
    if (!s) { s = { area: q.area, chapter: q.chapter, total: 0, attempted: 0, correct: 0, accuracy: 0 }; perChapterMap.set(k, s) }
    s.total++
    const a = latest.get(q.id)
    if (a) { s.attempted++; if (a.correct) s.correct++ }
  }
  const perChapter = [...perChapterMap.values()].map(s => ({ ...s, accuracy: s.attempted ? s.correct / s.attempted : 0 }))
  const weakest = perChapter
    .filter(s => s.attempted >= 3)
    .sort((a, b) => a.accuracy - b.accuracy || b.attempted - a.attempted)
    .slice(0, 6)

  const days = new Map<string, { count: number; correct: number }>()
  const now = Date.now()
  for (let i = 13; i >= 0; i--) {
    const d = new Date(now - i * 86400000)
    days.set(dayKey(d.getTime()), { count: 0, correct: 0 })
  }
  let weekCount = 0, weekCorrect = 0
  const weekStart = now - 7 * 86400000
  for (const a of attempts) {
    const k = dayKey(a.ts)
    const d = days.get(k)
    if (d) { d.count++; if (a.correct) d.correct++ }
    if (a.ts >= weekStart) { weekCount++; if (a.correct) weekCorrect++ }
  }
  const daily = [...days.entries()].map(([day, v]) => ({ day, ...v }))

  // streak: consecutive days with at least one attempt, counting back from today
  const active = new Set(attempts.map(a => dayKey(a.ts)))
  let streak = 0
  for (let i = 0; i < 400; i++) {
    const k = dayKey(now - i * 86400000)
    if (active.has(k)) streak++
    else if (i > 0) break
  }

  return {
    total, attempted, correct, incorrect,
    unanswered: total - attempted,
    accuracy: attempted ? correct / attempted : 0,
    progressPct: total ? attempted / total : 0,
    perChapter, weakest, daily,
    last7: { count: weekCount, correct: weekCorrect },
    streak,
    timeMs: attempts.reduce((s, a) => s + (a.ms || 0), 0),
  }
}

export function statusOf(q: Question, latest: Map<number, Attempt>): 'correct' | 'incorrect' | 'unanswered' {
  const a = latest.get(q.id)
  if (!a) return 'unanswered'
  return a.correct ? 'correct' : 'incorrect'
}

export function latestMap(attempts: Attempt[]): Map<number, Attempt> {
  const m = new Map<number, Attempt>()
  for (const a of attempts) {
    const cur = m.get(a.qid)
    if (!cur || a.ts > cur.ts) m.set(a.qid, a)
  }
  return m
}


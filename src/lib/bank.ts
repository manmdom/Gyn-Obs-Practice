import raw from '../data/questions.json'
import type { Question, Area, Kind } from './types'

export const QUESTIONS: Question[] = raw as unknown as Question[]

export const byId = new Map<number, Question>(QUESTIONS.map(q => [q.id, q]))

export const AREAS: Area[] = ['Obstetrics', 'Gynecology']
export const KINDS: Kind[] = ['MCQ', 'EMQ']

export interface ChapterInfo {
  name: string
  area: Area
  count: number
  kinds: Kind[]
}

export const CHAPTERS: ChapterInfo[] = (() => {
  const map = new Map<string, ChapterInfo>()
  for (const q of QUESTIONS) {
    const key = `${q.area}::${q.chapter}`
    let c = map.get(key)
    if (!c) { c = { name: q.chapter, area: q.area, count: 0, kinds: [] }; map.set(key, c) }
    c.count++
    if (!c.kinds.includes(q.kind)) c.kinds.push(q.kind)
  }
  return [...map.values()].sort((a, b) => a.area.localeCompare(b.area) || a.name.localeCompare(b.name))
})()

export const chapterKey = (q: Question) => `${q.area}::${q.chapter}`

export const chapterCounts = new Map<string, number>(CHAPTERS.map(c => [`${c.area}::${c.name}`, c.count]))

export function chaptersOf(area: Area | 'all'): ChapterInfo[] {
  return area === 'all' ? CHAPTERS : CHAPTERS.filter(c => c.area === area)
}

export function search(q: Question, term: string): boolean {
  const t = term.trim().toLowerCase()
  if (!t) return true
  return (
    q.stem.toLowerCase().includes(t) ||
    q.chapter.toLowerCase().includes(t) ||
    q.options.some(o => o.toLowerCase().includes(t)) ||
    (q.hy || '').toLowerCase().includes(t)
  )
}

export function shuffle<T>(arr: T[]): T[] {
  const a = arr.slice()
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[a[i], a[j]] = [a[j], a[i]]
  }
  return a
}

export const LETTERS = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H']

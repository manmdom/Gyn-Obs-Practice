import raw from '../data/questions.json'
import type { Question, Area, Kind } from './types'

const BASE: Question[] = raw as unknown as Question[]

let ALL: Question[] = BASE.slice()
let INDEX = new Map<number, Question>(ALL.map(q => [q.id, q]))

export function allQuestions(): Question[] { return ALL }
export function getQuestion(id: number): Question | undefined { return INDEX.get(id) }
export function baseQuestions(): Question[] { return BASE }
export function isCustom(id: number): boolean { return id >= 100000 }

export function setCustom(custom: Question[], overrides: Record<string, Partial<Question>>) {
  const merged = BASE.map(q => (overrides[q.id] ? { ...q, ...overrides[q.id] } : q))
  ALL = [...merged, ...custom]
  INDEX = new Map(ALL.map(q => [q.id, q]))
}

export const AREAS: Area[] = ['Obstetrics', 'Gynecology']
export const KINDS: Kind[] = ['MCQ', 'EMQ']

export interface ChapterInfo { name: string; area: Area; count: number; kinds: Kind[] }

export function allChapters(): ChapterInfo[] {
  const map = new Map<string, ChapterInfo>()
  for (const q of ALL) {
    const key = `${q.area}::${q.chapter}`
    let c = map.get(key)
    if (!c) { c = { name: q.chapter, area: q.area, count: 0, kinds: [] }; map.set(key, c) }
    c.count++
    if (!c.kinds.includes(q.kind)) c.kinds.push(q.kind)
  }
  return [...map.values()].sort((a, b) => a.area.localeCompare(b.area) || a.name.localeCompare(b.name))
}

export function chaptersOf(area: Area | 'all'): ChapterInfo[] {
  const all = allChapters()
  return area === 'all' ? all : all.filter(c => c.area === area)
}

export const chapterKey = (q: Question) => `${q.area}::${q.chapter}`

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

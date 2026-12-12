export type Area = 'Obstetrics' | 'Gynecology'
export type Kind = 'MCQ' | 'EMQ'
export type Mode = 'practice' | 'exam' | 'review'

export interface Question {
  id: number
  area: Area
  kind: Kind
  chapter: string
  stem: string
  options: string[]
  answer: number
  why: string
  wrong: (string | null)[]
  refs: string
  hy: string
  pearl: string
  flag?: string
  orig?: string
}

export interface Attempt {
  id?: number
  qid: number
  ts: number
  choice: number
  correct: boolean
  ms: number
  mode: Mode
  sessionId?: number
}

export interface Bookmark { qid: number; ts: number }
export interface Note { qid: number; text: string; ts: number }

export interface Report {
  id?: number
  qid: number
  kind: 'question' | 'explanation'
  text: string
  ts: number
  status: 'open' | 'resolved'
}

export interface ExamSession {
  id?: number
  startedAt: number
  endedAt?: number
  limitSec: number
  qids: number[]
  answers: Record<number, number>
  flags: number[]
  finished: boolean
  elapsedMs?: number
}

export interface Figure {
  src: string
  title?: string
  credit?: string
  licence?: string
  url?: string
  alt?: string
  caption?: string
  ai?: boolean
}
export interface Video { src: string; title: string; credit: string; licence: string; url: string }

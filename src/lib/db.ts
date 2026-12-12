import { openDB, type IDBPDatabase } from 'idb'
import type { Attempt, Bookmark, Note, Report, ExamSession, Question } from './types'

const DB_NAME = 'gyn-obs-practice'
const DB_VERSION = 4

let dbp: Promise<IDBPDatabase> | null = null

export function db(): Promise<IDBPDatabase> {
  if (!dbp) {
    dbp = openDB(DB_NAME, DB_VERSION, {
      upgrade(d) {
        if (!d.objectStoreNames.contains('attempts')) {
          const s = d.createObjectStore('attempts', { keyPath: 'id', autoIncrement: true })
          s.createIndex('qid', 'qid')
          s.createIndex('ts', 'ts')
        }
        if (!d.objectStoreNames.contains('bookmarks')) d.createObjectStore('bookmarks', { keyPath: 'qid' })
        if (!d.objectStoreNames.contains('notes')) d.createObjectStore('notes', { keyPath: 'qid' })
        if (!d.objectStoreNames.contains('reports')) {
          const s = d.createObjectStore('reports', { keyPath: 'id', autoIncrement: true })
          s.createIndex('status', 'status')
        }
        if (!d.objectStoreNames.contains('exams')) d.createObjectStore('exams', { keyPath: 'id', autoIncrement: true })
        if (!d.objectStoreNames.contains('meta')) d.createObjectStore('meta', { keyPath: 'k' })
        if (!d.objectStoreNames.contains('custom')) d.createObjectStore('custom', { keyPath: 'id' })
        if (!d.objectStoreNames.contains('overrides')) d.createObjectStore('overrides', { keyPath: 'id' })
        if (!d.objectStoreNames.contains('chats')) {
          const s = d.createObjectStore('chats', { keyPath: 'id', autoIncrement: true })
          s.createIndex('qid', 'qid')
        }
        if (!d.objectStoreNames.contains('srs')) {
          const s = d.createObjectStore('srs', { keyPath: 'qid' })
          s.createIndex('due', 'due')
        }
      },
    })
  }
  return dbp
}

export async function recordAttempt(a: Omit<Attempt, 'id'>): Promise<number> {
  return (await db()).add('attempts', a) as unknown as number
}
export async function allAttempts(): Promise<Attempt[]> {
  return (await db()).getAll('attempts') as Promise<Attempt[]>
}

export async function allBookmarks(): Promise<Bookmark[]> {
  return (await db()).getAll('bookmarks') as Promise<Bookmark[]>
}
export async function toggleBookmark(qid: number): Promise<boolean> {
  const d = await db()
  const has = await d.get('bookmarks', qid)
  if (has) { await d.delete('bookmarks', qid); return false }
  await d.put('bookmarks', { qid, ts: Date.now() }); return true
}

export async function allNotes(): Promise<Note[]> {
  return (await db()).getAll('notes') as Promise<Note[]>
}
export async function setNote(qid: number, text: string): Promise<void> {
  const d = await db()
  if (!text.trim()) { await d.delete('notes', qid); return }
  await d.put('notes', { qid, text, ts: Date.now() })
}

export async function addReport(r: Omit<Report, 'id'>): Promise<number> {
  return (await db()).add('reports', r) as unknown as number
}
export async function allReports(): Promise<Report[]> {
  return (await db()).getAll('reports') as Promise<Report[]>
}
export async function resolveReport(id: number): Promise<void> {
  const d = await db()
  const r = await d.get('reports', id)
  if (r) { r.status = 'resolved'; await d.put('reports', r) }
}

export async function saveExam(e: ExamSession): Promise<number> {
  const d = await db()
  const id = await d.put('exams', e)
  return id as unknown as number
}
export async function getExam(id: number): Promise<ExamSession | undefined> {
  return (await db()).get('exams', id) as Promise<ExamSession | undefined>
}
export async function allExams(): Promise<ExamSession[]> {
  return (await db()).getAll('exams') as Promise<ExamSession[]>
}
export async function unfinishedExam(): Promise<ExamSession | undefined> {
  const list = (await allExams()).filter(e => !e.finished)
  return list.sort((a, b) => b.startedAt - a.startedAt)[0]
}

export async function getMeta<T>(k: string): Promise<T | undefined> {
  const r = await (await db()).get('meta', k)
  return r?.v as T | undefined
}
export async function setMeta(k: string, v: unknown): Promise<void> {
  await (await db()).put('meta', { k, v })
}


/* ---------- custom questions & overrides ---------- */

export async function allCustom(): Promise<Question[]> {
  return (await db()).getAll('custom') as Promise<Question[]>
}
export async function putCustom(q: Question): Promise<void> {
  await (await db()).put('custom', q)
}
export async function deleteCustom(id: number): Promise<void> {
  await (await db()).delete('custom', id)
}
export async function allOverrides(): Promise<Record<string, Partial<Question>>> {
  const rows = (await (await db()).getAll('overrides')) as { id: number; patch: Partial<Question> }[]
  const out: Record<string, Partial<Question>> = {}
  for (const r of rows) out[r.id] = r.patch
  return out
}
export async function putOverride(id: number, patch: Partial<Question>): Promise<void> {
  await (await db()).put('overrides', { id, patch })
}
export async function nextCustomId(): Promise<number> {
  const rows = await allCustom()
  const max = rows.reduce((m, q) => Math.max(m, q.id), 100000)
  return Math.max(100001, max + 1)
}

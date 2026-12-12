import { db } from './db'

export interface Card {
  qid: number
  ease: number      // 1.3 .. 2.8
  interval: number  // days
  due: number       // timestamp
  reps: number
  lapses: number
}

const DAY = 86400000

export async function getCard(qid: number): Promise<Card | undefined> {
  return (await db()).get('srs', qid) as Promise<Card | undefined>
}

export async function allCards(): Promise<Card[]> {
  return (await db()).getAll('srs') as Promise<Card[]>
}

export async function review(qid: number, grade: 'again' | 'hard' | 'good' | 'easy'): Promise<Card> {
  const d = await db()
  const cur: Card = (await d.get('srs', qid)) || { qid, ease: 2.5, interval: 0, due: Date.now(), reps: 0, lapses: 0 }
  let { ease, interval, reps, lapses } = cur
  if (grade === 'again') {
    ease = Math.max(1.3, ease - 0.2); interval = 0; lapses++
  } else if (grade === 'hard') {
    ease = Math.max(1.3, ease - 0.15); interval = Math.max(1, Math.round((interval || 1) * 1.2))
  } else if (grade === 'good') {
    interval = interval === 0 ? 1 : Math.round(interval * ease)
  } else {
    ease = Math.min(2.8, ease + 0.15); interval = interval === 0 ? 3 : Math.round(interval * ease * 1.3)
  }
  reps++
  interval = Math.min(interval, 180)
  const next: Card = { qid, ease, interval, reps, lapses, due: Date.now() + (grade === 'again' ? 10 * 60000 : interval * DAY) }
  await d.put('srs', next)
  return next
}

export async function dueCards(now = Date.now()): Promise<Card[]> {
  const cards = await allCards()
  return cards.filter(c => c.due <= now).sort((a, b) => a.due - b.due)
}

export async function dueCount(now = Date.now()): Promise<number> {
  return (await dueCards(now)).length
}

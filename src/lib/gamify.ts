import type { Attempt } from './types'

export const XP_CORRECT = 10
export const XP_WRONG = 3
export const XP_DAILY_GOAL = 50

export interface Level { n: number; name: string; min: number; next: number }

const LEVELS = [
  { name: 'Student', min: 0 },
  { name: 'Intern', min: 250 },
  { name: 'Resident', min: 750 },
  { name: 'Registrar', min: 1500 },
  { name: 'Senior Registrar', min: 3000 },
  { name: 'Consultant', min: 6000 },
]

export function xpOf(attempts: Attempt[]): number {
  return attempts.reduce((s, a) => s + (a.correct ? XP_CORRECT : XP_WRONG), 0)
}

export function levelOf(xp: number): Level {
  let idx = 0
  for (let i = 0; i < LEVELS.length; i++) if (xp >= LEVELS[i].min) idx = i
  const cur = LEVELS[idx]
  const nxt = LEVELS[idx + 1]
  return { n: idx + 1, name: cur.name, min: cur.min, next: nxt ? nxt.min : cur.min }
}

export function levelProgress(xp: number): number {
  const l = levelOf(xp)
  if (l.next <= l.min) return 1
  return Math.max(0, Math.min(1, (xp - l.min) / (l.next - l.min)))
}

const dayKey = (ts: number) => {
  const d = new Date(ts)
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

export function todayCount(attempts: Attempt[]): number {
  const k = dayKey(Date.now())
  return attempts.filter(a => dayKey(a.ts) === k).length
}

export interface Badge {
  id: string
  name: string
  desc: string
  icon: string
  earned: boolean
  progress: number // 0..1
  value: number
  target: number
}

export function badges(attempts: Attempt[], stats: { attempted: number; correct: number; streak: number; accuracy: number }, extra: { exams: number; perfectChapters: number }): Badge[] {
  const xp = xpOf(attempts)
  const mk = (id: string, name: string, desc: string, icon: string, value: number, target: number): Badge => ({
    id, name, desc, icon, value, target,
    earned: value >= target,
    progress: target ? Math.max(0, Math.min(1, value / target)) : 0,
  })
  return [
    mk('first', 'First step', 'Answer your first question', '🌱', stats.attempted, 1),
    mk('q25', 'Warmed up', 'Answer 25 questions', '🔥', stats.attempted, 25),
    mk('q100', 'Century', 'Answer 100 questions', '💯', stats.attempted, 100),
    mk('q300', 'Whole bank', 'Answer every question at least once', '🏛️', stats.attempted, 302),
    mk('c50', 'Fifty right', 'Get 50 correct answers', '✅', stats.correct, 50),
    mk('acc80', 'Sharp', 'Reach 80% accuracy over 50+ answers', '🎯', stats.attempted >= 50 ? Math.round(stats.accuracy * 100) : 0, 80),
    mk('streak3', 'Three in a row', 'Study 3 days in a row', '📅', stats.streak, 3),
    mk('streak7', 'Full week', 'Study 7 days in a row', '🗓️', stats.streak, 7),
    mk('xp500', '500 XP', 'Earn 500 XP', '⚡', xp, 500),
    mk('exam1', 'Exam ready', 'Finish a timed exam', '⏱️', extra.exams, 1),
    mk('exam5', 'Exam hardened', 'Finish 5 timed exams', '🛡️', extra.exams, 5),
    mk('chapter', 'Topic mastered', 'Reach 100% in a chapter (5+ questions)', '🏅', extra.perfectChapters, 1),
  ]
}

export { dayKey }

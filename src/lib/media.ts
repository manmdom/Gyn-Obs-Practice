import media from '../data/media.json'
import rules from '../data/rules.json'
import type { Question, Figure, Video } from './types'

type MediaJson = {
  figs: Record<string, any>
  ai: Record<string, string>
  special: Record<string, any>
  videos: Video[]
}
const M = media as unknown as MediaJson
const RULES = rules as unknown as { chapters: string[]; vids: string[] }[]

export function figureFor(q: Question): Figure | null {
  const sp = M.special?.[String(q.id)]
  if (sp) return sp as Figure
  const ai = M.ai?.[String(q.id)]
  if (ai) {
    return {
      src: ai,
      alt: 'AI-generated illustration related to this question',
      caption: 'AI-generated illustration, may be simplified.',
      ai: true,
    }
  }
  const c = M.figs?.[String(q.id)]
  if (!c) return null
  return {
    src: c.src,
    alt: `Illustration related to this question: ${c.title || ''}`,
    caption: 'Illustration related to the topic of this question.',
    credit: c.credit,
    licence: c.licence,
    url: c.url,
  }
}

export function videosFor(q: Question): Video[] {
  const ch = q.orig || q.chapter
  const text = `${q.stem} ${(q.options || []).join(' ')}`
  const out: Video[] = []
  const vids = M.videos || []
  const add = (v?: Video) => { if (v && !out.includes(v)) out.push(v) }
  for (const r of RULES) {
    if (r.chapters.includes(ch)) r.vids.forEach(t => add(vids.find(x => x.title === t)))
  }
  if (ch === 'Ovarian cancer' || ch === 'Ovarian tumours' || (ch === 'Gynaecological oncology' && /ovar/i.test(text))) {
    vids.forEach(v => { if (/ovarian cancer/i.test(v.title)) add(v) })
  }
  if (/candid|thrush|curdy/i.test(text)) add(vids.find(v => v.title === 'Candidal infections'))
  if (/syphilis|treponema/i.test(text)) add(vids.find(v => v.title === 'Syphilis'))
  return out
}

const GENERIC_WRONG = /^(Incorrect for this question\.|Does not fit the features described\.)$/
export function optionWhy(q: Question, i: number): string | null {
  if (i === q.answer) return null
  const w = (q.wrong || [])[i]
  if (!w) return null
  const s = String(w).trim()
  if (!s || GENERIC_WRONG.test(s)) return null
  return s
}

export const isUnverified = (q: Question) => !!q.flag && /ANSWER NOT FROM KEY/.test(q.flag)

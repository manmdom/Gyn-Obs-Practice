import type { Question, Area, Kind } from './types'

export interface ParsedQuestion {
  tmpId: string
  stem: string
  options: string[]
  answer: number // -1 when not found
  why: string
  refs: string
  hy: string
  pearl: string
  chapter: string
  area: Area
  kind: Kind
  issues: string[]
  duplicateOf?: number
  sourceFile: string
  page?: number
}

export interface ParsedFile {
  name: string
  size: number
  status: 'pending' | 'reading' | 'done' | 'error'
  method: string
  message?: string
  questions: ParsedQuestion[]
}

const clean = (s: string) => s.replace(/\r/g, '').replace(/[ \t]+/g, ' ').trim()
const norm = (s: string) => s.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim()

/* ---------------- text extraction ---------------- */

async function readPdf(file: File): Promise<{ text: string; method: string }> {
  const pdfjs = await import('pdfjs-dist')
  const workerSrc = (await import('pdfjs-dist/build/pdf.worker.min.mjs?url')).default
  pdfjs.GlobalWorkerOptions.workerSrc = workerSrc
  const buf = await file.arrayBuffer()
  const doc = await pdfjs.getDocument({ data: buf }).promise
  let out = ''
  let textPages = 0
  for (let i = 1; i <= doc.numPages; i++) {
    const page = await doc.getPage(i)
    const content = await page.getTextContent()
    const txt = content.items.map((it: any) => it.str).join(' ')
    if (txt.trim().length > 20) textPages++
    out += `\n\n[page ${i}]\n` + txt
  }
  if (textPages === 0) {
    return { text: out, method: 'pdf-scan' }
  }
  return { text: out, method: 'pdf-text' }
}

async function readDocx(file: File): Promise<{ text: string; method: string }> {
  const mammoth = await import('mammoth')
  const buf = await file.arrayBuffer()
  const res = await mammoth.extractRawText({ arrayBuffer: buf })
  return { text: res.value, method: 'docx' }
}

async function readOcr(file: File, onProgress?: (p: number) => void): Promise<{ text: string; method: string }> {
  const Tesseract = await import('tesseract.js')
  const url = URL.createObjectURL(file)
  try {
    const res = await Tesseract.recognize(url, 'eng', {
      logger: (m: any) => { if (m.status === 'recognizing text' && onProgress) onProgress(m.progress) },
    })
    return { text: res.data.text, method: 'ocr' }
  } finally {
    URL.revokeObjectURL(url)
  }
}

export async function extractFile(file: File, onProgress?: (p: number) => void): Promise<{ text: string; method: string }> {
  const name = file.name.toLowerCase()
  if (name.endsWith('.pdf')) return readPdf(file)
  if (name.endsWith('.docx')) return readDocx(file)
  if (/\.(png|jpe?g|webp|bmp|tiff?)$/.test(name)) return readOcr(file, onProgress)
  if (/\.(txt|md|csv|tsv)$/.test(name)) return { text: await file.text(), method: 'text' }
  if (name.endsWith('.doc')) throw new Error('Old .doc files are not supported. Save as .docx or PDF.')
  throw new Error('Unsupported file type.')
}

/* ---------------- question parsing ---------------- */

const Q_START = /^\s*(?:Q\s*)?(\d{1,4})\s*[.)\-–:]\s*(.*)$/i
const OPT = /^\s*([A-Ha-h])\s*[).\-–:]\s*(.+)$/
const OPT_AR = /^\s*([أ-ي])\s*[).\-–:]\s*(.+)$/
const AR_LETTERS = ['أ', 'ب', 'ج', 'د', 'هـ', 'و', 'ز', 'ح']
const ANSWER = /(?:^|\n)\s*(?:correct\s*answer|answer\s*key|answer|key|الإجابة(?:\s*الصحيحة)?|الجواب)\s*[:\-–]?\s*\(?\s*([A-Ha-h]|[أ-ي]|[1-8])\s*\)?/i
const EXPL = /(?:^|\n)\s*(?:explanation|answer\s*explanation|الشرح|التفسير)\s*[:\-–]\s*([\s\S]+?)(?=\n\s*(?:refs?|references|high[- ]yield|pearl|المراجع)\s*[:\-–]|$)/i
const REFS = /(?:^|\n)\s*(?:refs?|references|المراجع)\s*[:\-–]\s*([^\n]+)/i

export function parseQuestions(raw: string, sourceFile: string): ParsedQuestion[] {
  const text = raw.replace(/\r/g, '')
  const lines = text.split('\n')
  const blocks: string[] = []
  let cur: string[] = []
  let started = false
  for (const line of lines) {
    const m = line.match(Q_START)
    const isPageMark = /^\[page \d+\]$/.test(line.trim())
    if (m && !OPT.test(line) && line.trim().length > 3) {
      if (started && cur.join('').trim()) blocks.push(cur.join('\n'))
      cur = [line]
      started = true
    } else if (started && !isPageMark) {
      cur.push(line)
    }
  }
  if (started && cur.join('').trim()) blocks.push(cur.join('\n'))

  const out: ParsedQuestion[] = []
  for (const block of blocks) {
    const q = parseBlock(block, sourceFile)
    if (q) out.push(q)
  }
  return out
}

function parseBlock(block: string, sourceFile: string): ParsedQuestion | null {
  const lines = block.split('\n')
  const first = lines[0].match(Q_START)
  const stemLines: string[] = []
  if (first) stemLines.push(first[2])
  const options: string[] = []
  let answer = -1
  let why = ''
  let refs = ''

  const refM = block.match(REFS)
  if (refM) refs = clean(refM[1])
  const explM = block.match(EXPL)
  if (explM) why = clean(explM[1])

  let inOptions = false
  for (let i = first ? 1 : 0; i < lines.length; i++) {
    const line = lines[i]
    if (/^\s*\[page \d+\]\s*$/.test(line)) continue
    const om = line.match(OPT)
    const oa = line.match(OPT_AR)
    if (om) {
      inOptions = true
      options.push(clean(om[2]))
      continue
    }
    if (oa && !/[A-Za-z]{3,}/.test(line)) {
      inOptions = true
      options.push(clean(oa[2]))
      continue
    }
    const am = line.match(/^\s*(?:answer|correct answer|key|الإجابة|الجواب)\s*[:\-–]?\s*([A-Ha-h]|[أ-ي]|[1-8])\s*\)?\s*$/i)
    if (am) {
      const v = am[1]
      if (/[0-9]/.test(v)) answer = parseInt(v, 10) - 1
      else if (AR_LETTERS.includes(v)) answer = AR_LETTERS.indexOf(v)
      else answer = v.toUpperCase().charCodeAt(0) - 65
      continue
    }
    if (!inOptions) stemLines.push(line)
  }

  const stem = clean(stemLines.join(' '))
  if (stem.length < 12) return null
  if (options.length < 2) return null

  const issues: string[] = []
  if (answer < 0 || answer >= options.length) { issues.push('No answer key found'); answer = -1 }
  if (options.length < 4) issues.push(`Only ${options.length} options found`)
  if (!why) issues.push('No explanation')
  if (stem.length < 25) issues.push('Very short stem')

  return {
    tmpId: Math.random().toString(36).slice(2),
    stem,
    options,
    answer,
    why,
    refs,
    hy: '',
    pearl: '',
    chapter: 'Unassigned',
    area: 'Obstetrics',
    kind: 'MCQ',
    issues,
    sourceFile,
  }
}

export function findDuplicates(parsed: ParsedQuestion[], existing: Question[]): ParsedQuestion[] {
  const index = new Map<string, number>()
  for (const q of existing) index.set(norm(q.stem).slice(0, 90), q.id)
  const seen = new Set<string>()
  return parsed.map(p => {
    const key = norm(p.stem).slice(0, 90)
    const dup = index.get(key)
    if (dup) return { ...p, duplicateOf: dup, issues: [...p.issues, `Possible duplicate of Q${dup}`] }
    if (seen.has(key)) return { ...p, issues: [...p.issues, 'Duplicate inside this import'] }
    seen.add(key)
    return p
  })
}

export function toQuestion(p: ParsedQuestion, id: number): Question {
  return {
    id,
    area: p.area,
    kind: p.kind,
    chapter: p.chapter,
    stem: p.stem,
    options: p.options,
    answer: p.answer,
    why: p.why,
    wrong: p.options.map(() => null),
    refs: p.refs,
    hy: p.hy,
    pearl: p.pearl,
    flag: p.answer < 0 ? 'ANSWER NOT FROM KEY — imported without a verified key' : undefined,
  }
}

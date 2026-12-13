/**
 * Bank quiz — the AI tutor's window into the question bank.
 *
 * The bank ships as JSON (src/data/questions.json). This module builds a compact
 * topic index (area → chapter → question ids) so the tutor can:
 *   - see every topic in the bank without shipping 302 stems in the prompt
 *   - pull the real questions of one topic when a student asks to be tested
 *
 * Nothing here invents content: every question handed to a quiz comes from the bank.
 */
import type { Area, Question } from './types'
import { allQuestions, getQuestion, shuffle, LETTERS } from './bank'

export interface Topic { area: Area | 'Mixed'; chapter: string; qids: number[] }

/** Option letters A–J. The bank has EMQs with up to 10 options, more than bank.LETTERS (A–H). */
export const ALL_LETTERS = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H', 'I', 'J']
export const letterOf = (i: number): string => ALL_LETTERS[i] || String.fromCharCode(65 + i)

let TOPICS: Topic[] | null = null

export function topics(): Topic[] {
  if (TOPICS) return TOPICS
  const map = new Map<string, Topic>()
  for (const q of allQuestions()) {
    const k = `${q.area}::${q.chapter}`
    let t = map.get(k)
    if (!t) { t = { area: q.area, chapter: q.chapter, qids: [] }; map.set(k, t) }
    t.qids.push(q.id)
  }
  TOPICS = [...map.values()].sort(
    (a, b) => String(a.area).localeCompare(String(b.area)) || a.chapter.localeCompare(b.chapter),
  )
  return TOPICS
}

export function topicFor(area: string, chapter: string): Topic | undefined {
  return topics().find(t => t.area === area && t.chapter === chapter)
}

export function chapterCount(): number { return topics().length }
export function questionCount(): number { return allQuestions().length }

/** Compact index injected in the tutor's system prompt (one short line per topic). */
export function catalogText(): string {
  const ts = topics()
  const lines = ts.map(t => `${t.area} | ${t.chapter} | ${t.qids.length}`)
  return [
    `QUESTION BANK INDEX — this platform ships ${allQuestions().length} questions in ${ts.length} topics.`,
    'Format: area | topic | number of questions',
    ...lines,
  ].join('\n')
}

/* ------------------------------------------------------------------ *
 * Topic resolution (app side, no model call)
 * ------------------------------------------------------------------ */

const STOP = new Set(['the', 'of', 'in', 'and', 'for', 'with', 'a', 'an', 'to'])

const AR_DIACRITICS = /[\u0617-\u061A\u064B-\u0652\u0670\u06D6-\u06ED\u0640]/g

export function normAr(s: string): string {
  return s
    .replace(AR_DIACRITICS, '')
    .replace(/[أإآٱ]/g, 'ا')
    .replace(/ى/g, 'ي')
    .replace(/ة/g, 'ه')
    .replace(/[^\p{L}\p{N} ]/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim()
}

export function normEn(s: string): string {
  return s.toLowerCase().replace(/[^a-z0-9 ]/g, ' ').replace(/\s+/g, ' ').trim()
}

/** Arabic / colloquial aliases per chapter, so a student can name a topic in Arabic. */
const ALIASES: Record<string, string[]> = {
  // ---- Obstetrics ----
  'Preterm labour': ['الولادة المبكرة', 'الطلق المبكر', 'ولادة مبكرة', 'preterm'],
  'Preterm birth': ['الولادة المبكرة', 'ولادة مبكرة'],
  'Preterm prelabour rupture of membranes': ['تمزق الاغشية المبكر', 'نزول الماء المبكر'],
  'Prelabour rupture of membranes': ['تمزق الاغشية', 'نزول الماء', 'تمزق الكيس'],
  'Antepartum haemorrhage': ['نزيف قبل الولادة', 'النزيف في الحمل المتاخر', 'انفصال المشيمة', 'المشيمة المنزاحة', 'نزيف الحمل'],
  'Postpartum haemorrhage': ['نزيف ما بعد الولادة', 'نزيف بعد الولادة', 'النزيف التالي للولادة'],
  'Hypertensive disorders': ['تسمم الحمل', 'ارتفاع الضغط في الحمل', 'ما قبل تسمم الحمل', 'الارتعاج', 'ضغط الحمل'],
  'Hypertensive disorders in pregnancy': ['تسمم الحمل', 'ارتفاع الضغط في الحمل', 'ضغط الحمل'],
  'Mechanism of labour': ['الية الولادة', 'ميكانيزم الولادة', 'مراحل الولادة'],
  'Labour': ['الولادة', 'الطلق', 'المخاض'],
  'Third stage of labour': ['المرحلة الثالثة من الولادة', 'مرحلة المشيمة'],
  'Induction of labour': ['تحريض الولادة', 'طلق صناعي', 'تحفيز الولادة'],
  'Instrumental delivery': ['الولادة بالالات', 'الجفت', 'الشفط', 'forceps', 'ventouse'],
  'Caesarean section': ['القيصرية', 'العملية القيصرية', 'عملية قيصرية'],
  'Multiple pregnancy': ['الحمل المتعدد', 'التوائم', 'توام'],
  'Malpresentation': ['سوء وضع الجنين', 'المجيء المقعدي', 'عرض الجنين', 'وضعية الجنين'],
  'Breech presentation': ['المجيء المقعدي', 'مقعدي'],
  'Amniotic fluid disorders': ['السائل الامنيوسي', 'زيادة السائل', 'نقص السائل', 'polyhydramnios', 'oligohydramnios'],
  'Polyhydramnios': ['زيادة السائل الامنيوسي', 'كثرة السائل'],
  'Obstetric collapse': ['انهيار الام', 'صدمة الولادة', 'انهيار'],
  'Obstetric emergencies': ['طوارئ الولادة', 'حالات طارئة في الحمل'],
  'Abnormal puerperium': ['النفاس', 'فترة النفاس', 'مضاعفات النفاس'],
  'Puerperium': ['النفاس', 'فترة النفاس'],
  'Puerperal infection': ['حمى النفاس', 'التهاب النفاس'],
  'Diabetes in pregnancy': ['السكري في الحمل', 'سكري الحمل'],
  'Drug therapy in pregnancy': ['الادوية في الحمل', 'ادوية الحمل'],
  'Disorders of early pregnancy': ['الاجهاض', 'فقدان الحمل المبكر', 'اجهاض', 'miscarriage', 'abortion'],
  'Early pregnancy loss': ['الاجهاض', 'فقدان الحمل المبكر'],
  'Fetal monitoring': ['مراقبة الجنين', 'تخطيط قلب الجنين', 'نوار قلب الجنين'],
  'Thromboembolism': ['الجلطات', 'التخثر', 'جلطة الرئة', 'dvt', 'pulmonary embolism'],
  'Fetal growth restriction': ['تاخر نمو الجنين', 'صغر حجم الجنين', 'نمو الجنين'],
  'Rhesus disease': ['الريسوس', 'عدم توافق الريسوس', 'تحسس الريسوس'],
  'Anaemia in pregnancy': ['فقر الدم في الحمل', 'الانيميا في الحمل', 'انيميا الحمل'],
  'Antenatal care': ['رعاية الحمل', 'متابعة الحمل', 'عيادة الحمل'],
  'Infections in pregnancy': ['العدوى في الحمل', 'الالتهابات في الحمل'],
  'Shoulder dystocia': ['عسر ولادة الكتف', 'انحشار الكتف'],
  'Uterine rupture': ['تمزق الرحم'],
  'Placenta and cord': ['المشيمة والحبل السري', 'الحبل السري'],
  'Obstetric cholestasis': ['الركود الصفراوي في الحمل', 'هرش الحمل'],
  'Breastfeeding': ['الرضاعة الطبيعية', 'الارضاع'],
  'Anaesthesia': ['التخدير في الولادة', 'الابيدورال', 'تخدير'],
  'Neonatal resuscitation': ['انعاش المولود', 'انعاش حديثي الولادة'],
  'Fetal anomalies': ['تشوهات الجنين', 'تشوهات خلقية'],
  'Prenatal screening': ['الفحص قبل الولادة', 'فحص الجنين', 'فحوصات الحمل'],
  'Maternal mortality': ['وفيات الامهات', 'موت الام'],
  'Medical disorders in pregnancy': ['الامراض الباطنية في الحمل', 'امراض مزمنة في الحمل'],
  'Heart disease in pregnancy': ['امراض القلب في الحمل', 'قلب الحمل'],
  'Liver disease in pregnancy': ['امراض الكبد في الحمل', 'كبد الحمل'],
  'Nausea and vomiting in pregnancy': ['الغثيان والقيء في الحمل', 'الوحم', 'قيء الحمل'],
  'Immunisation in pregnancy': ['التطعيمات في الحمل', 'تطعيم الحمل'],
  'Episiotomy': ['شق العجان', 'العجان'],
  'Imaging in pregnancy': ['الاشعة في الحمل', 'السونار', 'الموجات فوق الصوتية'],
  'Pregnancy complications': ['مضاعفات الحمل'],
  'Antiphospholipid syndrome': ['الاجسام المضادة للفوسفوليبيد', 'متلازمة الفوسفوليبيد'],
  'Ectopic pregnancy': ['الحمل خارج الرحم', 'حمل خارج الرحم'],
  'Abnormal puerperium ': ['النفاس'],

  // ---- Gynecology ----
  'Infertility': ['العقم', 'تاخر الانجاب', 'تاخر الحمل', 'عقم'],
  'Amenorrhoea': ['انقطاع الطمث', 'غياب الدورة', 'انحباس الحيض', 'انقطاع الدورة'],
  'Urogynaecology': ['سلس البول', 'مشاكل المثانة', 'المثانة', 'urogyn'],
  'Abnormal uterine bleeding': ['نزيف الرحم', 'نزيف غير طبيعي', 'اضطراب النزيف'],
  'Menopause': ['سن الياس', 'انقطاع الطمث النهائي', 'الياس'],
  'Dysmenorrhoea': ['عسر الطمث', 'الام الدورة', 'الم الدورة'],
  'Endometriosis': ['الانتباذ البطاني الرحمي', 'بطانة الرحم المهاجرة', 'اندومتريوز'],
  'Fibroids': ['الاورام الليفية', 'الليف الرحمي', 'الياف الرحم', 'myoma'],
  'Endocrinology': ['الغدد الصماء', 'الهرمونات'],
  'Gynaecological surgery': ['جراحة النساء', 'جراحات نسائية'],
  'Contraception': ['منع الحمل', 'وسائل منع الحمل', 'حبوب منع الحمل'],
  'Gynaecological investigations': ['الفحوصات النسائية', 'فحوصات النساء'],
  'Gynaecological investigation': ['الفحوصات النسائية'],
  'Disorders of the menstrual cycle': ['اضطرابات الدورة الشهرية', 'الدورة الشهرية'],
  'Ovarian tumours': ['اورام المبيض', 'ورم المبيض'],
  'Ovarian masses': ['كتل المبيض', 'كتلة المبيض'],
  'Ovarian cancer': ['سرطان المبيض'],
  'Genital infections': ['التهابات الجهاز التناسلي', 'التهابات نسائية'],
  'Vaginal infections': ['التهابات المهبل', 'الالتهابات المهبلية', 'التهاب المهبل'],
  'Gestational trophoblastic disease': ['الحمل العنقودي', 'الاورام الارومية', 'العنقودي'],
  'Pelvic organ prolapse': ['تدلي اعضاء الحوض', 'هبوط الرحم', 'تدلي الرحم'],
  'Cervical cancer': ['سرطان عنق الرحم'],
  'PCOS': ['تكيس المبايض', 'متلازمة تكيس المبايض', 'التكيس'],
  'Gynaecological oncology': ['اورام النساء', 'اورام نسائية'],
  'Dyspareunia': ['الم الجماع', 'عسر الجماع'],
  'Endometrial cancer': ['سرطان بطانة الرحم'],
  'Cervix': ['عنق الرحم'],
  'Premenstrual syndrome': ['متلازمة ما قبل الدورة', 'ما قبل الدورة'],
  'Turner syndrome': ['متلازمة تيرنر', 'تيرنر'],
  'Hirsutism': ['زيادة الشعر', 'الشعرانية'],
  'Cervical disease and screening': ['فحص عنق الرحم', 'مسحة عنق الرحم', 'مسحة الرحم'],
  'Pelvic inflammatory disease': ['التهاب الحوض', 'التهاب الحوض المزمن'],
  'Puberty': ['البلوغ', 'سن البلوغ'],
  'Genetics': ['الوراثة', 'الجينات'],
  'Endometrial pathology': ['امراض بطانة الرحم'],
  'Sexually transmitted infection': ['الامراض المنقولة جنسيا', 'امراض جنسية'],
  'Postmenopausal bleeding': ['نزيف بعد سن الياس', 'نزيف ما بعد الياس'],
  'Vulval disorders': ['امراض الفرج', 'الفرج'],
  'Adenomyosis': ['الادينوميوزيس', 'التهاب الغدد الرحمي'],
  'Embryology': ['علم الاجنة', 'الاجنة'],
  'Mullerian anomalies': ['تشوهات مولر', 'تشوهات الرحم'],
  'Androgen insensitivity': ['عدم حساسية الاندروجين'],
  'Chronic pelvic pain': ['الم الحوض المزمن', 'الم الحوض'],
}

const AREA_WORDS: { area: Area; words: string[] }[] = [
  { area: 'Gynecology', words: ['gynecology', 'gynaecology', 'gyn', 'نسا', 'نساء', 'امراض النساء'] },
  { area: 'Obstetrics', words: ['obstetrics', 'obstetric', 'pregnancy', 'الحمل', 'الولادة', 'توليد'] },
]

/**
 * Map a free-text phrase ("اختبرني في preterm labour", "test me on fibroids")
 * to a topic in the bank. Returns null when nothing matches well enough.
 */
export function resolveTopic(phrase: string): Topic | null {
  const ar = normAr(phrase)
  const en = normEn(phrase)
  const enTokens = en.split(' ').filter(Boolean)
  let best: { t: Topic; score: number } | null = null

  for (const t of topics()) {
    let score = 0
    const chEn = normEn(t.chapter)
    if (chEn && en.includes(chEn)) score = 100 + chEn.length
    else {
      const words = chEn.split(' ').filter(w => w.length > 2 && !STOP.has(w))
      if (words.length) {
        const hit = words.filter(w => enTokens.some(p => p === w || (p.length >= 4 && (p.startsWith(w) || w.startsWith(p))))).length
        score = Math.max(score, Math.round((hit / words.length) * 80))
      }
    }
    for (const alias of ALIASES[t.chapter] || []) {
      const a = normAr(alias)
      if (a.length > 1 && ar.includes(a)) score = Math.max(score, 120 + Math.min(a.length, 30))
    }
    if (score >= 60 && (!best || score > best.score || (score === best.score && t.qids.length > best.t.qids.length))) best = { t, score }
  }
  if (best) return best.t

  // "اختبرني في النسا" → the whole area
  for (const a of AREA_WORDS) {
    if (a.words.some(w => {
      const nw = normAr(w), ne = normEn(w)
      return (nw.length > 1 && ar.includes(nw)) || (ne.length > 2 && en.includes(ne))
    })) {
      const qids = topics().filter(t => t.area === a.area).flatMap(t => t.qids)
      if (qids.length) return { area: a.area, chapter: `All ${a.area} topics`, qids }
    }
  }
  return null
}

/** Does this message ask for a quiz? */
export function quizIntent(text: string): boolean {
  const t = text.toLowerCase()
  const ar = normAr(text)
  const patterns = [
    /اختبرني/, /اختبرني/, /امتحني/, /جربني/, /كويز/,
    /اعطني (?:كويز|اختبار|اسئله|اسئلة)/, /عطني (?:كويز|اختبار|اسئله|اسئلة)/,
    /اسالني (?:اسئله|اسئلة|سؤال)/, /اسئلة (?:على|عن|في)/, /اختبار (?:في|على|عن)/,
    /quiz me/, /test me/, /examine me/, /give me a quiz/, /ask me questions/,
    /ask me some questions/, /practice questions/, /^mcqs?\b/, /\bmcqs?\b/,
  ]
  return patterns.some(p => p.test(ar) || p.test(t))
}

const AR_DIGITS: Record<string, string> = { '٠': '0', '١': '1', '٢': '2', '٣': '3', '٤': '4', '٥': '5', '٦': '6', '٧': '7', '٨': '8', '٩': '9' }
const WORD_NUMS: Record<string, number> = {
  'ثلاث': 3, 'ثلاثة': 3, 'خمس': 5, 'خمسة': 5, 'عشر': 10, 'عشرة': 10, 'سبع': 7, 'سبعة': 7,
  three: 3, five: 5, ten: 10, seven: 7,
}

/** How many questions the student asked for (default 5). */
export function requestedCount(text: string): number {
  const t = text.replace(/[٠-٩]/g, d => AR_DIGITS[d] || d)
  const m = t.match(/(\d+)\s*(?:سؤال|أسئلة|اسئلة|question|questions|mcq|mcqs)/i)
  if (m) return Math.max(1, Math.min(30, parseInt(m[1], 10)))
  for (const [w, n] of Object.entries(WORD_NUMS)) if (t.includes(w)) return n
  return 5
}

/** Pull n real questions of a topic out of the bank (random order). */
export function pickQuestions(t: Topic, n: number): Question[] {
  const ids = shuffle(t.qids).slice(0, Math.max(1, Math.min(n, t.qids.length)))
  return ids.map(id => getQuestion(id)).filter((q): q is Question => !!q)
}

/** Read an answer out of a typed message ("B", "ب", "B. Endometriosis", the option text). */
export function parseAnswer(text: string, q: Question): number | null {
  const t = text.trim()
  const lead = t.match(/^\s*(?:الاجابة|الإجابة|الجواب|answer|i pick|i choose|اخترت)?\s*[:\-–]?\s*([A-Ha-h])\b/)
  if (lead) {
    const i = LETTERS.indexOf(lead[1].toUpperCase())
    if (i >= 0 && i < q.options.length) return i
  }
  const arLead = t.match(/^\s*(?:الاجابة|الإجابة|الجواب)?\s*[:\-–]?\s*([أابجدهوز])\s*$/)
  if (arLead) {
    const map: Record<string, number> = { 'أ': 0, 'ا': 0, 'ب': 1, 'ج': 2, 'د': 3, 'ه': 4, 'و': 5, 'ز': 6 }
    const i = map[arLead[1]]
    if (i !== undefined && i < q.options.length) return i
  }
  const nt = normEn(t)
  if (nt.length >= 5) {
    for (let i = 0; i < q.options.length; i++) {
      const o = normEn(q.options[i])
      if (o && (o === nt || (nt.length >= 8 && o.includes(nt)) || (o.length >= 8 && nt.includes(o)))) return i
    }
  }
  return null
}

/** Sample topics for the empty-state chips: the biggest chapters in the bank. */
export function popularTopics(n = 6): Topic[] {
  return topics().slice().sort((a, b) => b.qids.length - a.qids.length).slice(0, n)
}

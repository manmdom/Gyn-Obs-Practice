import React, { useEffect, useMemo, useRef, useState } from 'react'
import { Sparkles, Send, Plus, Trash2, Loader2, Languages, AlertTriangle, MessageSquare, Pencil, ClipboardList, X, ChevronRight, Check, RotateCcw, ListChecks } from 'lucide-react'
import { PageHeader } from '../components/ui'
import { Markdown } from '../lib/md'
import { StudyOnlyNotice } from '../components/AINotice'
import { loadConfig, saveConfig, isConfigured, streamChat, usageLeft, usageToday, bumpUsage, type AIConfig, type Lang, type Mode } from '../lib/ai'
import { buildSystem, type BankCtx } from '../lib/prompts'
import { listChats, saveChat, deleteChat, renameChat, type Conversation, type ChatMsg } from '../lib/chats'
import { getQuestion, LETTERS } from '../lib/bank'
import { catalogText, chapterCount, questionCount, pickQuestions, popularTopics, quizIntent, requestedCount, resolveTopic, topics, type Topic } from '../lib/bankquiz'
import { useStore } from '../lib/store'
import type { Area } from '../lib/types'

const MODES: { key: Mode; label: string; hint: string }[] = [
  { key: 'simple', label: 'Simple', hint: 'Plain-language explanation' },
  { key: 'deep', label: 'Deep', hint: 'Pathophysiology to management' },
  { key: 'exam', label: 'Exam', hint: 'High-yield and traps' },
  { key: 'socratic', label: 'Socratic', hint: 'Guides you by questions' },
  { key: 'revision', label: 'Revision', hint: 'Rapid revision card' },
  { key: 'case', label: 'Case', hint: 'Clinical case simulation' },
  { key: 'quiz', label: 'Quiz', hint: 'AI-written practice MCQs (not from the bank)' },
]

interface QuizAnswer { qid: number; choice: number; correct: boolean }

interface QuizState {
  area: string
  chapter: string
  qids: number[]
  idx: number
  choice: number | null
  revealed: boolean
  answers: QuizAnswer[]
  startedAt: number
  qStart: number
}

export function Tutor({ go }: { go: (r: any) => void }) {
  const [cfg, setCfg] = useState<AIConfig | null>(null)
  const [convs, setConvs] = useState<Conversation[]>([])
  const [active, setActive] = useState<Conversation | null>(null)
  const [msgs, setMsgs] = useState<ChatMsg[]>([])
  const [input, setInput] = useState('')
  const [mode, setMode] = useState<Mode>('simple')
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState<string | null>(null)
  const [quiz, setQuiz] = useState<QuizState | null>(null)
  const [picker, setPicker] = useState(false)
  const [pickArea, setPickArea] = useState<'all' | Area>('all')
  const [pickChapter, setPickChapter] = useState('')
  const [pickCount, setPickCount] = useState(5)
  const endRef = useRef<HTMLDivElement | null>(null)
  const { addAttempt } = useStore()

  const catalog = useMemo(() => catalogText(), [])

  useEffect(() => {
    loadConfig().then(setCfg)
    listChats().then(setConvs)
  }, [])
  useEffect(() => { endRef.current?.scrollIntoView({ behavior: 'smooth' }) }, [msgs, busy, quiz])

  const rtl = cfg?.lang === 'ar' || cfg?.lang === 'mix'
  const ar = cfg?.lang === 'ar' || cfg?.lang === 'mix'

  const chapters = useMemo(() => topics(), [])
  const chapterOptions = useMemo(
    () => (pickArea === 'all' ? chapters : chapters.filter(t => t.area === pickArea)),
    [chapters, pickArea],
  )

  /* ---------------- conversation persistence ---------------- */
  const persist = async (all: ChatMsg[], title?: string) => {
    if (!cfg) return
    const conv: Conversation = {
      id: active?.id,
      qid: active?.qid || null,
      title: active?.title || title || (all[0]?.content || 'Bank quiz').slice(0, 48),
      lang: cfg.lang,
      createdAt: active?.createdAt || Date.now(),
      updatedAt: Date.now(),
      messages: all,
    }
    const id = await saveChat(conv)
    setActive({ ...conv, id })
    setConvs(await listChats())
  }

  /* ---------------- bank quiz ---------------- */
  const startQuiz = (topic: { area: string; chapter: string; qids: number[] }, n: number, asked?: string) => {
    const qs = pickQuestions(topic as Topic, n)
    if (!qs.length) return
    const intro = `**Bank quiz · اختبار من بنك الأسئلة** — ${qs.length} ${ar ? 'أسئلة' : 'questions'} من ${topic.area} · ${topic.chapter}.\n\n${ar ? 'جاوب على السؤال فوق الكارت (أو اكتب الحرف A–E). كل جواب نصححه ونشرحه من بنك الأسئلة نفسه، وفي الآخر تطلع النتيجة.' : 'Answer on the card above (or type the letter A–E). Every answer is marked and explained from the bank itself, then you get the score.'}`
    const next: ChatMsg[] = [
      ...msgs,
      ...(asked ? [{ role: 'user' as const, content: asked, ts: Date.now(), mode }] : []),
      { role: 'assistant' as const, content: intro, ts: Date.now() },
    ]
    setMsgs(next)
    persist(next, asked || `Bank quiz · ${topic.chapter}`)
    setPicker(false)
    setQuiz({
      area: topic.area,
      chapter: topic.chapter,
      qids: qs.map(q => q.id),
      idx: 0,
      choice: null,
      revealed: false,
      answers: [],
      startedAt: Date.now(),
      qStart: Date.now(),
    })
  }

  const answer = (choice: number) => {
    if (!quiz || quiz.revealed) return
    const q = getQuestion(quiz.qids[quiz.idx])
    if (!q) return
    const correct = choice === q.answer
    addAttempt({ qid: q.id, ts: Date.now(), choice, correct, ms: Date.now() - quiz.qStart, mode: 'practice' })
    setQuiz({ ...quiz, choice, revealed: true, answers: [...quiz.answers, { qid: q.id, choice, correct }] })
  }

  const next = () => {
    if (!quiz) return
    const idx = quiz.idx + 1
    if (idx < quiz.qids.length) {
      setQuiz({ ...quiz, idx, choice: null, revealed: false, qStart: Date.now() })
      return
    }
    const correct = quiz.answers.filter(a => a.correct).length
    const lines = quiz.answers.map((a, i) => {
      const q = getQuestion(a.qid)
      return `${i + 1}. ${a.correct ? '✅' : '❌'} Q${a.qid} · ${q ? LETTERS[a.choice] : '?'}${q && !a.correct ? ` (${LETTERS[q.answer]})` : ''} · ${q ? q.chapter : ''}`
    })
    const summary = `**${ar ? 'نتيجة الاختبار' : 'Quiz result'}** — ${correct}/${quiz.answers.length} · ${quiz.area} · ${quiz.chapter}\n\n${lines.join('\n')}\n\n${ar ? 'الأسئلة كلها من بنك الأسئلة، وكل جواب انسجل في تقدّمك.' : 'Every question came from the bank, and each answer was saved to your progress.'}`
    const all: ChatMsg[] = [...msgs, { role: 'assistant', content: summary, ts: Date.now() }]
    setMsgs(all)
    persist(all)
    setQuiz({ ...quiz, idx, choice: null, revealed: false })
  }

  const stopQuiz = () => { setQuiz(null); setPicker(false) }

  /* ---------------- sending ---------------- */
  const send = async (text: string) => {
    if (!cfg || !text.trim()) return
    const clean = text.trim()

    // 1) "اختبرني في X" → start a bank quiz instead of a chat turn
    if (!quiz && quizIntent(clean)) {
      const topic = resolveTopic(clean)
      if (topic) { startQuiz(topic, requestedCount(clean), clean); return }
    }

    // 2) a typed answer to the question on screen
    if (quiz && !quiz.revealed && quiz.idx < quiz.qids.length) {
      const q = getQuestion(quiz.qids[quiz.idx])
      if (q) {
        const picked = parseAnswerLocal(clean, q.options)
        if (picked !== null) { answer(picked); return }
      }
    }

    if (!isConfigured(cfg)) { setErr('NOT_CONFIGURED'); return }
    if (usageLeft(cfg) <= 0) { setErr('LIMIT'); return }
    setErr(null)
    const userMsg: ChatMsg = { role: 'user', content: clean, ts: Date.now(), mode }
    const base = [...msgs, userMsg]
    setMsgs(base); setBusy(true)
    const qid = active?.qid || null
    const q = qid ? getQuestion(qid) : undefined

    const bank: BankCtx = { catalog }
    if (quiz) {
      const cur = getQuestion(quiz.qids[Math.min(quiz.idx, quiz.qids.length - 1)])
      bank.quiz = {
        area: quiz.area,
        chapter: quiz.chapter,
        index: Math.min(quiz.idx + 1, quiz.qids.length),
        total: quiz.qids.length,
        correct: quiz.answers.filter(a => a.correct).length,
        answered: quiz.answers.length,
        current: cur ? { q: cur, choice: quiz.revealed ? quiz.choice : null, correct: quiz.revealed ? quiz.answers[quiz.answers.length - 1]?.correct ?? null : null } : undefined,
      }
    }

    let acc = ''
    try {
      bumpUsage()
      await streamChat(
        cfg,
        buildSystem(mode, cfg.lang, q ? { q, submitted: true } : undefined, bank),
        base.map(m => ({ role: m.role, content: m.content })),
        chunk => { acc += chunk; setMsgs([...base, { role: 'assistant', content: acc, ts: Date.now() }]) },
      )
      await persist([...base, { role: 'assistant', content: acc, ts: Date.now() }], clean.slice(0, 48))
    } catch (e: any) {
      setErr(e?.message || 'AI request failed.')
    } finally { setBusy(false) }
  }

  if (!cfg) return null

  if (!isConfigured(cfg)) {
    return (
      <div>
        <PageHeader title="AI Tutor" subtitle="A medical tutor that knows the question you are studying" />
        <div className="card mx-auto max-w-xl p-6">
          <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-amber-50 text-amber-600 dark:bg-amber-900/25"><AlertTriangle size={22} /></div>
          <h2 className="text-base font-extrabold text-navy-900 dark:text-white">Not configured yet</h2>
          <p className="mt-1.5 text-sm leading-7 text-navy-600 dark:text-navy-300">
            The tutor talks to an AI model through a small proxy so the API key never sits in the website code. Until the owner adds the proxy URL in Admin, the tutor stays off. It will never invent answers to fill the gap.
          </p>
          <ol className="mt-3 list-decimal space-y-1.5 pl-5 text-sm text-navy-600 dark:text-navy-300">
            <li>Create a free Gemini API key at Google AI Studio.</li>
            <li>Deploy the small Cloudflare Worker included in the repo (<code>worker/</code>) and set the key there.</li>
            <li>Paste the worker URL in Admin → AI tutor.</li>
          </ol>
          <button className="btn-primary mt-4" onClick={() => go('admin')}>Open Admin</button>
        </div>
      </div>
    )
  }

  const curQ = quiz && quiz.idx < quiz.qids.length ? getQuestion(quiz.qids[quiz.idx]) : undefined
  const score = quiz ? quiz.answers.filter(a => a.correct).length : 0

  return (
    <div>
      <PageHeader
        title="AI Tutor"
        subtitle={`${usageLeft(cfg)} of ${cfg.dailyLimit} messages left today`}
        actions={
          <div className="flex items-center gap-2">
            <button className="btn-ghost text-xs" onClick={() => setCfg(cfg && { ...cfg, lang: cfg.lang === 'ar' ? 'en' : 'ar' }) as any} title="Language">
              <Languages size={14} /> {cfg.lang === 'ar' ? 'Arabic' : 'English'}
            </button>
            <button className="btn-primary text-xs" onClick={() => { setActive(null); setMsgs([]); setQuiz(null) }}><Plus size={14} /> New chat</button>
          </div>
        }
      />

      <div className="grid gap-3 lg:grid-cols-[260px_1fr]">
        <div className="card order-2 max-h-[520px] overflow-y-auto p-2 lg:order-1">
          {convs.length === 0 && <p className="p-3 text-xs text-navy-400">No conversations yet.</p>}
          {convs.map(c => (
            <div key={c.id} className={`group flex items-center gap-1 rounded-lg px-2 py-2 ${active?.id === c.id ? 'bg-navy-100 dark:bg-navy-800' : 'hover:bg-navy-50 dark:hover:bg-navy-800/60'}`}>
              <button className="min-w-0 flex-1 text-left" onClick={() => { setActive(c); setMsgs(c.messages || []); setQuiz(null) }}>
                <span className="block truncate text-[12.5px] font-semibold text-navy-800 dark:text-navy-100">{c.title}</span>
                <span className="block text-[10px] text-navy-400">{new Date(c.updatedAt).toLocaleDateString()} · {c.messages.length} msg</span>
              </button>
              <button className="opacity-0 group-hover:opacity-100" title="Rename" onClick={async () => { const t = prompt('Rename conversation', c.title); if (t && c.id) { await renameChat(c.id, t); setConvs(await listChats()) } }}><Pencil size={12} className="text-navy-400" /></button>
              <button className="opacity-0 group-hover:opacity-100" title="Delete" onClick={async () => { if (c.id) { await deleteChat(c.id); if (active?.id === c.id) { setActive(null); setMsgs([]); setQuiz(null) } setConvs(await listChats()) } }}><Trash2 size={12} className="text-bad-500" /></button>
            </div>
          ))}
        </div>

        <div className="order-1 flex min-h-[520px] flex-col rounded-2xl border border-navy-100 bg-white shadow-card dark:border-navy-800 dark:bg-navy-900 lg:order-2">
          <div className="flex flex-wrap items-center gap-1.5 border-b border-navy-100 p-2.5 dark:border-navy-800">
            {MODES.map(m => (
              <button key={m.key} onClick={() => setMode(m.key)} title={m.hint} className={`rounded-full px-2.5 py-1 text-[11px] font-bold ${mode === m.key ? 'bg-navy-900 text-white dark:bg-white dark:text-navy-900' : 'bg-navy-50 text-navy-600 hover:bg-navy-100 dark:bg-navy-800 dark:text-navy-300'}`}>{m.label}</button>
            ))}
            <button
              onClick={() => setPicker(p => !p)}
              className="ml-auto flex items-center gap-1 rounded-full bg-med-600 px-3 py-1 text-[11px] font-bold text-white hover:bg-med-700"
              title="Test me from the bank"
            >
              <ClipboardList size={13} /> Bank quiz · اختبرني من البنك
            </button>
          </div>

          {picker && (
            <div className="border-b border-navy-100 bg-navy-50/60 p-3 dark:border-navy-800 dark:bg-navy-800/40">
              <p className="mb-2 text-[11px] font-bold text-navy-600 dark:text-navy-300">
                {ar ? `اختار موضوع من بنك الأسئلة (${questionCount()} سؤال في ${chapterCount()} موضوع)` : `Pick a topic from the bank (${questionCount()} questions in ${chapterCount()} topics)`}
              </p>
              <div className="flex flex-wrap items-center gap-2">
                <select className="input h-9 w-auto py-1 text-xs" value={pickArea} onChange={e => { setPickArea(e.target.value as any); setPickChapter('') }}>
                  <option value="all">All areas</option>
                  <option value="Obstetrics">Obstetrics</option>
                  <option value="Gynecology">Gynecology</option>
                </select>
                <select className="input h-9 min-w-[180px] flex-1 py-1 text-xs" value={pickChapter} onChange={e => setPickChapter(e.target.value)}>
                  <option value="">— {ar ? 'اختار الموضوع' : 'choose a topic'} —</option>
                  {chapterOptions.map(t => <option key={`${t.area}::${t.chapter}`} value={`${t.area}::${t.chapter}`}>{t.area === 'Obstetrics' ? 'OBS' : 'GYN'} · {t.chapter} ({t.qids.length})</option>)}
                </select>
                <select className="input h-9 w-auto py-1 text-xs" value={pickCount} onChange={e => setPickCount(parseInt(e.target.value, 10))}>
                  {[3, 5, 10, 15].map(n => <option key={n} value={n}>{n} Q</option>)}
                </select>
                <button
                  className="btn-primary h-9 px-3 text-xs"
                  disabled={!pickChapter}
                  onClick={() => {
                    const [a, c] = pickChapter.split('::')
                    const t = chapters.find(x => x.area === a && x.chapter === c)
                    if (t) startQuiz(t, pickCount)
                  }}
                >
                  {ar ? 'ابدأ' : 'Start'} <ChevronRight size={14} />
                </button>
                <button className="btn-ghost h-9 px-2 text-xs" onClick={() => setPicker(false)}><X size={14} /></button>
              </div>
            </div>
          )}

          {quiz && (
            <div className="border-b border-navy-100 p-4 dark:border-navy-800" dir="ltr">
              <div className="mb-2 flex flex-wrap items-center gap-2">
                <span className="flex items-center gap-1 rounded-full bg-med-50 px-2 py-0.5 text-[10.5px] font-extrabold uppercase tracking-wide text-med-700 dark:bg-med-900/30 dark:text-med-300">
                  <ClipboardList size={12} /> Bank quiz
                </span>
                <span className="text-[11px] font-bold text-navy-500 dark:text-navy-400">{quiz.area} · {quiz.chapter}</span>
                <span className="rounded-full bg-navy-100 px-2 py-0.5 text-[10.5px] font-bold text-navy-600 dark:bg-navy-800 dark:text-navy-300">
                  {Math.min(quiz.idx + 1, quiz.qids.length)}/{quiz.qids.length} · {score} ✅
                </span>
                <button className="ml-auto rounded-lg p-1 text-navy-400 hover:bg-navy-100 dark:hover:bg-navy-800" onClick={stopQuiz} title="Close quiz"><X size={15} /></button>
              </div>

              {curQ ? (
                <>
                  <p className="text-[13.5px] font-semibold leading-7 text-navy-900 dark:text-white">{curQ.stem}</p>
                  <div className="mt-2 space-y-1.5">
                    {curQ.options.map((o, i) => {
                      const chosen = quiz.choice === i
                      const isRight = i === curQ.answer
                      const tone = !quiz.revealed
                        ? 'border-navy-200 bg-white hover:border-med-400 hover:bg-med-50 dark:border-navy-700 dark:bg-navy-900 dark:hover:bg-navy-800'
                        : isRight
                          ? 'border-ok-400 bg-ok-50 dark:bg-ok-900/20'
                          : chosen
                            ? 'border-bad-400 bg-bad-50 dark:bg-bad-900/20'
                            : 'border-navy-100 bg-white opacity-70 dark:border-navy-800 dark:bg-navy-900'
                      return (
                        <button
                          key={i}
                          disabled={quiz.revealed}
                          onClick={() => answer(i)}
                          className={`flex w-full items-start gap-2 rounded-xl border px-3 py-2 text-left text-[12.5px] leading-6 text-navy-800 transition-colors dark:text-navy-100 ${tone}`}
                        >
                          <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-md bg-navy-100 text-[10.5px] font-extrabold text-navy-700 dark:bg-navy-700 dark:text-white">{LETTERS[i]}</span>
                          <span className="flex-1">{o}</span>
                          {quiz.revealed && isRight && <Check size={14} className="mt-1 shrink-0 text-ok-600" />}
                        </button>
                      )
                    })}
                  </div>

                  {quiz.revealed && (
                    <div className="mt-3 rounded-xl bg-navy-50 p-3 text-[12.5px] leading-6 text-navy-700 dark:bg-navy-800/60 dark:text-navy-200">
                      <p className={`mb-1 font-extrabold ${quiz.answers[quiz.answers.length - 1]?.correct ? 'text-ok-700 dark:text-ok-300' : 'text-bad-700 dark:text-bad-300'}`}>
                        {quiz.answers[quiz.answers.length - 1]?.correct ? '✓ Correct' : `✗ Incorrect — answer is ${LETTERS[curQ.answer]}. ${curQ.options[curQ.answer]}`}
                      </p>
                      {curQ.why && <p className="mb-2">{curQ.why}</p>}
                      {curQ.wrong?.some(w => !!w) && (
                        <ul className="mb-2 space-y-1 pl-4">
                          {curQ.wrong.map((w, i) => (w && i !== curQ.answer ? <li key={i} className="list-disc"><b>{LETTERS[i]}.</b> {w}</li> : null))}
                        </ul>
                      )}
                      {curQ.hy && <p className="mb-1"><b>High-yield:</b> {curQ.hy}</p>}
                      {curQ.pearl && <p className="mb-1"><b>Pearl:</b> {curQ.pearl}</p>}
                      {curQ.refs && <p className="text-[11px] text-navy-500 dark:text-navy-400">Refs: {curQ.refs}</p>}
                      {curQ.flag && <p className="mt-1 text-[11px] font-bold text-amber-700 dark:text-amber-300">⚠ {curQ.flag}</p>}
                      <div className="mt-2 flex flex-wrap gap-2">
                        <button className="btn-primary h-8 px-3 text-[11px]" onClick={next}>
                          {quiz.idx + 1 < quiz.qids.length ? (ar ? 'السؤال اللي بعده' : 'Next question') : (ar ? 'شوف النتيجة' : 'See result')} <ChevronRight size={13} />
                        </button>
                        <button
                          className="btn-ghost h-8 px-3 text-[11px]"
                          onClick={() => send(ar ? 'اشرح لي هذا السؤال أكثر، وعلّمني كيف أفرّق بين الخيارات في الامتحان.' : 'Explain this question in more depth and how to tell the options apart in an exam.')}
                        >
                          <Sparkles size={13} /> {ar ? 'اسأل المدرّس' : 'Ask the tutor'}
                        </button>
                      </div>
                    </div>
                  )}
                  {!quiz.revealed && (
                    <p className="mt-2 text-[10.5px] text-navy-400">
                      {ar ? 'جاوب من الخيارات فوق أو اكتب الحرف (A–E). السؤال والتصحيح من بنك الأسئلة، وما يستهلكش رسائل المدرّس اليومية.' : 'Answer above or type the letter (A–E). Question and marking come from the bank and do not use your daily tutor messages.'}
                    </p>
                  )}
                </>
              ) : (
                <div className="rounded-xl bg-ok-50 p-3 dark:bg-ok-900/20">
                  <p className="text-[13px] font-extrabold text-ok-800 dark:text-ok-200">
                    {ar ? `خلص الاختبار — ${score}/${quiz.answers.length} صحيح` : `Quiz finished — ${score}/${quiz.answers.length} correct`}
                  </p>
                  <ul className="mt-1.5 space-y-0.5 text-[12px] text-navy-700 dark:text-navy-200">
                    {quiz.answers.map((a, i) => {
                      const q = getQuestion(a.qid)
                      return (
                        <li key={i} className="flex items-center gap-2">
                          <span>{a.correct ? '✅' : '❌'}</span>
                          <span className="truncate">Q{a.qid} · {q ? q.chapter : ''}</span>
                          <span className="ml-auto font-bold">{q ? LETTERS[a.choice] : '?'}{q && !a.correct ? ` → ${LETTERS[q.answer]}` : ''}</span>
                        </li>
                      )
                    })}
                  </ul>
                  <div className="mt-2 flex flex-wrap gap-2">
                    <button className="btn-primary h-8 px-3 text-[11px]" onClick={() => startQuiz({ area: quiz.area, chapter: quiz.chapter, qids: quiz.qids }, quiz.qids.length)}>
                      <RotateCcw size={13} /> {ar ? 'اختبار جديد نفس الموضوع' : 'New quiz, same topic'}
                    </button>
                    <button className="btn-ghost h-8 px-3 text-[11px]" onClick={() => { setQuiz(null); setPicker(true) }}>
                      <ListChecks size={13} /> {ar ? 'موضوع آخر' : 'Another topic'}
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}

          <div className={`flex-1 space-y-3 overflow-y-auto p-4 ${rtl ? 'text-right' : ''}`} dir={rtl ? 'rtl' : 'ltr'}>
            {msgs.length === 0 && (
              <div className="flex h-full flex-col items-center justify-center text-center">
                <div className="mb-2 flex h-12 w-12 items-center justify-center rounded-2xl bg-med-50 text-med-600 dark:bg-med-900/30"><Sparkles size={22} /></div>
                <p className="text-sm font-bold text-navy-800 dark:text-white">Ask anything in obstetrics and gynaecology</p>
                <p className="mt-1 max-w-sm text-xs text-navy-400">
                  From a question in the bank, or a topic you are revising. Say <b>«اختبرني في …»</b> and the tutor pulls real questions on that topic from the bank.
                </p>
                <div className="mt-3 flex flex-wrap justify-center gap-1.5">
                  {popularTopics(6).map(t => (
                    <button key={`${t.area}::${t.chapter}`} onClick={() => startQuiz(t, 5)}
                      className="rounded-full border border-navy-200 bg-white px-2.5 py-1 text-[11px] font-semibold text-navy-600 hover:border-med-400 hover:bg-med-50 dark:border-navy-700 dark:bg-navy-900 dark:text-navy-300">
                      اختبرني في {t.chapter} · {t.qids.length}
                    </button>
                  ))}
                </div>
              </div>
            )}
            {msgs.map((m, i) => (
              <div key={i} className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                <div className={`max-w-[88%] rounded-2xl px-3.5 py-2.5 ${m.role === 'user' ? 'bg-navy-900 text-white dark:bg-white dark:text-navy-900' : 'bg-navy-50 dark:bg-navy-800'}`}>
                  {m.role === 'user' ? <p className="text-[14px] leading-7">{m.content}</p> : <Markdown text={m.content} />}
                </div>
              </div>
            ))}
            {busy && <div className="flex items-center gap-2 text-xs font-semibold text-navy-400"><Loader2 size={13} className="animate-spin" /> Tutor is thinking…</div>}
            <div ref={endRef} />
          </div>

          {err === 'LIMIT' && <p className="border-t border-amber-200 bg-amber-50 px-4 py-2 text-[12px] font-semibold text-amber-800 dark:bg-amber-900/20 dark:text-amber-200">Daily limit reached ({cfg.dailyLimit} messages). It resets tomorrow.</p>}
          {err && err !== 'LIMIT' && <p className="border-t border-bad-200 bg-bad-50 px-4 py-2 text-[12px] font-semibold text-bad-700">{err}</p>}

          <div className="flex items-end gap-2 border-t border-navy-100 p-3 dark:border-navy-800">
            <textarea
              className="input max-h-32 min-h-[44px] resize-y py-2 text-sm"
              rows={1}
              placeholder={rtl ? 'اكتب سؤالك الطبي… أو «اختبرني في موضوع»' : 'Ask a medical question… or “test me on a topic”'}
              value={input}
              onChange={e => setInput(e.target.value)}
              onKeyDown={e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); const t = input; setInput(''); send(t) } }}
            />
            <button className="btn-primary h-[44px] px-3" disabled={!input.trim() || busy} onClick={() => { const t = input; setInput(''); send(t) }}><Send size={16} /></button>
          </div>

          <StudyOnlyNotice lang={cfg.lang} />
        </div>
      </div>
    </div>
  )
}

/* local answer parser: letter (latin or arabic) or the option text itself */
function parseAnswerLocal(text: string, options: string[]): number | null {
  const t = text.trim()
  const lead = t.match(/^\s*(?:الاجابة|الإجابة|الجواب|answer|i pick|i choose|اخترت)?\s*[:\-–]?\s*([A-Ha-h])\b/)
  if (lead) {
    const i = LETTERS.indexOf(lead[1].toUpperCase())
    if (i >= 0 && i < options.length) return i
  }
  const map: Record<string, number> = { 'أ': 0, 'ا': 0, 'ب': 1, 'ج': 2, 'د': 3, 'ه': 4, 'و': 5, 'ز': 6 }
  const arLead = t.match(/^\s*(?:الاجابة|الإجابة|الجواب)?\s*[:\-–]?\s*([أابجدهوز])\s*$/)
  if (arLead && map[arLead[1]] !== undefined && map[arLead[1]] < options.length) return map[arLead[1]]
  const nt = t.toLowerCase().replace(/[^a-z0-9 ]/g, ' ').replace(/\s+/g, ' ').trim()
  if (nt.length >= 5) {
    for (let i = 0; i < options.length; i++) {
      const o = options[i].toLowerCase().replace(/[^a-z0-9 ]/g, ' ').replace(/\s+/g, ' ').trim()
      if (o && (o === nt || (nt.length >= 8 && o.includes(nt)) || (o.length >= 8 && nt.includes(o)))) return i
    }
  }
  return null
}

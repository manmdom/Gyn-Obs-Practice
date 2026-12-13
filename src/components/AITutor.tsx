import React, { useEffect, useRef, useState } from 'react'
import { Sparkles, Send, Copy, RefreshCw, ThumbsUp, ThumbsDown, X, Loader2, ChevronDown, Languages, AlertTriangle } from 'lucide-react'
import type { Question } from '../lib/types'
import { loadConfig, isConfigured, streamChat, usageLeft, bumpUsage, type AIConfig, type Lang, type Mode, AINotConfigured, type Msg } from '../lib/ai'
import { buildSystem } from '../lib/prompts'
import { Markdown } from '../lib/md'
import { StudyOnlyNotice } from './AINotice'
import { chatsForQuestion, saveChat, type ChatMsg } from '../lib/chats'

interface Props {
  q: Question
  selected: number | null
  submitted: boolean
  examMode?: boolean
  onClose?: () => void
}

const ACTIONS: { label: string; prompt: string; mode: Mode; needsSubmit?: boolean }[] = [
  { label: 'Explain this question', prompt: 'Explain this question simply: what is it testing, and what are the key clinical clues?', mode: 'simple' },
  { label: 'Why is the answer correct?', prompt: 'Explain the medical reasoning behind the correct answer.', mode: 'deep' },
  { label: 'Why are the others wrong?', prompt: 'Go through every incorrect option and explain why it is wrong, and when it would be right instead.', mode: 'deep' },
  { label: 'Explain my mistake', prompt: 'I chose the wrong answer. Explain what I misunderstood and how to reason to the right answer next time.', mode: 'simple', needsSubmit: true },
  { label: 'Clinical example', prompt: 'Give me a short clinical example that shows this concept in practice.', mode: 'case' },
  { label: 'Test my understanding', prompt: 'Ask me one follow-up question to test whether I understood this. Wait for my answer.', mode: 'socratic' },
  { label: 'Rapid revision', prompt: 'Give me the rapid revision card for this topic.', mode: 'revision' },
]

export function AITutor({ q, selected, submitted, examMode, onClose }: Props) {
  const [open, setOpen] = useState(false)
  const [cfg, setCfg] = useState<AIConfig | null>(null)
  const [msgs, setMsgs] = useState<ChatMsg[]>([])
  const [input, setInput] = useState('')
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState<string | null>(null)
  const [chatId, setChatId] = useState<number | null>(null)
  const [feedback, setFeedback] = useState<Record<number, 'up' | 'down'>>({})
  const abort = useRef<AbortController | null>(null)
  const endRef = useRef<HTMLDivElement | null>(null)

  useEffect(() => { loadConfig().then(setCfg) }, [])
  useEffect(() => {
    if (!open) return
    ;(async () => {
      const existing = await chatsForQuestion(q.id)
      if (existing.length) { setChatId(existing[0].id || null); setMsgs(existing[0].messages || []) }
      else { setMsgs([]); setChatId(null) }
    })()
  }, [open, q.id])

  useEffect(() => { endRef.current?.scrollIntoView({ behavior: 'smooth' }) }, [msgs, busy])

  const persist = async (next: ChatMsg[], id: number | null, title?: string) => {
    const conv = {
      id: id ?? undefined,
      qid: q.id,
      title: title || `Q${q.id} · ${q.chapter}`,
      lang: (cfg?.lang || 'en') as Lang,
      createdAt: Date.now(),
      updatedAt: Date.now(),
      messages: next,
    }
    const saved = await saveChat(conv as any)
    setChatId(saved)
  }

  const send = async (text: string, mode: Mode = 'simple') => {
    if (!cfg) return
    if (!isConfigured(cfg)) { setErr('NOT_CONFIGURED'); return }
    if (usageLeft(cfg) <= 0) { setErr('LIMIT'); return }
    setErr(null)
    const userMsg: ChatMsg = { role: 'user', content: text, ts: Date.now(), mode }
    const base = [...msgs, userMsg]
    setMsgs(base)
    setBusy(true)
    const ctrl = new AbortController(); abort.current = ctrl
    let acc = ''
    try {
      bumpUsage()
      const history: Msg[] = base.map(m => ({ role: m.role, content: m.content }))
      await streamChat(cfg, buildSystem(mode, cfg.lang, { q, selected, submitted, examMode }), history, chunk => {
        acc += chunk
        setMsgs([...base, { role: 'assistant', content: acc, ts: Date.now() }])
      }, ctrl.signal)
      await persist([...base, { role: 'assistant', content: acc, ts: Date.now() }], chatId)
    } catch (e: any) {
      if (e instanceof AINotConfigured) setErr('NOT_CONFIGURED')
      else if (e?.name === 'AbortError') { /* stopped */ }
      else setErr(e?.message || 'AI request failed.')
    } finally {
      setBusy(false)
      abort.current = null
    }
  }

  const regenerate = () => {
    const lastUser = [...msgs].reverse().find(m => m.role === 'user')
    if (!lastUser) return
    setMsgs(msgs.filter((m, i) => !(i === msgs.length - 1 && m.role === 'assistant')))
    send(lastUser.content, (lastUser.mode as Mode) || 'simple')
  }

  const setLang = async (lang: Lang) => {
    if (!cfg) return
    const { saveConfig } = await import('../lib/ai')
    const next = await saveConfig({ lang })
    setCfg(next)
  }

  const rtl = cfg?.lang === 'ar' || cfg?.lang === 'mix'

  if (!open) {
    return (
      <button
        onClick={() => setOpen(true)}
        className="mt-4 flex w-full items-center justify-center gap-2 rounded-xl border border-med-200 bg-gradient-to-r from-med-50 to-white px-4 py-3 text-sm font-bold text-med-800 transition-colors hover:from-med-100 dark:border-med-800 dark:from-med-900/30 dark:to-navy-900 dark:text-med-200"
      >
        <Sparkles size={16} /> Ask AI Tutor · اسأل المدرّس الذكي
      </button>
    )
  }

  return (
    <div className="mt-4 overflow-hidden rounded-2xl border border-med-200 bg-white shadow-card dark:border-med-800 dark:bg-navy-900">
      <div className="flex items-center gap-2 bg-gradient-to-r from-med-50 to-white px-4 py-3 dark:from-med-900/30 dark:to-navy-900">
        <Sparkles size={16} className="text-med-600 dark:text-med-300" />
        <h3 className="text-sm font-extrabold text-navy-900 dark:text-white">AI Tutor</h3>
        <span className="rounded-full bg-navy-100 px-2 py-0.5 text-[10px] font-bold text-navy-500 dark:bg-navy-800 dark:text-navy-300">Q{q.id}</span>
        <div className="ml-auto flex items-center gap-1">
          <button onClick={() => setLang(cfg?.lang === 'ar' ? 'en' : 'ar')} className="rounded-lg px-2 py-1 text-[11px] font-bold text-navy-500 hover:bg-navy-100 dark:hover:bg-navy-800" title="Switch language">
            <Languages size={14} className="inline" /> {cfg?.lang === 'ar' ? 'EN' : 'ع'}
          </button>
          <button onClick={() => { setMsgs([]); setChatId(null) }} className="rounded-lg px-2 py-1 text-[11px] font-bold text-navy-500 hover:bg-navy-100 dark:hover:bg-navy-800">New</button>
          <button onClick={() => { onClose?.(); setOpen(false) }} className="rounded-lg p-1.5 text-navy-400 hover:bg-navy-100 dark:hover:bg-navy-800"><X size={16} /></button>
        </div>
      </div>

      {cfg && !isConfigured(cfg) && (
        <div className="border-t border-amber-200 bg-amber-50 px-4 py-4 text-sm dark:border-amber-700/40 dark:bg-amber-900/20">
          <p className="flex items-center gap-2 font-bold text-amber-800 dark:text-amber-200"><AlertTriangle size={15} /> The AI tutor is not configured yet</p>
          <p className="mt-1.5 text-[13px] leading-6 text-amber-800/90 dark:text-amber-200/80">
            The tutor needs a small free proxy that holds the API key. Once the owner adds the proxy URL in Admin → AI tutor, this panel works here and on every question.
          </p>
        </div>
      )}

      {msgs.length === 0 && cfg && isConfigured(cfg) && (
        <div className="border-t border-navy-100 p-4 dark:border-navy-800">
          <p className="mb-2 text-[11px] font-bold uppercase tracking-wide text-navy-400">Ask about this question</p>
          <div className="flex flex-wrap gap-2">
            {ACTIONS.filter(a => !a.needsSubmit || submitted).map(a => (
              <button key={a.label} onClick={() => send(a.prompt, a.mode)} className="rounded-full border border-navy-200 bg-white px-3 py-1.5 text-[12px] font-semibold text-navy-700 hover:border-med-300 hover:bg-med-50 dark:border-navy-700 dark:bg-navy-900 dark:text-navy-200 dark:hover:bg-navy-800">
                {a.label}
              </button>
            ))}
          </div>
          {examMode && !submitted && (
            <p className="mt-3 rounded-lg bg-navy-50 px-3 py-2 text-[11px] font-semibold text-navy-500 dark:bg-navy-800 dark:text-navy-400">
              Exam mode: the tutor will not reveal or hint at the answer before you submit.
            </p>
          )}
        </div>
      )}

      {(msgs.length > 0 || busy) && (
        <div className={`max-h-[420px] space-y-3 overflow-y-auto border-t border-navy-100 p-4 dark:border-navy-800 ${rtl ? 'text-right' : ''}`} dir={rtl ? 'rtl' : 'ltr'}>
          {msgs.map((m, i) => (
            <div key={i} className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}>
              <div className={`max-w-[92%] rounded-2xl px-3.5 py-2.5 ${m.role === 'user' ? 'bg-navy-900 text-white dark:bg-white dark:text-navy-900' : 'bg-navy-50 dark:bg-navy-800'}`}>
                {m.role === 'user' ? <p className="text-[14px] leading-7">{m.content}</p> : <Markdown text={m.content} />}
                {m.role === 'assistant' && (
                  <div className="mt-2 flex items-center gap-1 border-t border-navy-200/60 pt-2 dark:border-navy-700">
                    <button onClick={() => navigator.clipboard.writeText(m.content)} className="rounded p-1 text-navy-400 hover:bg-navy-100 dark:hover:bg-navy-700" title="Copy"><Copy size={13} /></button>
                    {i === msgs.length - 1 && !busy && <button onClick={regenerate} className="rounded p-1 text-navy-400 hover:bg-navy-100 dark:hover:bg-navy-700" title="Regenerate"><RefreshCw size={13} /></button>}
                    <button onClick={() => setFeedback(f => ({ ...f, [i]: 'up' }))} className={`rounded p-1 ${feedback[i] === 'up' ? 'text-ok-600' : 'text-navy-400 hover:bg-navy-100 dark:hover:bg-navy-700'}`} title="Helpful"><ThumbsUp size={13} /></button>
                    <button onClick={() => setFeedback(f => ({ ...f, [i]: 'down' }))} className={`rounded p-1 ${feedback[i] === 'down' ? 'text-bad-600' : 'text-navy-400 hover:bg-navy-100 dark:hover:bg-navy-700'}`} title="Not helpful"><ThumbsDown size={13} /></button>
                  </div>
                )}
              </div>
            </div>
          ))}
          {busy && (
            <div className="flex items-center gap-2 text-xs font-semibold text-navy-400"><Loader2 size={13} className="animate-spin" /> Tutor is thinking…</div>
          )}
          <div ref={endRef} />
        </div>
      )}

      {err === 'LIMIT' && <p className="border-t border-amber-200 bg-amber-50 px-4 py-2 text-[12px] font-semibold text-amber-800 dark:bg-amber-900/20 dark:text-amber-200">Daily tutor limit reached. It resets tomorrow.</p>}
      {err && err !== 'LIMIT' && err !== 'NOT_CONFIGURED' && (
        <p className="border-t border-bad-200 bg-bad-50 px-4 py-2 text-[12px] font-semibold text-bad-700 dark:bg-bad-700/20 dark:text-bad-200">{err}</p>
      )}

      <div className="flex items-end gap-2 border-t border-navy-100 p-3 dark:border-navy-800">
        <textarea
          className="input min-h-[44px] max-h-32 resize-y py-2 text-sm"
          rows={1}
          placeholder={rtl ? 'اسأل عن هذا السؤال…' : 'Ask anything about this question…'}
          value={input}
          onChange={e => setInput(e.target.value)}
          onKeyDown={e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); if (input.trim() && !busy) { send(input.trim()); setInput('') } } }}
        />
        <button
          className="btn-primary h-[44px] px-3"
          disabled={!input.trim() || busy}
          onClick={() => { send(input.trim()); setInput('') }}
        >
          <Send size={16} />
        </button>
      </div>

      <StudyOnlyNotice lang={(cfg?.lang || 'en') as Lang} />
    </div>
  )
}

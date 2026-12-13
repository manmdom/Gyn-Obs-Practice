import React, { useEffect, useRef, useState } from 'react'
import { Sparkles, Send, Plus, Trash2, Loader2, Languages, AlertTriangle, MessageSquare, Pencil } from 'lucide-react'
import { PageHeader } from '../components/ui'
import { Markdown } from '../lib/md'
import { StudyOnlyNotice } from '../components/AINotice'
import { loadConfig, saveConfig, isConfigured, streamChat, usageLeft, usageToday, bumpUsage, type AIConfig, type Lang, type Mode } from '../lib/ai'
import { buildSystem } from '../lib/prompts'
import { listChats, saveChat, deleteChat, renameChat, type Conversation, type ChatMsg } from '../lib/chats'
import { getQuestion } from '../lib/bank'

const MODES: { key: Mode; label: string; hint: string }[] = [
  { key: 'simple', label: 'Simple', hint: 'Plain-language explanation' },
  { key: 'deep', label: 'Deep', hint: 'Pathophysiology to management' },
  { key: 'exam', label: 'Exam', hint: 'High-yield and traps' },
  { key: 'socratic', label: 'Socratic', hint: 'Guides you by questions' },
  { key: 'revision', label: 'Revision', hint: 'Rapid revision card' },
  { key: 'case', label: 'Case', hint: 'Clinical case simulation' },
  { key: 'quiz', label: 'Quiz', hint: 'AI-generated practice MCQs' },
]

export function Tutor({ go }: { go: (r: any) => void }) {
  const [cfg, setCfg] = useState<AIConfig | null>(null)
  const [convs, setConvs] = useState<Conversation[]>([])
  const [active, setActive] = useState<Conversation | null>(null)
  const [msgs, setMsgs] = useState<ChatMsg[]>([])
  const [input, setInput] = useState('')
  const [mode, setMode] = useState<Mode>('simple')
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState<string | null>(null)
  const endRef = useRef<HTMLDivElement | null>(null)

  useEffect(() => {
    loadConfig().then(setCfg)
    listChats().then(setConvs)
  }, [])
  useEffect(() => { endRef.current?.scrollIntoView({ behavior: 'smooth' }) }, [msgs, busy])

  const rtl = cfg?.lang === 'ar' || cfg?.lang === 'mix'

  const send = async (text: string) => {
    if (!cfg || !text.trim()) return
    if (!isConfigured(cfg)) { setErr('NOT_CONFIGURED'); return }
    if (usageLeft(cfg) <= 0) { setErr('LIMIT'); return }
    setErr(null)
    const userMsg: ChatMsg = { role: 'user', content: text.trim(), ts: Date.now(), mode }
    const base = [...msgs, userMsg]
    setMsgs(base); setBusy(true)
    const qid = active?.qid || null
    const q = qid ? getQuestion(qid) : undefined
    let acc = ''
    try {
      bumpUsage()
      await streamChat(
        cfg,
        buildSystem(mode, cfg.lang, q ? { q, submitted: true } : undefined),
        base.map(m => ({ role: m.role, content: m.content })),
        chunk => { acc += chunk; setMsgs([...base, { role: 'assistant', content: acc, ts: Date.now() }]) },
      )
      const conv: Conversation = {
        id: active?.id,
        qid,
        title: active?.title || text.slice(0, 48),
        lang: cfg.lang,
        createdAt: active?.createdAt || Date.now(),
        updatedAt: Date.now(),
        messages: [...base, { role: 'assistant', content: acc, ts: Date.now() }],
      }
      const id = await saveChat(conv)
      setActive({ ...conv, id })
      setConvs(await listChats())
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
            <button className="btn-primary text-xs" onClick={() => { setActive(null); setMsgs([]) }}><Plus size={14} /> New chat</button>
          </div>
        }
      />

      <div className="grid gap-3 lg:grid-cols-[260px_1fr]">
        <div className="card order-2 max-h-[520px] overflow-y-auto p-2 lg:order-1">
          {convs.length === 0 && <p className="p-3 text-xs text-navy-400">No conversations yet.</p>}
          {convs.map(c => (
            <div key={c.id} className={`group flex items-center gap-1 rounded-lg px-2 py-2 ${active?.id === c.id ? 'bg-navy-100 dark:bg-navy-800' : 'hover:bg-navy-50 dark:hover:bg-navy-800/60'}`}>
              <button className="min-w-0 flex-1 text-left" onClick={() => { setActive(c); setMsgs(c.messages || []) }}>
                <span className="block truncate text-[12.5px] font-semibold text-navy-800 dark:text-navy-100">{c.title}</span>
                <span className="block text-[10px] text-navy-400">{new Date(c.updatedAt).toLocaleDateString()} · {c.messages.length} msg</span>
              </button>
              <button className="opacity-0 group-hover:opacity-100" title="Rename" onClick={async () => { const t = prompt('Rename conversation', c.title); if (t && c.id) { await renameChat(c.id, t); setConvs(await listChats()) } }}><Pencil size={12} className="text-navy-400" /></button>
              <button className="opacity-0 group-hover:opacity-100" title="Delete" onClick={async () => { if (c.id) { await deleteChat(c.id); if (active?.id === c.id) { setActive(null); setMsgs([]) } setConvs(await listChats()) } }}><Trash2 size={12} className="text-bad-500" /></button>
            </div>
          ))}
        </div>

        <div className="order-1 flex min-h-[520px] flex-col rounded-2xl border border-navy-100 bg-white shadow-card dark:border-navy-800 dark:bg-navy-900 lg:order-2">
          <div className="flex flex-wrap gap-1.5 border-b border-navy-100 p-2.5 dark:border-navy-800">
            {MODES.map(m => (
              <button key={m.key} onClick={() => setMode(m.key)} title={m.hint} className={`rounded-full px-2.5 py-1 text-[11px] font-bold ${mode === m.key ? 'bg-navy-900 text-white dark:bg-white dark:text-navy-900' : 'bg-navy-50 text-navy-600 hover:bg-navy-100 dark:bg-navy-800 dark:text-navy-300'}`}>{m.label}</button>
            ))}
          </div>

          <div className={`flex-1 space-y-3 overflow-y-auto p-4 ${rtl ? 'text-right' : ''}`} dir={rtl ? 'rtl' : 'ltr'}>
            {msgs.length === 0 && (
              <div className="flex h-full flex-col items-center justify-center text-center">
                <div className="mb-2 flex h-12 w-12 items-center justify-center rounded-2xl bg-med-50 text-med-600 dark:bg-med-900/30"><Sparkles size={22} /></div>
                <p className="text-sm font-bold text-navy-800 dark:text-white">Ask anything in obstetrics and gynaecology</p>
                <p className="mt-1 max-w-sm text-xs text-navy-400">From a question in the bank, or a topic you are revising. The tutor keeps the context of this conversation.</p>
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
              placeholder={rtl ? 'اكتب سؤالك الطبي…' : 'Ask a medical question…'}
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

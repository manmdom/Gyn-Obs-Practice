import { getMeta, setMeta } from './db'

export type Lang = 'ar' | 'en' | 'mix'
export type Mode = 'simple' | 'deep' | 'exam' | 'socratic' | 'revision' | 'case' | 'quiz'

export interface AIConfig {
  endpoint: string     // proxy URL (Cloudflare Worker). Empty = not configured
  model: string        // passed to the proxy, e.g. gemini-2.0-flash
  enabled: boolean
  lang: Lang
  dailyLimit: number   // messages per day per device
  maxTokens: number
}

const ENV_ENDPOINT = import.meta.env.VITE_AI_ENDPOINT || ''

export const DEFAULT_AI: AIConfig = {
  endpoint: ENV_ENDPOINT,
  model: 'gemini-3.5-flash-lite',
  enabled: true,
  lang: 'en',
  dailyLimit: 60,
  maxTokens: 1200,
}

export async function loadConfig(): Promise<AIConfig> {
  const saved = (await getMeta<Partial<AIConfig>>('ai-config')) || {}
  const merged = { ...DEFAULT_AI, ...saved }
  if (ENV_ENDPOINT && !saved.endpoint) merged.endpoint = ENV_ENDPOINT
  return merged
}
export async function saveConfig(c: Partial<AIConfig>): Promise<AIConfig> {
  const next = { ...(await loadConfig()), ...c }
  await setMeta('ai-config', next)
  return next
}
export function isConfigured(c: AIConfig): boolean {
  return c.enabled && !!c.endpoint.trim()
}

export class AINotConfigured extends Error {
  constructor() { super('AI_NOT_CONFIGURED') }
}

export interface Msg { role: 'user' | 'assistant'; content: string }

/** Streams assistant text. Throws AINotConfigured when no proxy is set. */
export async function streamChat(
  cfg: AIConfig,
  system: string,
  messages: Msg[],
  onDelta: (chunk: string) => void,
  signal?: AbortSignal,
): Promise<string> {
  if (!isConfigured(cfg)) throw new AINotConfigured()
  const res = await fetch(cfg.endpoint, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ model: cfg.model, system, messages, maxTokens: cfg.maxTokens }),
    signal,
  })
  if (!res.ok || !res.body) {
    const text = await res.text().catch(() => '')
    throw new Error(`AI request failed (${res.status}). ${text.slice(0, 200)}`)
  }
  const reader = res.body.getReader()
  const dec = new TextDecoder()
  let buf = ''
  let out = ''
  while (true) {
    const { done, value } = await reader.read()
    if (done) break
    buf += dec.decode(value, { stream: true })
    const lines = buf.split('\n')
    buf = lines.pop() || ''
    for (const line of lines) {
      const t = line.trim()
      if (!t.startsWith('data:')) continue
      const payload = t.slice(5).trim()
      if (!payload || payload === '[DONE]') continue
      try {
        const json = JSON.parse(payload)
        const delta = json?.candidates?.[0]?.content?.parts?.map((p: any) => p.text).join('') ?? json?.delta ?? ''
        if (delta) { out += delta; onDelta(delta) }
      } catch { /* ignore keep-alives */ }
    }
  }
  return out
}

/* ---------- usage guard ---------- */
const usageKey = () => `ai-usage-${new Date().toISOString().slice(0, 10)}`
export function usageToday(): number {
  return parseInt(localStorage.getItem(usageKey()) || '0', 10)
}
export function bumpUsage(): number {
  const n = usageToday() + 1
  localStorage.setItem(usageKey(), String(n))
  return n
}
export function usageLeft(cfg: AIConfig): number {
  return Math.max(0, cfg.dailyLimit - usageToday())
}

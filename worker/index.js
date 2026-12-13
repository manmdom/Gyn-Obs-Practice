/**
 * Gyn-Obs Practice — AI proxy (Cloudflare Worker, free plan).
 *
 * Holds the Gemini API key so it never ships to the browser.
 * Deploy: paste this file at dash.cloudflare.com → Workers → Create,
 * then set GEMINI_API_KEY (and optionally ALLOWED_ORIGIN) in Settings → Variables.
 *
 * The app posts { model, system, messages, maxTokens } and receives
 * a text/event-stream of `data: {"candidates":[{"content":{"parts":[{"text":"..."}]}}]}`.
 */

const CORS = (origin) => ({
  'Access-Control-Allow-Origin': origin || '*',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
  'Access-Control-Allow-Headers': 'content-type',
})

/**
 * OpenRouter fallback (free models). Same request shape in, SSE `data:` chunks out,
 * but in the OpenAI format: {"choices":[{"delta":{"content":"..."}}]}.
 * Configure OPENROUTER_API_KEY and optionally OPENROUTER_MODEL on the worker.
 */
async function openrouter(body, env, origin) {
  if (!env.OPENROUTER_API_KEY) {
    return new Response(JSON.stringify({ error: 'OPENROUTER_API_KEY is not set on the worker' }), {
      status: 500, headers: { ...CORS(origin), 'content-type': 'application/json' },
    })
  }
  const model = env.OPENROUTER_MODEL || 'meta-llama/llama-3.3-70b-instruct:free'
  const system = body.system || ''
  const messages = Array.isArray(body.messages) ? body.messages : []
  const maxTokens = Math.min(body.maxTokens || 1200, 4096)
  const upstream = await fetch('https://openrouter.ai/api/v1/chat/completions', {
    method: 'POST',
    headers: {
      'content-type': 'application/json',
      authorization: `Bearer ${env.OPENROUTER_API_KEY}`,
      'HTTP-Referer': env.ALLOWED_ORIGIN || 'https://manmdom.github.io',
      'X-Title': 'Gyn-Obs Practice',
    },
    body: JSON.stringify({
      model,
      stream: true,
      max_tokens: maxTokens,
      temperature: 0.4,
      messages: [
        ...(system ? [{ role: 'system', content: system }] : []),
        ...messages.map((m) => ({ role: m.role === 'assistant' ? 'assistant' : 'user', content: String(m.content || '') })),
      ],
    }),
  })
  if (!upstream.ok || !upstream.body) {
    const detail = await upstream.text().catch(() => '')
    return new Response(JSON.stringify({ error: 'OpenRouter failed', status: upstream.status, detail: detail.slice(0, 500) }), {
      status: 502, headers: { ...CORS(origin), 'content-type': 'application/json' },
    })
  }
  return new Response(upstream.body, {
    headers: { ...CORS(origin), 'content-type': 'text/event-stream', 'cache-control': 'no-store' },
  })
}

export default {
  async fetch(request, env) {
    const origin = env.ALLOWED_ORIGIN || '*'
    if (request.method === 'OPTIONS') return new Response(null, { headers: CORS(origin) })
    if (request.method !== 'POST') return new Response('Method not allowed', { status: 405, headers: CORS(origin) })

    if (!env.GEMINI_API_KEY) {
      return new Response(JSON.stringify({ error: 'GEMINI_API_KEY is not set on the worker' }), {
        status: 500, headers: { ...CORS(origin), 'content-type': 'application/json' },
      })
    }

    let body
    try { body = await request.json() } catch { return new Response('Bad JSON', { status: 400, headers: CORS(origin) }) }

    const wantsOpenRouter = body.provider === 'openrouter' || String(body.model || '').startsWith('openrouter/')
    if (wantsOpenRouter || !env.GEMINI_API_KEY) return openrouter(body, env, origin)

    const model = body.model || 'gemini-2.0-flash'
    const system = body.system || ''
    const messages = Array.isArray(body.messages) ? body.messages : []
    const maxTokens = Math.min(body.maxTokens || 1200, 4096)

    const contents = messages.map((m) => ({
      role: m.role === 'assistant' ? 'model' : 'user',
      parts: [{ text: String(m.content || '') }],
    }))

    const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:streamGenerateContent?alt=sse&key=${env.GEMINI_API_KEY}`

    const upstream = await fetch(url, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        contents,
        systemInstruction: system ? { parts: [{ text: system }] } : undefined,
        generationConfig: { maxOutputTokens: maxTokens, temperature: 0.4 },
        safetySettings: [],
      }),
    })

    if (!upstream.ok || !upstream.body) {
      const detail = await upstream.text().catch(() => '')
      // Gemini quota / outage → try the free OpenRouter model when a key is configured
      if (env.OPENROUTER_API_KEY && (upstream.status === 429 || upstream.status >= 500)) {
        return openrouter(body, env, origin)
      }
      return new Response(JSON.stringify({ error: 'Upstream failed', status: upstream.status, detail: detail.slice(0, 500) }), {
        status: 502, headers: { ...CORS(origin), 'content-type': 'application/json' },
      })
    }

    return new Response(upstream.body, {
      headers: { ...CORS(origin), 'content-type': 'text/event-stream', 'cache-control': 'no-store' },
    })
  },
}

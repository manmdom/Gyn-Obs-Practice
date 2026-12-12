# AI proxy for Gyn-Obs Practice

The site is static, so the AI key cannot live in it. This tiny Cloudflare Worker (free plan, no card) holds the key and streams Gemini responses to the browser.

## Setup (about five minutes, free)

1. Get a key: https://aistudio.google.com/apikey → "Create API key". The free tier is enough for a class of students at normal use.
2. Create the worker: https://dash.cloudflare.com → Workers & Pages → Create → Worker. Paste `index.js`, deploy.
3. Settings → Variables and Secrets → add a **secret** named `GEMINI_API_KEY` with the key. Optionally add `ALLOWED_ORIGIN` = `https://manmdom.github.io`.
4. Copy the worker URL (`https://<name>.<account>.workers.dev`).
5. In the app: Admin → AI tutor → paste the URL → Save.

## Notes

- The browser never sees the key.
- Model is configurable from Admin (default `gemini-2.0-flash`).
- Limits: the app enforces a per-device daily message cap; Cloudflare's free tier allows 100k requests/day.
- To use a different provider later, keep the same request shape (`{model, system, messages, maxTokens}` in, SSE `data:` chunks out) and swap the upstream call.

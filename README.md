# Gyn-Obs Practice

A free, interactive OB/GYN question bank and exam-preparation platform for Libyan medical students.

- **302 questions** (242 MCQ + 60 EMQ) across 100 chapters, all with explanations, per-option reasoning, high-yield points, clinical pearls and references.
- **Practice mode** — immediate feedback and the full explanation after each answer.
- **Exam mode** — timed, shuffled, flag-for-review, navigator, no feedback until submission, then a full answer review.
- **Review mode** — retake wrong answers, unanswered questions or bookmarks.
- **Dashboard** — coverage, accuracy, 14-day activity, weakest topics.
- **Per-question** — bookmark, personal note, report an error, image lightbox, related videos.
- Progress is stored on the student's device (IndexedDB). Export it any time from Admin.

## Stack

Vite + React + TypeScript + Tailwind. No backend; the question bank ships as JSON.

## Development

```bash
npm install
npm run dev      # local dev server
npm run build    # production build into dist/
```

Deploys to Netlify from `main` (`netlify.toml`: build `npm run build`, publish `dist`).

## Layout

- `/` — the platform (this app)
- `/classic/` — the original 2025 interface, kept for reference
- `/curriculum/` — earlier variant ordered by lecture sheets
- `legacy-v2/` — the previous root app (superseded, not served)
- `public/assets/` — question images

## Editorial policy

Never invent medical content. Questions flagged `ANSWER NOT FROM KEY` are marked **UNVERIFIED** in the explanation panel until an editor confirms them. Reports submitted from the app are listed in Admin.

## AI tutor

Every question has an **Ask AI Tutor** panel, and there is a full Tutor page with teaching modes
(simple, deep, exam, socratic, revision, case, quiz), Arabic/English/mixed, and saved conversations.

It is provider-agnostic: the browser posts `{model, system, messages, maxTokens}` to a proxy URL and
reads back a `data:` SSE stream. The key never reaches the browser.

Setup: deploy `worker/index.js` on Cloudflare Workers (free) with `GEMINI_API_KEY` set, then paste the
worker URL in **Admin → AI tutor**. Without it the tutor shows a clear "not configured" state and never
fabricates an answer. See `worker/README.md`.

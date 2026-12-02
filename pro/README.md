# OB/GYN Practice Pro (`/pro/`)

A modern learning layer built around the existing question bank. Additive only: `/`, `/classic/` and `/curriculum/` are unchanged, and Pro reads the same `data.js`, `media.js`, `curriculum/topics.js` and `assets/`.

## Features
- Dashboard: progress ring, accuracy, day streak, daily goal, XP/level, daily challenge, weekly goal, badges, continue learning, weakest topics, recommendations, recently studied.
- Practice: curriculum-ordered topic filter, full explanations (why + per-option wrong + refs + high-yield + pearl), figures with zoom lightbox, videos, bookmarks, per-question notes, keyboard shortcuts (1-5 answer, arrows, b bookmark, n note, / search).
- Gamification: XP (10 first-correct / 3 first-wrong / 5 comeback / 2 per card review), levels, 18 badges, deterministic daily challenge, weekly goal.
- Flashcards: 604 cards generated from the bank's own stems/answers/high-yield notes (nothing invented) + custom cards, SM-2 scheduling, 20 new/day, retention stats.
- Exam simulator: timed, shuffled questions and options, mark-for-review, palette navigator, submit confirmation, results with per-topic performance and full review with original explanations. Records persist.
- Clinical cases: 6 sequential decision-based cases (ectopic, pre-eclampsia/eclampsia, PPH, APH/praevia, torsion, PCOS) citing the bank's own references, labelled as educational simulations.
- Analytics: completion, accuracy by discipline and topic, weekly trend, time per question, repeated mistakes, revision effectiveness, data-driven recommendations.
- Optional AI assistant: off by default; user supplies their own OpenAI-compatible endpoint + key in Settings (stored only on-device). Platform is fully functional without it.
- Search, bookmarks, notes, JSON export/import backup.

## Data and persistence
- Answers and bookmarks use the SAME localStorage key as the standard site (`obgyn_master_v2_state`), so progress is shared across all versions.
- Pro-only data (XP events, exams, flashcards, notes, settings, AI config) lives in `obgyn_pro_state_v1`. Export/Import in Settings.
- No backend, no build step, no dependencies. Question content is never modified.

## Environment variables
None. The optional AI assistant is configured at runtime in Settings (endpoint, model, key) and stays on the user's device.

## Run / deploy
Serve the repo root with any static host (`python3 -m http.server`), then open `/pro/`. On Netlify it deploys with the rest of the site as part of the same drop; no build command, publish directory = repo root.

## Modified / added files (branch `feature/gyn-obs-practice-pro`)
All under `pro/`: `AUDIT.md`, `README.md`, `index.html`, `css/pro.css`, `js/{app,store,data,components,gamify,sr,ai,cases}.js`, `js/views/{dashboard,practice,search,bookmarks,notes,settings,cards,badges,exam,cases,analytics,assistant}.js`. Nothing outside `pro/` was touched.

## Known limitations
- Progress lives in the browser only (same as the standard site); the JSON export is the cross-device backup path.
- Exam answers count into shared practice progress by design.
- The AI assistant needs the user's own API key and is a client-side call to their chosen endpoint.
- Clinical cases are simplified teaching scenarios, not guidelines.

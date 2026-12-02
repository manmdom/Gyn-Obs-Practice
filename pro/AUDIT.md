# Gyn-Obs Practice Pro — Phase 1: Audit & Implementation Plan

Date: 2026-12-02. Branch: `feature/gyn-obs-practice-pro`.

## 1. Repository audit

### Structure
- `/` — the live "V2" app: `index.html`, `app.js` (~15 KB), `styles.css` (~10 KB), `data.js` (question bank), `media.js` (figures/videos), `assets/` (141 images, ~9.5 MB).
- `/classic/` — original interface, kept intact (own storage key, one-time import into V2).
- `/curriculum/` — same app with questions ordered by Moe's lecture sheets; topic mapping in `curriculum/topics.js` (`window.CURRICULUM_TOPICS`, 50 lecture topics: 27 Obstetrics + 23 Gynaecology, plus an "Outside curriculum" group of 58 questions).
- `/v2/` — redirect to `/`.
- No build system, no dependencies, no backend. Plain HTML/CSS/JS, deployed as a static site (Netlify).

### Data model (`data.js`)
`window.QUESTIONS`: 302 questions. Every question has: `id` (1–302), `area` (Obstetrics 147 / Gynecology 155), `kind` (MCQ 242 / EMQ 60), `chapter` (100 distinct), `stem`, `options`, `answer` (index), `why` (correct-answer explanation), `wrong` (per-option explanations, some generic placeholders), `refs`, `hy` (high-yield note), `pearl`. 264 have `flag` (editorial notes, shown only in `?review=1` mode); 12 have `orig` (original chapter before re-mapping).

### Media (`media.js`)
`window.MEDIA`: `figs` (219 licensed figures), `ai` (73 AI illustrations), `special` (1), `videos` (13 Osmosis/Wikimedia CC videos); `window.VIDEO_RULES` (7 chapter→video mapping rules).

### Persistence
- V2 state: `localStorage["obgyn_master_v2_state"]` = `{answers: {id: {choice, correct, at}}, bookmarks: [id], migrated: true}`. Shared by `/` and `/curriculum/` (same origin, same key).
- Classic state: `localStorage["obgyn-bank-v1"]`, imported once.
- No exam history, no time-per-question, no notes, no flashcards — Pro adds these in a new key.

### Existing features (must keep working, unchanged)
Question bank with search + filters (discipline/type/chapter/progress), bookmarks, review-answers view, weak-topics (< 70%) shortcuts, per-option wrong-answer explanations, figure lightbox with zoom, lazy-loaded videos, report-error mailto, random question, stats cards, RTL text support, `?review=1` editorial mode, curriculum-ordered topic navigation at `/curriculum/`.

### Gaps the Pro version fills
Dashboard/streaks/goals, gamification (XP/levels/badges), timed exam simulator with results analytics, clinical case simulator, flashcards with SM-2 spaced repetition, per-attempt analytics with history, global search, personal notes, optional AI assistant module.

## 2. Architecture decision

Build Pro as an **additive `/pro/` directory in the same static site**, no build step, ES modules. Rationale: matches the repo's proven no-build static deployment (Netlify drop), zero new dependencies, instant load, and `/`, `/classic/`, `/curriculum/` stay byte-identical.

- `/pro/index.html` loads `../data.js`, `../media.js`, `../curriculum/topics.js` (single source of truth for questions/media/curriculum; Pro never modifies them).
- **Shared progress**: Pro reads and writes the same `obgyn_master_v2_state` key for answers/bookmarks, so progress made in any version shows in all versions.
- **Pro state**: `localStorage["obgyn_pro_state"]` = XP/levels/badges, streaks, daily goal, answer event log (id, correct, ms, ts), exam sessions + results, flashcards + SM-2 schedule, notes, recently viewed, settings (theme). Export/import as JSON backup.
- Question content is never modified; all Pro features are layers around the same `window.QUESTIONS`.

## 3. Phase plan (each phase = test + commit)

| Phase | Deliverable |
|---|---|
| 1 | This audit + plan. ✅ |
| 2 — Foundation | `/pro/` shell: design system (light/dark, responsive, RTL-safe), navigation, dashboard (progress, accuracy, streak, weakest topics, recent topics, daily goal, continue learning), global search, notes, keyboard shortcuts, theme. |
| 3 — Learning | Gamification (XP, levels, badges, streaks, daily challenge, weekly goal) + flashcards with SM-2 + achievements page. |
| 4 — Examination | Timed exam simulator (custom count/topics, randomized, mark-for-review, scoring) + results page with per-topic analytics. |
| 5 — Clinical | Interactive sequential clinical case simulator (presentation → history → exam → investigations → differentials → decision → management → discussion), built from curriculum topics, clearly labelled as educational simulation. |
| 6 — Intelligence | Optional AI assistant module (works only if user pastes their own key in settings; platform fully functional without it) + personalized study recommendations from real performance data. |
| 7 — QA | Full test pass (all questions render, explanations, media, persistence, responsive, dark/light), performance check, README/docs, final report. |

## 4. Testing setup
Local: `python3 -m http.server` + headless Chrome (puppeteer-core) for screenshots and scripted UI assertions. Every phase ends with a passing local test run and a commit; live deploys to Netlify are additive (`/pro/` added to the same drop) and done only at agreed milestones.

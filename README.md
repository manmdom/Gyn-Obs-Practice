# OB/GYN Practice (V2)

Question bank with 302 questions (MCQ + EMQ), explanations, high-yield notes, clinical pearls, images, videos, bookmarks, weak topics and error reporting.

- `/` is the V2 interface (index.html, app.js, styles.css). Data: data.js, media.js, assets/.
- `/classic/` keeps the original interface. Progress from it is imported into V2 once.
- `/v2/` redirects to `/`.
- `/curriculum/` is the same app with topics ordered by Moe's lecture sheets (curriculum order), plus an "Outside curriculum" group. Topic mapping: curriculum/topics.js.
- Backup of the pre-V2 main: branch `backup/main-pre-v2-20261202`.
- Add `?review=1` to show editorial review notes.

## UX pass on a branch (10 Dec 2026, حليم)

Branch `halim/ux-pass` — not merged, not deployed. What it adds on top of V2:

- **Mobile shell**: the sidebar was hidden under 900px with no replacement, so Bookmarks and Review were unreachable on a phone. Now a sticky 3-tab bar does it, and the page no longer overflows horizontally.
- **Question rail**: a scrollable strip of numbered dots, green for correct, red for wrong, outlined for the current one. Tap to jump.
- **Keyboard**: `→`/`j`/`Enter` next, `←`/`k` previous, `1`–`9` or `a`–`j` answer, `b` bookmark, `r` random, `/` search, `?` shortcuts, `Esc` close.
- **Filter chips**: active filters show as removable chips, plus three quick toggles (Unanswered / Got wrong / Correct). Filters collapse behind one button on mobile.
- **Resume**: the last question you were on is restored, with a "start from question 1" escape.
- **Progress**: answered-percent bar on desktop, position + progress in the fixed mobile action bar.

Backup of main before this work: branch `backup/main-pre-halim-20261210`.

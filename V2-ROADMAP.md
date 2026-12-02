# OB/GYN Master V2 — Development preview

This is a parallel redesign branch. The existing production files and the original `main` branch are intentionally untouched.

## What this first V2 slice includes
- A separate responsive study interface at `/v2/`.
- Reads the original `../data.js` question bank directly; no question records are copied or rewritten.
- MCQ and EMQ question navigation, discipline/type/chapter/search/progress filters.
- Answer feedback with the source explanation, option-by-option notes, high-yield points, clinical pearls and supplied references.
- Bookmarks, random question, and device-local progress stored under a new key (`obgyn_master_v2_state`), separate from the original app's localStorage keys.
- Editorial warning display for records carrying a `flag`.

## Safety and data integrity
- No original data, media, styles, or app files are modified by this branch.
- This preview does not claim that flagged answers have been medically verified.
- Progress remains local to the browser/device in this first slice; cross-device accounts and cloud sync are not implemented.
- Images/video integration, full EMQ-set navigation, admin editing, and automated tests are planned follow-up work.

## Preview
After Netlify deploys this branch, open `/v2/` on the deploy preview URL. Keep production pointed at `main` until the preview is tested and approved.

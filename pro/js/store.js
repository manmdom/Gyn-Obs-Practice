// store.js — shared progress (same key as the standard versions) + Pro-only state.
const SHARED_KEY = "obgyn_master_v2_state";
const PRO_KEY = "obgyn_pro_state_v1";

function read(key, fallback) {
  try { const v = JSON.parse(localStorage.getItem(key)); return v && typeof v === "object" ? v : fallback; }
  catch { return fallback; }
}
function write(key, value) {
  try { localStorage.setItem(key, JSON.stringify(value)); } catch {}
}

// ---- Shared state (answers + bookmarks), compatible with / and /curriculum/ ----
export function shared() {
  const s = read(SHARED_KEY, { answers: {}, bookmarks: [] });
  s.answers ||= {}; s.bookmarks ||= [];
  return s;
}
export function saveShared(s) { write(SHARED_KEY, s); }

export function recordAnswer(q, choice, correct, ms) {
  const s = shared();
  s.answers[q.id] = { choice, correct, at: new Date().toISOString() };
  saveShared(s);
  const p = pro();
  p.events.push({ id: q.id, c: correct ? 1 : 0, ms: Math.round(ms || 0), ts: Date.now() });
  if (p.events.length > 5000) p.events = p.events.slice(-5000);
  savePro(p);
}
export function toggleBookmark(id) {
  const s = shared();
  const i = s.bookmarks.indexOf(id);
  if (i >= 0) s.bookmarks.splice(i, 1); else s.bookmarks.push(id);
  saveShared(s);
  return i < 0;
}
export function isBookmarked(id) { return shared().bookmarks.includes(id); }

// ---- Pro-only state ----
const PRO_DEFAULTS = {
  theme: "dark",
  dailyGoal: 20,
  xp: 0,
  events: [],          // {id, c, ms, ts} answer event log (analytics)
  notes: {},           // {questionId: text}
  recent: [],          // question ids, most recent first
  lastPractice: null,  // {filters, id}
  badges: [],
  seenDashboard: false,
};
export function pro() {
  const p = read(PRO_KEY, {});
  return Object.assign({}, PRO_DEFAULTS, p);
}
export function savePro(p) { write(PRO_KEY, p); }
export function patchPro(patch) { const p = pro(); Object.assign(p, patch); savePro(p); return p; }

export function pushRecent(id) {
  const p = pro();
  p.recent = [id, ...p.recent.filter(x => x !== id)].slice(0, 25);
  savePro(p);
}

export function getNote(id) { return pro().notes[id] || ""; }
export function setNote(id, text) {
  const p = pro();
  if (text && text.trim()) p.notes[id] = text.trim(); else delete p.notes[id];
  savePro(p);
}

// ---- Derived stats ----
export function dayKey(ts) { const d = new Date(ts); return d.getFullYear() + "-" + (d.getMonth() + 1) + "-" + d.getDate(); }

export function stats() {
  const s = shared();
  const Q = window.QUESTIONS || [];
  const ids = new Set(Q.map(q => String(q.id)));
  const attemptedIds = Object.keys(s.answers).filter(id => ids.has(String(id)));
  const correct = attemptedIds.filter(id => s.answers[id].correct).length;
  const today = dayKey(Date.now());
  const todayCount = pro().events.filter(e => dayKey(e.ts) === today).length;
  return {
    total: Q.length,
    attempted: attemptedIds.length,
    correct,
    accuracy: attemptedIds.length ? correct / attemptedIds.length : null,
    bookmarks: s.bookmarks.length,
    todayCount,
    streak: streakDays(),
  };
}

export function streakDays() {
  const days = new Set(pro().events.map(e => dayKey(e.ts)));
  // count legacy answers with parseable timestamps too
  const s = shared();
  Object.values(s.answers).forEach(a => { const t = Date.parse(a.at); if (!isNaN(t)) days.add(dayKey(t)); });
  let streak = 0;
  const d = new Date();
  if (!days.has(dayKey(d.getTime()))) d.setDate(d.getDate() - 1); // today not done yet: count from yesterday
  while (days.has(dayKey(d.getTime()))) { streak++; d.setDate(d.getDate() - 1); }
  return streak;
}

export function exportAll() {
  return JSON.stringify({ shared: shared(), pro: pro(), exportedAt: new Date().toISOString(), app: "obgyn-pro" }, null, 2);
}
export function importAll(json) {
  const data = JSON.parse(json);
  if (data.shared) { const s = data.shared; s.answers ||= {}; s.bookmarks ||= []; saveShared(s); }
  if (data.pro) savePro(Object.assign({}, PRO_DEFAULTS, data.pro));
}

// gamify.js — XP, levels, badges, daily challenge, weekly goal.
// Everything is derived from the answer-event log and shared state, so it can never double-count.
import { shared, pro, patchPro, dayKey } from "./store.js";
import { Q, topicFor } from "./data.js";

export function xpEvents() {
  const p = pro();
  const byQ = {};
  let xp = 0;
  const parts = [];
  p.events.slice().sort((a, b) => a.ts - b.ts).forEach(e => {
    const prev = byQ[e.id];
    if (!prev) {
      const v = e.c ? 10 : 3;
      xp += v; parts.push({ ts: e.ts, v, kind: "first" });
    } else if (!prev.bestCorrect && e.c) {
      xp += 5; parts.push({ ts: e.ts, v: 5, kind: "comeback" });
    }
    byQ[e.id] = { bestCorrect: (prev && prev.bestCorrect) || !!e.c };
  });
  return { xp, parts };
}

export function xpInfo() {
  const { xp } = xpEvents();
  const reviews = pro().srLog ? pro().srLog.length : 0;
  const total = xp + reviews * 2;
  // level thresholds: level n needs 100+50*(n-1) cumulative step
  let level = 1, need = 100, acc = 0;
  while (total >= acc + need) { acc += need; level++; need = 100 + 50 * (level - 1); }
  return { total, level, intoLevel: total - acc, levelNeed: need };
}

export const BADGES = [
  { id: "first-step", name: "First step", desc: "Answer your first question", icon: "①", check: c => c.attempted >= 1 },
  { id: "ten", name: "Warming up", desc: "Answer 10 questions", icon: "⑩", check: c => c.attempted >= 10 },
  { id: "fifty", name: "Getting serious", desc: "Answer 50 questions", icon: "★", check: c => c.attempted >= 50 },
  { id: "century", name: "Century", desc: "Answer 100 questions", icon: "💯", check: c => c.attempted >= 100 },
  { id: "half-bank", name: "Halfway there", desc: "Answer half the bank (151)", icon: "◑", check: c => c.attempted >= 151 },
  { id: "full-bank", name: "Bank completed", desc: "Answer all 302 questions", icon: "🏆", check: c => c.attempted >= 302 },
  { id: "sharp-80", name: "Sharp", desc: "Reach 80% accuracy with 50+ answers", icon: "◎", check: c => c.attempted >= 50 && c.accuracy >= 0.8 },
  { id: "streak-3", name: "3-day streak", desc: "Study 3 days in a row", icon: "🔥", check: c => c.streak >= 3 },
  { id: "streak-7", name: "Weekly streak", desc: "Study 7 days in a row", icon: "🔥", check: c => c.streak >= 7 },
  { id: "streak-30", name: "Unstoppable", desc: "Study 30 days in a row", icon: "🌟", check: c => c.streak >= 30 },
  { id: "goal-smasher", name: "Goal smasher", desc: "Reach your daily goal", icon: "🎯", check: c => c.goalReached },
  { id: "bookworm", name: "Bookworm", desc: "Bookmark 10 questions", icon: "☆", check: c => c.bookmarks >= 10 },
  { id: "note-taker", name: "Note taker", desc: "Write 5 notes", icon: "✎", check: c => c.notes >= 5 },
  { id: "reviewer", name: "Reviewer", desc: "Complete 25 flashcard reviews", icon: "▣", check: c => c.reviews >= 25 },
  { id: "deck-master", name: "Deck master", desc: "Get 50 cards to a 3-week interval", icon: "❖", check: c => c.mastered >= 50 },
  { id: "comeback", name: "Comeback", desc: "Turn 10 wrong answers into correct ones", icon: "↻", check: c => c.comebacks >= 10 },
  { id: "exam-ready", name: "Exam ready", desc: "Complete a full practice exam", icon: "⏱", check: c => c.exams >= 1 },
  { id: "case-solver", name: "Case solver", desc: "Finish a clinical case", icon: "⚕", check: c => c.cases >= 1 },
];

export function badgeContext() {
  const s = shared();
  const p = pro();
  const ids = new Set(Q.map(q => String(q.id)));
  const attemptedIds = Object.keys(s.answers).filter(id => ids.has(String(id)));
  const correct = attemptedIds.filter(id => s.answers[id].correct).length;
  const today = dayKey(Date.now());
  const todayCount = p.events.filter(e => dayKey(e.ts) === today).length;
  // comebacks: questions answered wrong at least once, now correct
  const byQ = {};
  p.events.slice().sort((a, b) => a.ts - b.ts).forEach(e => {
    const prev = byQ[e.id] || { wrong: false, fixed: false };
    if (!prev.wrong && !e.c) prev.wrong = true;
    else if (prev.wrong && e.c) prev.fixed = true;
    byQ[e.id] = prev;
  });
  const comebacks = Object.values(byQ).filter(v => v.fixed).length;
  const mastered = Object.values(p.sr || {}).filter(c => c.interval >= 21).length;
  return {
    attempted: attemptedIds.length,
    accuracy: attemptedIds.length ? correct / attemptedIds.length : 0,
    streak: 0, // filled by caller via stats()
    goalReached: todayCount >= p.dailyGoal,
    bookmarks: s.bookmarks.length,
    notes: Object.keys(p.notes).length,
    reviews: (p.srLog || []).length,
    mastered,
    comebacks,
    exams: (p.exams || []).length,
    cases: (p.casesDone || []).length,
  };
}

// returns newly unlocked badges and records them
export function checkBadges(streak) {
  const p = pro();
  const ctx = badgeContext();
  ctx.streak = streak;
  const owned = new Set(p.badges.map(b => b.id));
  const fresh = [];
  BADGES.forEach(b => {
    if (!owned.has(b.id) && b.check(ctx)) {
      fresh.push(b);
      p.badges.push({ id: b.id, at: Date.now() });
    }
  });
  if (fresh.length) patchPro({ badges: p.badges });
  return fresh;
}

// Daily challenge — deterministic per date, always completable
export function dailyChallenge() {
  const p = pro();
  const today = dayKey(Date.now());
  const seed = [...today].reduce((a, c) => a + c.charCodeAt(0), 0);
  const todayEvents = p.events.filter(e => dayKey(e.ts) === today);
  const challenges = [
    { kind: "answer", n: 15, text: "Answer 15 questions today", prog: todayEvents.length },
    { kind: "correct", n: 10, text: "Get 10 correct answers today", prog: todayEvents.filter(e => e.c).length },
    { kind: "review", n: 10, text: "Review 10 flashcards today", prog: (p.srLog || []).filter(r => dayKey(r.ts) === today).length },
    { kind: "unanswered", n: 8, text: "Try 8 questions you have never answered", prog: null }, // computed below
  ];
  const ch = challenges[seed % challenges.length];
  if (ch.kind === "unanswered") {
    const firstToday = new Set(todayEvents.map(e => e.id));
    const ever = {};
    p.events.forEach(e => { if (dayKey(e.ts) !== today && !ever[e.id]) ever[e.id] = true; });
    const s = shared();
    ch.prog = [...firstToday].filter(id => !ever[id] && !(s.answers[id] && s.answers[id].at && dayKey(Date.parse(s.answers[id].at)) !== today)).length;
  }
  ch.done = ch.prog >= ch.n;
  return ch;
}

export function weeklyGoal() {
  const p = pro();
  const now = new Date();
  const day = (now.getDay() + 6) % 7; // Monday start
  const monday = new Date(now); monday.setDate(now.getDate() - day); monday.setHours(0, 0, 0, 0);
  const count = p.events.filter(e => e.ts >= monday.getTime()).length;
  return { count, goal: 100, pct: Math.min(1, count / 100) };
}

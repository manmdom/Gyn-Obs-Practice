// sr.js — flashcards + SM-2 spaced repetition.
// Cards are generated only from existing bank content (stems, answers, high-yield notes, pearls) — no new medical text.
import { Q, esc, topicFor } from "./data.js";
import { pro, savePro, dayKey } from "./store.js";

// Deterministic generated card ids: "q<id>-qa" (stem -> answer+why), "q<id>-hy" (chapter prompt -> high-yield/pearl)
export function generatedCards() {
  const cards = [];
  Q.forEach(q => {
    const t = topicFor(q);
    cards.push({
      id: "q" + q.id + "-qa", qid: q.id, kind: "qa",
      front: q.stem,
      back: q.options[q.answer] + "\n\n" + q.why,
      tag: q.chapter, topic: t ? t.label : null, area: q.area,
    });
    const fact = q.hy || q.pearl;
    if (fact) cards.push({
      id: "q" + q.id + "-hy", qid: q.id, kind: "fact",
      front: "Key fact — " + q.chapter + (t ? " (" + t.label + ")" : "") + ":\nwhat should you remember from: " + q.stem.slice(0, 140) + (q.stem.length > 140 ? "…" : ""),
      back: fact,
      tag: q.chapter, topic: t ? t.label : null, area: q.area,
    });
  });
  return cards;
}

export function allCards() {
  const p = pro();
  const custom = (p.customCards || []).map(c => ({ ...c, custom: true, tag: "Custom", area: "Custom" }));
  return generatedCards().concat(custom);
}

const DAY = 86400000;
const NEW_PER_DAY = 20;

// SM-2 state per card: {ef, rep, interval(days), due(ts), lapses}
export function srState() { return pro().sr || {}; }

export function queue() {
  const p = pro();
  const sr = p.sr || {};
  const now = Date.now();
  const today = dayKey(now);
  const introducedToday = (p.srLog || []).filter(r => dayKey(r.ts) === today && r.first).length;
  const newAllowance = Math.max(0, NEW_PER_DAY - introducedToday);
  const cards = allCards();
  const due = [], fresh = [];
  cards.forEach(c => {
    const s = sr[c.id];
    if (!s) fresh.push(c);
    else if (s.due <= now) due.push(c);
  });
  // stable order: due first (most overdue first), then new
  due.sort((a, b) => (sr[a.id].due) - (sr[b.id].due));
  return { due, fresh: fresh.slice(0, newAllowance), totalNew: fresh.length, totalCards: cards.length };
}

// grade: 0 again, 1 hard, 2 good, 3 easy  → SM-2 quality 2,3,4,5
export function review(cardId, grade) {
  const p = pro();
  p.sr ||= {}; p.srLog ||= [];
  const q = [2, 3, 4, 5][grade];
  const now = Date.now();
  const s = p.sr[cardId] || { ef: 2.5, rep: 0, interval: 0, due: now, lapses: 0 };
  const first = !p.sr[cardId];
  if (q < 3) {
    s.rep = 0; s.interval = grade === 0 ? 0 : 1; s.lapses++;
    s.due = now + (grade === 0 ? 10 * 60000 : DAY); // again: 10 minutes
  } else {
    s.rep++;
    s.interval = s.rep === 1 ? 1 : s.rep === 2 ? 6 : Math.round(s.interval * s.ef);
    if (grade === 1) s.interval = Math.max(1, Math.round(s.interval * 1.2 / 2));
    if (grade === 3) s.interval = Math.round(s.interval * s.ef * 1.3);
    s.due = now + s.interval * DAY;
  }
  s.ef = Math.max(1.3, s.ef + (0.1 - (5 - q) * (0.08 + (5 - q) * 0.02)));
  p.sr[cardId] = s;
  p.srLog.push({ id: cardId, g: grade, ts: now, first });
  if (p.srLog.length > 5000) p.srLog = p.srLog.slice(-5000);
  savePro(p);
}

export function srStats() {
  const p = pro();
  const sr = p.sr || {};
  const vals = Object.values(sr);
  const log = p.srLog || [];
  const good = log.filter(r => r.g >= 2).length;
  return {
    learned: vals.length,
    mastered: vals.filter(s => s.interval >= 21).length,
    learning: vals.filter(s => s.interval < 21).length,
    lapses: vals.reduce((a, s) => a + s.lapses, 0),
    reviews: log.length,
    retention: log.length ? good / log.length : null,
    dueToday: queue().due.length,
  };
}

export function addCustomCard(front, back) {
  const p = pro();
  p.customCards ||= [];
  const id = "custom-" + Date.now().toString(36);
  p.customCards.push({ id, front, back });
  savePro(p);
  return id;
}
export function deleteCustomCard(id) {
  const p = pro();
  p.customCards = (p.customCards || []).filter(c => c.id !== id);
  if (p.sr) delete p.sr[id];
  savePro(p);
}
export { esc };

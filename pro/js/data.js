// data.js — question-bank helpers (never mutates window.QUESTIONS).
export const Q = Array.isArray(window.QUESTIONS) ? window.QUESTIONS : [];
export const MEDIA = window.MEDIA || { figs: {}, ai: {}, special: {}, videos: [] };
export const VIDEO_RULES = window.VIDEO_RULES || [];
const TOPICS = Array.isArray(window.CURRICULUM_TOPICS) ? window.CURRICULUM_TOPICS : [];

const topicOf = {};
TOPICS.forEach(t => (t.chapters || []).forEach(pair => { topicOf[pair[0] + "|" + pair[1]] = t; }));
export const topicFor = q => topicOf[q.area + "|" + q.chapter] || null;
export const topics = TOPICS;
// Discipline shown/filtered in Pro: a question in a lecture topic belongs to that topic's lecture discipline;
// questions outside the curriculum keep their question-bank area. Question data is never changed.
export const discOf = q => { const t = topicFor(q); return t ? t.group : q.area; };

export const byId = id => Q.find(q => String(q.id) === String(id));
export const chapters = [...new Set(Q.map(q => q.chapter).filter(Boolean))].sort((a, b) => a.localeCompare(b));

export const esc = v => String(v ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

const GENERIC_WRONG = /^(Incorrect for this question\.|Does not fit the features described\.)$/;
export const hasSpecificWrong = (q, i) => i !== q.answer && !!(q.wrong || [])[i] && !GENERIC_WRONG.test(String(q.wrong[i]).trim());

export function figFor(q) {
  if (MEDIA.special && MEDIA.special[q.id]) return MEDIA.special[q.id];
  if (MEDIA.ai && MEDIA.ai[q.id]) return { src: MEDIA.ai[q.id], alt: "AI-generated illustration related to this question", caption: "AI-generated illustration, may be simplified.", credit: "", licence: "", url: "", ai: true };
  const c = MEDIA.figs && MEDIA.figs[q.id];
  return c ? { src: c.src, alt: "Illustration related to this question: " + c.title, caption: "Illustration related to the topic of this question.", credit: c.credit, licence: c.licence, url: c.url } : null;
}
export function videosFor(q) {
  const ch = q.orig || q.chapter, text = q.stem + " " + (q.options || []).join(" "), out = [], vids = MEDIA.videos || [];
  const add = v => { if (v && !out.includes(v)) out.push(v); };
  VIDEO_RULES.forEach(r => { if (r.chapters.includes(ch)) r.vids.forEach(t => add(vids.find(x => x.title === t))); });
  if (ch === "Ovarian cancer" || ch === "Ovarian tumours" || (ch === "Gynaecological oncology" && /ovar/i.test(text))) vids.forEach(v => { if (/ovarian cancer/i.test(v.title)) add(v); });
  if (/candid|thrush|curdy/i.test(text)) add(vids.find(v => v.title === "Candidal infections"));
  if (/syphilis|treponema/i.test(text)) add(vids.find(v => v.title === "Syphilis"));
  return out;
}
export const resolveMediaSrc = src => src && !/^(https?:)?\//.test(src) && !src.startsWith("assets/") ? src : (src && src.startsWith("assets/") ? "../" + src : src);

// accuracy per topic/chapter from shared answers
export function accuracyBy(keyFn, minN = 3) {
  const s = JSON.parse(localStorage.getItem("obgyn_master_v2_state") || "{}");
  const answers = s.answers || {};
  const buckets = {};
  Q.forEach(q => {
    const a = answers[q.id]; if (!a) return;
    const k = keyFn(q); if (!k) return;
    (buckets[k] ||= { n: 0, right: 0, q });
    buckets[k].n++; if (a.correct) buckets[k].right++;
  });
  return Object.entries(buckets).map(([k, v]) => ({ key: k, n: v.n, right: v.right, acc: v.right / v.n, sample: v.q })).filter(b => b.n >= minN);
}
export function weakestTopics(limit = 5, minN = 3) {
  return accuracyBy(q => { const t = topicFor(q); return t ? t.label : q.area + " · " + q.chapter; }, minN)
    .filter(b => b.acc < 0.7)
    .sort((a, b) => a.acc - b.acc || b.n - a.n)
    .slice(0, limit);
}
export function recentTopics(limit = 4) {
  const s = JSON.parse(localStorage.getItem("obgyn_master_v2_state") || "{}");
  const answers = s.answers || {};
  const seen = [];
  Object.entries(answers)
    .map(([id, a]) => ({ id, t: Date.parse(a.at) || 0, q: byId(id) }))
    .filter(x => x.q && x.t)
    .sort((a, b) => b.t - a.t)
    .forEach(x => {
      const t = topicFor(x.q);
      const label = t ? t.label : x.q.area + " · " + x.q.chapter;
      if (!seen.find(s2 => s2.label === label)) seen.push({ label, q: x.q });
    });
  return seen.slice(0, limit);
}

// views/analytics.js — performance analytics + personalized recommendations (data-only, works without AI).
import { Q, esc, topicFor, discOf, accuracyBy } from "../data.js";
import { pro, shared, dayKey } from "../store.js";
import { meter } from "../components.js";
import { queue } from "../sr.js";

function weeklyTrend() {
  const p = pro();
  const weeks = {};
  p.events.forEach(e => {
    const d = new Date(e.ts);
    const day = (d.getDay() + 6) % 7;
    const monday = new Date(d); monday.setDate(d.getDate() - day); monday.setHours(0, 0, 0, 0);
    const k = monday.getTime();
    (weeks[k] ||= { n: 0, c: 0 });
    weeks[k].n++; if (e.c) weeks[k].c++;
  });
  return Object.entries(weeks).sort((a, b) => a[0] - b[0]).slice(-8).map(([k, v]) => ({
    label: new Date(Number(k)).toLocaleDateString(undefined, { month: "short", day: "numeric" }),
    n: v.n, acc: v.n ? v.c / v.n : 0,
  }));
}

export function recommendations() {
  const recs = [];
  const s = shared();
  const p = pro();
  const weak = accuracyBy(q => { const t = topicFor(q); return t ? t.label : q.area + " · " + q.chapter; }, 3)
    .filter(b => b.acc < 0.7).sort((a, b) => a.acc - b.acc)[0];
  if (weak) {
    const t = (window.CURRICULUM_TOPICS || []).find(t2 => t2.label === weak.key);
    recs.push({ text: `Your weakest topic is "${weak.key}" (${Math.round(weak.acc * 100)}%). Practise it now.`, href: t ? "#/practice?topic=" + t.id : "#/practice?status=incorrect" });
  }
  const incorrect = Object.entries(s.answers).filter(([, a]) => !a.correct).length;
  if (incorrect >= 5) recs.push({ text: `You have ${incorrect} questions answered wrong. A short mistakes session pays off fast.`, href: "#/practice?status=incorrect" });
  const due = queue().due.length + queue().fresh.length;
  if (due > 0) recs.push({ text: `${due} flashcards are ready (due + new today). A 5-minute review keeps memory fresh.`, href: "#/cards" });
  const exams = (p.exams || []).length;
  const attempted = Object.keys(s.answers).length;
  if (!exams && attempted >= 30) recs.push({ text: "You have answered 30+ questions. Try a 20-question timed exam to test yourself under pressure.", href: "#/exam" });
  const never = Q.filter(q => !s.answers[q.id]).length;
  if (never) recs.push({ text: `${never} questions are still untouched. Keep moving through the bank.`, href: "#/practice?status=unanswered" });
  if (!recs.length) recs.push({ text: "Everything is on track. Keep the streak alive today.", href: "#/practice" });
  return recs.slice(0, 4);
}

export function renderAnalytics(view) {
  const s = shared();
  const p = pro();
  const ids = new Set(Q.map(q => String(q.id)));
  const attempted = Object.keys(s.answers).filter(id => ids.has(String(id)));
  const correct = attempted.filter(id => s.answers[id].correct).length;
  const byArea = accuracyBy(q => discOf(q), 1);
  const byTopic = accuracyBy(q => { const t = topicFor(q); return t ? t.label : null; }, 1).sort((a, b) => b.n - a.n);
  const times = p.events.filter(e => e.ms > 0).map(e => e.ms);
  const avgTime = times.length ? Math.round(times.reduce((a, b) => a + b, 0) / times.length / 1000) : null;
  // repeated mistakes: questions wrong more than once in the event log
  const wrongCount = {};
  p.events.forEach(e => { if (!e.c) wrongCount[e.id] = (wrongCount[e.id] || 0) + 1; });
  const repeated = Object.entries(wrongCount).filter(([, n]) => n >= 2).length;
  const trend = weeklyTrend();
  const retention = p.srLog && p.srLog.length ? p.srLog.filter(r => r.g >= 2).length / p.srLog.length : null;

  view.innerHTML = `
    <div class="grid cards-4">
      <div class="card stat"><strong>${attempted.length} / ${Q.length}</strong><span>Completion</span><small>${Math.round(attempted.length / Q.length * 100)}% of the bank</small></div>
      <div class="card stat"><strong class="accent">${attempted.length ? Math.round(correct / attempted.length * 100) + "%" : "—"}</strong><span>Overall accuracy</span><small>${correct} correct</small></div>
      <div class="card stat"><strong>${avgTime == null ? "—" : avgTime + "s"}</strong><span>Avg time per question</span><small>from timed answers</small></div>
      <div class="card stat"><strong>${repeated}</strong><span>Repeated mistakes</span><small>questions missed 2+ times</small></div>
    </div>

    <div class="section-title"><h2>Accuracy by discipline</h2></div>
    <div class="card"><div class="row-list">
      ${byArea.map(b => `<div class="row-item" style="cursor:default"><div class="grow"><b>${esc(b.key)}</b><small>${b.right}/${b.n}</small></div>${meter(b.acc)}<small>${Math.round(b.acc * 100)}%</small></div>`).join("") || `<div class="empty">No answers yet.</div>`}
    </div></div>

    <div class="section-title"><h2>Accuracy over time</h2><small>weekly</small></div>
    <div class="card">
      ${trend.length ? `<div style="display:flex;align-items:flex-end;gap:10px;height:120px;padding:6px 2px">
        ${trend.map(w => `<div style="flex:1;display:flex;flex-direction:column;align-items:center;gap:6px;height:100%;justify-content:flex-end">
          <small>${Math.round(w.acc * 100)}%</small>
          <div style="width:100%;max-width:44px;height:${Math.max(4, Math.round(w.acc * 80))}px;background:linear-gradient(180deg,var(--teal),var(--blue));border-radius:6px"></div>
          <small style="color:var(--faint)">${esc(w.label)}</small></div>`).join("")}
      </div>` : `<div class="empty">Answer questions on different weeks to see your trend.</div>`}
    </div>

    <div class="section-title"><h2>Topic breakdown</h2><small>curriculum topics you have touched</small></div>
    <div class="card"><div class="row-list">
      ${byTopic.slice(0, 20).map(b => `<div class="row-item" style="cursor:default"><div class="grow"><b dir="auto">${esc(b.key)}</b><small>${b.right}/${b.n} correct</small></div>${meter(b.acc)}<small>${Math.round(b.acc * 100)}%</small></div>`).join("") || `<div class="empty">No answers yet.</div>`}
    </div></div>

    <div class="section-title"><h2>Revision effectiveness</h2></div>
    <div class="card"><div class="row-list">
      <div class="row-item" style="cursor:default"><div class="grow"><b>Flashcard retention</b><small>${(p.srLog || []).length} reviews</small></div>${meter(retention || 0)}<small>${retention == null ? "—" : Math.round(retention * 100) + "%"}</small></div>
      <div class="row-item" style="cursor:default"><div class="grow"><b>Exams taken</b><small>${(p.exams || []).length} recorded</small></div>${(p.exams || []).length ? `<small>latest ${Math.round(p.exams[p.exams.length - 1].correct / p.exams[p.exams.length - 1].n * 100)}%</small>` : `<small>—</small>`}</div>
    </div></div>

    <div class="section-title"><h2>Recommended next steps</h2></div>
    <div class="card"><div class="row-list">
      ${recommendations().map(r => `<a class="row-item" href="${r.href}"><div class="grow"><b dir="auto">${esc(r.text)}</b></div><span class="tag">Go →</span></a>`).join("")}
    </div></div>`;
}

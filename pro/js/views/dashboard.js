// views/dashboard.js
import { stats, pro, patchPro } from "../store.js";
import { Q, esc, weakestTopics, recentTopics, topicFor } from "../data.js";
import { ring, meter, el } from "../components.js";
import { xpInfo, dailyChallenge, weeklyGoal } from "../gamify.js";
import { recommendations } from "./analytics.js";

export function renderDashboard(view) {
  const s = stats();
  const p = pro();
  const weak = weakestTopics(4);
  const recent = recentTopics(4);
  const goalPct = Math.min(1, s.todayCount / p.dailyGoal);
  const accPct = s.accuracy == null ? 0 : s.accuracy;
  const xp = xpInfo();
  const ch = dailyChallenge();
  const week = weeklyGoal();

  view.innerHTML = `
    <div class="dash-head">
      <h2>Welcome back, doctor</h2>
      <span class="tag">${s.attempted} / ${s.total} questions attempted</span>
    </div>
    <div class="grid cards-4">
      <div class="card stat">${ring(s.attempted / s.total, 84)}<span>Overall progress</span><small>${s.total - s.attempted} questions to go</small></div>
      <div class="card stat"><strong class="accent">${s.accuracy == null ? "—" : Math.round(s.accuracy * 100) + "%"}</strong><span>Accuracy</span><small>${s.correct} correct of ${s.attempted} answered</small></div>
      <div class="card stat"><strong><span class="streak-flame">🔥</span> ${s.streak}</strong><span>Day streak</span><small>${s.streak ? "Keep it going today" : "Answer one question to start"}</small></div>
      <div class="card stat"><strong>${s.todayCount} / ${p.dailyGoal}</strong><span>Today's goal</span>
        <div class="goal-line">${meter(goalPct)}</div>
        <small>${s.todayCount >= p.dailyGoal ? "Goal reached, well done" : "questions answered today"}</small></div>
    </div>

    <div class="grid cards-4" style="margin-top:14px">
      <div class="card stat"><strong class="accent">${xp.total} XP</strong><span>Level ${xp.level}</span>
        <div class="goal-line">${meter(xp.intoLevel / xp.levelNeed)}</div>
        <small>${xp.intoLevel}/${xp.levelNeed} XP to level ${xp.level + 1}</small></div>
      <div class="card stat"><strong>${Math.min(ch.prog, ch.n)} / ${ch.n}</strong><span>Daily challenge</span><small>${esc(ch.text)}${ch.done ? " · done ✓" : ""}</small></div>
      <div class="card stat"><strong>${week.count} / ${week.goal}</strong><span>Weekly goal</span>
        <div class="goal-line">${meter(week.pct)}</div>
        <small>questions this week</small></div>
      <div class="card stat"><strong>${p.badges.length}</strong><span>Badges</span><small><a href="#/badges">Open achievements →</a></small></div>
    </div>

    <div class="section-title"><h2>Continue learning</h2></div>
    <div class="grid cards-2">
      <div class="card">
        <h3>Next up</h3>
        ${nextUpHtml()}
        <div style="margin-top:12px;display:flex;gap:8px;flex-wrap:wrap">
          <a class="btn btn-primary" href="#/practice">Resume practice</a>
          <a class="btn btn-ghost" href="#/practice?status=unanswered">Unanswered questions</a>
        </div>
      </div>
      <div class="card">
        <h3>Weakest topics</h3>
        ${weak.length ? `<div class="row-list">` + weak.map(w => `
          <div class="row-item" data-goto="${esc(w.key)}">
            <div class="grow"><b dir="auto">${esc(w.key)}</b><small>${w.right}/${w.n} correct</small></div>
            ${meter(w.acc)}<small>${Math.round(w.acc * 100)}%</small>
          </div>`).join("") + `</div>`
        : `<div class="empty">Answer a few questions and your weak topics will appear here.</div>`}
      </div>
    </div>

    <div class="section-title"><h2>Recommended for you</h2><small>from your own data</small></div>
    <div class="card"><div class="row-list">
      ${recommendations().slice(0, 3).map(r => `<a class="row-item" href="${r.href}"><div class="grow"><b dir="auto">${esc(r.text)}</b></div><span class="tag">Go →</span></a>`).join("")}
    </div></div>

    <div class="section-title"><h2>Recently studied</h2></div>
    <div class="card">
      ${recent.length ? `<div class="row-list">` + recent.map(r => {
        const t = topicFor(r.q);
        return `<div class="row-item" data-goto="${esc(r.label)}">
          <div class="grow"><b dir="auto">${esc(r.label)}</b><small>${esc(r.q.area)} · ${esc(r.q.kind)}${t ? " · curriculum topic " + t.id : ""}</small></div>
          <span class="tag ${r.q.area === "Obstetrics" ? "obs" : "gyn"}">${esc(r.q.area)}</span>
        </div>`; }).join("") + `</div>`
      : `<div class="empty">Nothing studied yet. Start with any topic in Practice.</div>`}
    </div>
    <p class="kbd-hint">Shortcuts: <kbd>1</kbd>–<kbd>5</kbd> answer · <kbd>←</kbd><kbd>→</kbd> move · <kbd>b</kbd> bookmark · <kbd>/</kbd> search · <kbd>n</kbd> note</p>
  `;

  view.querySelectorAll("[data-goto]").forEach(item => item.addEventListener("click", () => {
    const label = item.dataset.goto;
    const t = (window.CURRICULUM_TOPICS || []).find(t2 => t2.label === label);
    if (t) location.hash = "#/practice?topic=" + t.id;
    else {
      const ch = label.split(" · ")[1];
      const q = Q.find(q2 => q2.chapter === ch);
      if (q) location.hash = "#/practice?area=" + encodeURIComponent(q.area) + "&chapter=" + encodeURIComponent(ch);
    }
  }));

  if (!p.seenDashboard) patchPro({ seenDashboard: true });
}

function nextUpHtml() {
  const s = JSON.parse(localStorage.getItem("obgyn_master_v2_state") || "{}");
  const answers = s.answers || {};
  const next = Q.find(q => !answers[q.id]);
  if (!next) return `<p>Every question is answered. Review your weak topics or reset progress in Settings.</p>`;
  const t = topicFor(next);
  return `<div class="row-item"><div class="grow"><b dir="auto">Question ${next.id}</b><small>${esc(next.area)} · ${esc(next.kind)} · ${esc(next.chapter)}${t ? " · " + esc(t.label) : ""}</small></div></div>`;
}

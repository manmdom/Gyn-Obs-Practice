// views/exam.js — timed exam simulator with detailed results.
import { Q, esc, topicFor, topics, discOf, hasSpecificWrong } from "../data.js";
import { shared, recordAnswer, pro, savePro, stats } from "../store.js";
import { figHtml, vidsHtml, bindLightbox, toast, LETTERS, meter } from "../components.js";
import { checkBadges } from "../gamify.js";

let exam = null;   // {qs:[{q,map}], answers:[i|null], marked:Set, i, startTs, endTs, limit, timer}
let timerId = null;

export function examCleanup() { if (timerId) { clearInterval(timerId); timerId = null; } }

const shuffle = arr => { const a = arr.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };

export function renderExam(view, params) {
  examCleanup();
  if (params.get("results")) { showStoredResults(view, Number(params.get("results"))); return; }
  exam = null;

  view.innerHTML = `
    <div class="card">
      <h3 style="margin-top:0">Set up your exam</h3>
      <div class="filters">
        <div class="field"><label>Discipline</label><select id="x-area" class="input">
          <option value="all">All</option><option>Obstetrics</option><option>Gynecology</option></select></div>
        <div class="field"><label>Type</label><select id="x-kind" class="input">
          <option value="all">MCQ + EMQ</option><option>MCQ</option><option>EMQ</option></select></div>
        <div class="field"><label>Topic</label><select id="x-topic" class="input"></select></div>
        <div class="field"><label>Questions</label><select id="x-n" class="input">
          <option>10</option><option selected>20</option><option>30</option><option>50</option><option>100</option></select></div>
        <div class="field"><label>Minutes per question</label><select id="x-mpq" class="input">
          <option value="1">1.0</option><option value="1.2" selected>1.2</option><option value="1.5">1.5</option><option value="2">2.0</option></select></div>
      </div>
      <p style="color:var(--muted);font-size:13px">Questions and answer order are randomized. Original explanations are shown in the results review. Nothing here changes the question bank.</p>
      <button class="btn btn-primary" id="x-start">Start exam</button>
    </div>
    ${examHistoryHtml()}`;

  // Topic options mirror the Discipline and Type picks: only topics with at
  // least one question in the current pool are offered, with real counts.
  const topicSel = view.querySelector("#x-topic");
  const rebuildTopics = () => {
    const prev = topicSel.value || "all";
    const area = view.querySelector("#x-area").value;
    const kind = view.querySelector("#x-kind").value;
    const s = shared();
    const matchAK = q => (area === "all" || discOf(q) === area) && (kind === "all" || q.kind === kind);
    const count = pred => Q.filter(q => matchAK(q) && pred(q)).length;
    const groups = {};
    topics.forEach(t => (groups[t.group] ||= []).push(t));
    let html = `<option value="all">All topics (${count(() => true)})</option>`;
    for (const [g, arr] of Object.entries(groups)) {
      const opts = arr.map(t => {
        const n = count(q => topicFor(q) === t);
        return n ? `<option value="t:${t.id}">${t.id}. ${esc(t.label)} (${n})</option>` : "";
      }).join("");
      if (opts) html += `<optgroup label="${esc(g)} curriculum">${opts}</optgroup>`;
    }
    const nOut = count(q => !topicFor(q));
    if (nOut) html += `<option value="out">Outside curriculum (${nOut})</option>`;
    const nWeak = Q.filter(q => matchAK(q) && s.answers[q.id] && !s.answers[q.id].correct).length;
    if (nWeak) html += `<option value="weak">My weak topics (${nWeak})</option>`;
    topicSel.innerHTML = html;
    topicSel.value = [...topicSel.options].some(o => o.value === prev) ? prev : "all";
  };
  rebuildTopics();
  view.querySelector("#x-area").addEventListener("change", rebuildTopics);
  view.querySelector("#x-kind").addEventListener("change", rebuildTopics);

  view.querySelector("#x-start").addEventListener("click", () => {
    const area = view.querySelector("#x-area").value;
    const kind = view.querySelector("#x-kind").value;
    const topic = view.querySelector("#x-topic").value;
    const n = Number(view.querySelector("#x-n").value);
    const mpq = Number(view.querySelector("#x-mpq").value);
    startExam(view, { area, kind, topic, n, mpq });
  });
}

function poolFor(f) {
  const s = shared();
  let pool = Q.filter(q => {
    if (f.area !== "all" && discOf(q) !== f.area) return false;
    if (f.kind !== "all" && q.kind !== f.kind) return false;
    if (f.topic === "out") return !topicFor(q);
    if (f.topic.startsWith("t:")) return topicFor(q) === topics.find(t => "t:" + t.id === f.topic);
    return true;
  });
  if (f.topic === "weak") {
    pool = pool.filter(q => { const a = s.answers[q.id]; return a && !a.correct; });
  }
  return pool;
}

function startExam(view, f) {
  const pool = shuffle(poolFor(f)).slice(0, f.n);
  if (!pool.length) { toast("No questions match those filters"); return; }
  exam = {
    cfg: f,
    qs: pool.map(q => ({ q, map: shuffle(q.options.map((_, i) => i)) })),
    answers: pool.map(() => null),
    marked: new Set(),
    i: 0,
    startTs: Date.now(),
    limit: Math.round(pool.length * f.mpq * 60),
  };
  tick(view);
  timerId = setInterval(() => tick(view), 1000);
  showQuestion(view);
}

function tick(view) {
  if (!exam) return;
  const left = exam.limit - Math.floor((Date.now() - exam.startTs) / 1000);
  const el = view.querySelector("#x-timer");
  if (el) {
    const m = Math.max(0, Math.floor(left / 60)), s = Math.max(0, left % 60);
    el.textContent = m + ":" + String(s).padStart(2, "0");
    el.style.color = left < 60 ? "var(--red)" : "";
  }
  if (left <= 0) { toast("Time is up — exam submitted"); finishExam(view); }
}

function showQuestion(view) {
  const { q, map } = exam.qs[exam.i];
  const t = topicFor(q);
  const answeredCount = exam.answers.filter(a => a != null).length;
  view.innerHTML = `
    <div class="qbar">
      <span class="count">Question ${exam.i + 1} of ${exam.qs.length}</span>
      <span class="meter" style="flex:1"><i style="width:${exam.i / exam.qs.length * 100}%"></i></span>
      <span class="tag" id="x-timer">--:--</span>
    </div>
    <div class="qcard">
      <div class="qmeta">
        <span class="tag ${discOf(q) === "Obstetrics" ? "obs" : "gyn"}">${esc(discOf(q))}</span>
        <span class="tag">${esc(q.kind)}</span>
        <span class="tag" dir="auto">${esc(q.chapter)}</span>
        ${t ? `<span class="tag topic" dir="auto">${esc(t.label)}</span>` : ""}
      </div>
      <p class="qstem" dir="auto">${esc(q.stem)}</p>
      <div class="opts">${map.map((orig, pos) => `
        <button class="opt ${exam.answers[exam.i] === orig ? "correct" : ""}" data-o="${orig}">
          <span class="key">${LETTERS[pos]}</span><span dir="auto">${esc(q.options[orig])}</span></button>`).join("")}
      </div>
      <div class="qnav">
        <button class="btn btn-ghost" id="x-prev" ${exam.i === 0 ? "disabled" : ""}>← Prev</button>
        <button class="btn btn-ghost" id="x-mark">${exam.marked.has(exam.i) ? "⚑ Marked" : "⚐ Mark for review"}</button>
        <span class="spacer"></span>
        ${exam.i < exam.qs.length - 1 ? `<button class="btn btn-primary" id="x-next">Next →</button>` : `<button class="btn btn-primary" id="x-finish">Finish exam</button>`}
      </div>
    </div>
    <div class="card" style="margin-top:14px">
      <h3>Navigator · ${answeredCount}/${exam.qs.length} answered</h3>
      <div style="display:flex;flex-wrap:wrap;gap:6px" id="x-palette">
        ${exam.qs.map((_, i) => `<button class="icon-btn" style="width:34px;height:34px;font-size:12px;
          ${i === exam.i ? "border-color:var(--teal)" : ""}
          ${exam.answers[i] != null ? "background:var(--panel2)" : ""}
          ${exam.marked.has(i) ? "color:var(--gold)" : ""}" data-jump="${i}">${i + 1}${exam.marked.has(i) ? "⚑" : ""}</button>`).join("")}
      </div>
    </div>`;
  tick(view);

  view.querySelectorAll("[data-o]").forEach(btn => btn.addEventListener("click", () => {
    exam.answers[exam.i] = Number(btn.dataset.o);
    showQuestion(view);
  }));
  const prev = view.querySelector("#x-prev");
  if (prev) prev.addEventListener("click", () => { exam.i--; showQuestion(view); });
  const next = view.querySelector("#x-next");
  if (next) next.addEventListener("click", () => { exam.i++; showQuestion(view); });
  view.querySelector("#x-mark").addEventListener("click", () => {
    exam.marked.has(exam.i) ? exam.marked.delete(exam.i) : exam.marked.add(exam.i);
    showQuestion(view);
  });
  const finish = view.querySelector("#x-finish");
  if (finish) finish.addEventListener("click", () => confirmFinish(view));
  view.querySelectorAll("[data-jump]").forEach(btn => btn.addEventListener("click", () => { exam.i = Number(btn.dataset.jump); showQuestion(view); }));
}

function confirmFinish(view) {
  const unanswered = exam.answers.filter(a => a == null).length;
  const box = document.createElement("div");
  box.className = "lb";
  box.innerHTML = `<div class="card" style="max-width:420px">
    <h3 style="margin-top:0">Submit exam?</h3>
    <p style="color:var(--muted)">${unanswered ? unanswered + " question" + (unanswered === 1 ? " is" : "s are") + " still unanswered. " : ""}You cannot change answers after submitting.</p>
    <div style="display:flex;gap:8px"><button class="btn btn-primary" id="cf-yes">Submit</button>
    <button class="btn btn-ghost" id="cf-no">Keep going</button></div></div>`;
  box.querySelector("#cf-yes").addEventListener("click", () => { box.remove(); finishExam(view); });
  box.querySelector("#cf-no").addEventListener("click", () => box.remove());
  document.body.appendChild(box);
}

function finishExam(view) {
  if (!exam) return;
  examCleanup();
  exam.endTs = Date.now();
  const durationSec = Math.round((exam.endTs - exam.startTs) / 1000);
  // score + record every answer into shared progress and the event log
  let correct = 0;
  const perTopic = {};
  const items = exam.qs.map(({ q, map }, i) => {
    const choice = exam.answers[i];
    const ok = choice === q.answer;
    if (ok) correct++;
    const t = topicFor(q);
    const key = t ? t.label : q.area + " · " + q.chapter;
    (perTopic[key] ||= { n: 0, right: 0 });
    perTopic[key].n++; if (ok) perTopic[key].right++;
    if (choice != null) recordAnswer(q, choice, ok, 0);
    return { q, choice, ok };
  });
  const rec = {
    ts: exam.endTs, n: exam.qs.length, correct, durationSec,
    cfg: exam.cfg,
    perTopic,
    items: items.map(({ q, choice }) => ({ id: q.id, choice })),
  };
  const p = pro();
  p.exams ||= [];
  p.exams.push(rec);
  if (p.exams.length > 50) p.exams = p.exams.slice(-50);
  savePro(p);
  const fresh = checkBadges(stats().streak);
  exam = null;
  showResults(view, rec, fresh.map(b => b.name));
}

function showStoredResults(view, idx) {
  const rec = (pro().exams || [])[idx];
  if (!rec) { view.innerHTML = `<div class="empty">Exam record not found.</div>`; return; }
  showResults(view, rec, [], true);
}

export function showResults(view, rec, newBadges = [], stored = false) {
  const pct = Math.round(rec.correct / rec.n * 100);
  const m = Math.floor(rec.durationSec / 60), s = rec.durationSec % 60;
  const topicRows = Object.entries(rec.perTopic).sort((a, b) => a[1].right / a[1].n - b[1].right / b[1].n);
  const wrong = rec.items.filter(it => it.choice !== null && it.choice !== (Q.find(q => q.id === it.id) || {}).answer);
  const missed = rec.items.filter(it => it.choice === null);

  view.innerHTML = `
    <div class="grid cards-4">
      <div class="card stat"><strong class="accent">${rec.correct} / ${rec.n}</strong><span>Score</span><small>${pct}%</small></div>
      <div class="card stat"><strong>${m}:${String(s).padStart(2, "0")}</strong><span>Time spent</span><small>${(rec.durationSec / rec.n).toFixed(0)}s per question</small></div>
      <div class="card stat"><strong>${wrong.length}</strong><span>Incorrect</span><small>need revision</small></div>
      <div class="card stat"><strong>${missed.length}</strong><span>Unanswered</span><small>at submission</small></div>
    </div>
    ${newBadges.length ? `<div class="card" style="margin-top:14px;color:var(--gold);font-weight:700">Badge unlocked: ${newBadges.map(esc).join(", ")}</div>` : ""}
    <div class="section-title"><h2>Performance by topic</h2></div>
    <div class="card"><div class="row-list">
      ${topicRows.map(([k, v]) => `<div class="row-item" style="cursor:default">
        <div class="grow"><b dir="auto">${esc(k)}</b><small>${v.right}/${v.n} correct</small></div>
        ${meter(v.right / v.n)}<small>${Math.round(v.right / v.n * 100)}%</small></div>`).join("")}
    </div></div>
    <div class="section-title"><h2>Review all answers</h2><small>original explanations</small></div>
    <div id="x-review" class="grid"></div>
    <div style="margin-top:16px;display:flex;gap:8px">
      <a class="btn btn-primary" href="#/exam">New exam</a>
      <a class="btn btn-ghost" href="#/practice?status=incorrect">Practise mistakes</a>
    </div>`;

  const host = view.querySelector("#x-review");
  rec.items.forEach((it, idx2) => {
    const q = Q.find(q2 => String(q2.id) === String(it.id));
    if (!q) return;
    const ok = it.choice === q.answer;
    const wrongWhy = (q.wrong || []).map((w, i) => ({ w, i })).filter(x => hasSpecificWrong(q, x.i));
    const card = document.createElement("div");
    card.className = "qcard";
    card.innerHTML = `
      <div class="qmeta">
        <span class="tag" style="color:var(--${it.choice == null ? "gold" : ok ? "green" : "red"})">${it.choice == null ? "Unanswered" : ok ? "Correct" : "Incorrect"}</span>
        <span class="tag ${discOf(q) === "Obstetrics" ? "obs" : "gyn"}">${esc(discOf(q))}</span>
        <span class="tag">${esc(q.kind)}</span>
        <span class="tag" dir="auto">${esc(q.chapter)}</span>
        <span class="tag">#${q.id}</span>
      </div>
      <p class="qstem" dir="auto">${esc(q.stem)}</p>
      <div class="opts">${q.options.map((o, i) => `
        <button class="opt ${i === q.answer ? "correct" : it.choice === i ? "wrong" : "dim"}" disabled>
          <span class="key">${LETTERS[i]}</span><span dir="auto">${esc(o)}</span></button>`).join("")}
      </div>
      <div class="explain">
        <div class="ex-block"><h4>Explanation</h4><p dir="auto">${esc(q.why)}</p>${q.refs ? `<p class="refs" dir="auto">Source: ${esc(q.refs)}</p>` : ""}</div>
        ${wrongWhy.length ? `<div class="ex-block wrong-why"><h4>Why the other options are wrong</h4><ul>${wrongWhy.map(x => `<li dir="auto"><b>${LETTERS[x.i]}.</b> ${esc(x.w)}</li>`).join("")}</ul></div>` : ""}
        ${q.hy ? `<div class="ex-block hy"><h4>High-yield</h4><p dir="auto">${esc(q.hy)}</p></div>` : ""}
      </div>`;
    host.appendChild(card);
    bindLightbox(card);
  });
}

function examHistoryHtml() {
  const exams = (pro().exams || []).slice().reverse();
  if (!exams.length) return "";
  return `<div class="section-title"><h2>Past exams</h2></div><div class="row-list">
    ${exams.slice(0, 8).map((e, ri) => {
      const idx = (pro().exams || []).length - 1 - ri;
      return `<a class="row-item" href="#/exam?results=${idx}">
        <div class="grow"><b>${e.correct}/${e.n} · ${Math.round(e.correct / e.n * 100)}%</b>
        <small>${new Date(e.ts).toLocaleString()} · ${Math.floor(e.durationSec / 60)} min</small></div>
        ${meter(e.correct / e.n)}</a>`;
    }).join("")}</div>`;
}

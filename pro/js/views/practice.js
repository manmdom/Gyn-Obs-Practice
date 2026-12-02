// views/practice.js
import { shared, recordAnswer, toggleBookmark, isBookmarked, getNote, setNote, pushRecent, patchPro, pro } from "../store.js";
import { Q, esc, topicFor, topics, discOf, hasSpecificWrong } from "../data.js";
import { figHtml, vidsHtml, bindLightbox, toast, LETTERS, meter } from "../components.js";
import { checkBadges } from "../gamify.js";
import { stats } from "../store.js";

let f = { area: "all", kind: "all", topic: "all", status: "all", saved: "0" };
let list = [], idx = 0, answered = false, shownAt = 0;

export function renderPractice(view, params) {
  // restore or apply params
  const lp = pro().lastPractice;
  if (lp && lp.filters && !params.toString()) f = lp.filters;
  if (params.get("area")) f.area = params.get("area");
  if (params.get("kind")) f.kind = params.get("kind");
  if (params.get("topic")) { const tp = params.get("topic"); f.topic = /^\d+$/.test(tp) ? "t:" + tp : tp; }
  if (params.get("chapter")) {
    const ar = params.get("area") || f.area, ch = params.get("chapter");
    const q0 = Q.find(q => q.area === ar && q.chapter === ch), t0 = q0 && topicFor(q0);
    if (t0) { f.topic = "t:" + t0.id; f.area = t0.group; } else { f.topic = "out"; f.area = ar; }
  }
  if (params.get("status")) f.status = params.get("status");
  if (params.get("id")) { const i = list.findIndex(q => String(q.id) === params.get("id")); if (i >= 0) idx = i; }

  view.innerHTML = `
    <div class="card" style="margin-bottom:14px">
      <div class="filters">
        <div class="field"><label for="f-area">Discipline</label><select id="f-area" class="input">
          <option value="all">All</option><option>Obstetrics</option><option>Gynecology</option><option value="out">Outside curriculum</option></select></div>
        <div class="field"><label for="f-kind">Type</label><select id="f-kind" class="input">
          <option value="all">MCQ + EMQ</option><option>MCQ</option><option>EMQ</option></select></div>
        <div class="field"><label for="f-topic">Topic (curriculum order)</label><select id="f-topic" class="input"></select></div>
        <div class="field"><label for="f-status">Progress</label><select id="f-status" class="input">
          <option value="all">All</option><option value="unanswered">Unanswered</option><option value="correct">Correct</option><option value="incorrect">Incorrect</option></select></div>
        <div class="field"><label>&nbsp;</label><button id="f-saved" class="btn btn-ghost btn-sm">☆ Bookmarked only</button></div>
      </div>
    </div>
    <div class="qbar"><span class="count" id="q-count"></span>${""}<span class="meter" style="flex:1"><i id="q-meter"></i></span></div>
    <div id="q-host"></div>
    <div class="qnav">
      <button id="q-prev" class="btn btn-ghost">← Previous</button>
      <span class="spacer"></span>
      <button id="q-note" class="btn btn-ghost">✎ Note</button>
      <button id="q-bm" class="btn btn-ghost">☆</button>
      <button id="q-next" class="btn btn-primary">Next →</button>
    </div>`;

  const topicSel = view.querySelector("#f-topic");
  topicSel.innerHTML = topicOptions();
  syncFilterInputs(view);

  view.querySelector("#f-area").addEventListener("change", e => { f.area = e.target.value; rebuildTopics(view); refresh(view); });
  view.querySelector("#f-kind").addEventListener("change", e => { f.kind = e.target.value; rebuildTopics(view); refresh(view); });
  view.querySelector("#f-topic").addEventListener("change", e => {
    const v = e.target.value;
    if (v.startsWith("q:")) { // a named question under Outside curriculum: jump to it, keep the full list
      const id = v.slice(2);
      f.topic = "all";
      buildList();
      const i = list.findIndex(q => String(q.id) === id);
      if (i >= 0) idx = i;
      patchPro({ lastPractice: { filters: f, id: list[idx] ? list[idx].id : null } });
      syncFilterInputs(view);
      show(view);
      return;
    }
    f.topic = v; refresh(view);
  });
  view.querySelector("#f-status").addEventListener("change", e => { f.status = e.target.value; refresh(view); });
  view.querySelector("#f-saved").addEventListener("click", e => {
    f.saved = f.saved === "1" ? "0" : "1";
    e.target.classList.toggle("btn-primary", f.saved === "1");
    e.target.classList.toggle("btn-ghost", f.saved !== "1");
    refresh(view);
  });
  view.querySelector("#q-prev").addEventListener("click", () => move(view, -1));
  view.querySelector("#q-next").addEventListener("click", () => move(view, 1));
  view.querySelector("#q-bm").addEventListener("click", () => {
    const q = list[idx]; if (!q) return;
    const on = toggleBookmark(q.id);
    view.querySelector("#q-bm").textContent = on ? "★" : "☆";
    toast(on ? "Bookmarked" : "Bookmark removed");
  });
  view.querySelector("#q-note").addEventListener("click", () => openNote(view));

  refresh(view, true);
}

// Topic options mirror the current Discipline and Type filters: only topics
// with at least one matching question are offered, and counts are what the
// list will actually show.
function topicOptions() {
  const groups = {};
  topics.forEach(t => (groups[t.group] ||= []).push(t));
  // Outside curriculum: list each question by name, grouped under its bank area and chapter.
  if (f.area === "out") {
    const out = Q.filter(q => !topicFor(q) && (f.kind === "all" || q.kind === f.kind));
    let html = `<option value="all">All questions (${out.length})</option>`;
    const areas = [...new Set(out.map(q => q.area))].sort((a, b) => (a === "Obstetrics" ? -1 : b === "Obstetrics" ? 1 : a.localeCompare(b)));
    for (const ar of areas) {
      const chs = [...new Set(out.filter(q => q.area === ar).map(q => q.chapter))].sort((a, b) => a.localeCompare(b));
      for (const ch of chs) {
        const qs = out.filter(q => q.area === ar && q.chapter === ch).sort((a, b) => a.id - b.id);
        html += `<optgroup label="${esc(ar)} · ${esc(ch)} (${qs.length})">` + qs.map(q => {
          const stem = q.stem.length > 70 ? q.stem.slice(0, 70).trimEnd() + "…" : q.stem;
          return `<option value="q:${q.id}">#${q.id} ${esc(stem)}</option>`;
        }).join("") + `</optgroup>`;
      }
    }
    return html;
  }
  const matchAK = q => (f.area === "all" || discOf(q) === f.area) && (f.kind === "all" || q.kind === f.kind);
  const count = pred => Q.filter(q => matchAK(q) && pred(q)).length;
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
  return html;
}

function rebuildTopics(view) {
  const sel = view.querySelector("#f-topic");
  sel.innerHTML = topicOptions();
  if (![...sel.options].some(o => o.value === f.topic)) f.topic = "all";
  sel.value = f.topic;
}

function syncFilterInputs(view) {
  view.querySelector("#f-area").value = f.area;
  view.querySelector("#f-kind").value = f.kind;
  const sel = view.querySelector("#f-topic");
  sel.value = [...sel.options].some(o => o.value === f.topic) ? f.topic : "all";
  f.topic = sel.value;
  view.querySelector("#f-status").value = f.status;
}

function current(q) { return shared().answers[q.id]; }

function buildList() {
  const s = shared();
  list = Q.filter(q => {
    if (f.area === "out") { if (topicFor(q)) return false; }
    else if (f.area !== "all" && discOf(q) !== f.area) return false;
    if (f.kind !== "all" && q.kind !== f.kind) return false;
    if (f.topic === "out") { if (topicFor(q)) return false; }
    else if (f.topic.startsWith("t:")) { const t = topics.find(t2 => "t:" + t2.id === f.topic); if (topicFor(q) !== t) return false; }
    else if (f.topic.startsWith("c:")) { if (q.chapter !== f.topic.slice(2)) return false; }
    if (f.saved === "1" && !s.bookmarks.includes(q.id)) return false;
    const a = s.answers[q.id];
    if (f.status === "unanswered" && a) return false;
    if (f.status === "correct" && (!a || !a.correct)) return false;
    if (f.status === "incorrect" && (!a || a.correct)) return false;
    return true;
  });
  // curriculum order within "all topics": by topic id then id
  list.sort((a, b) => {
    const ta = topicFor(a), tb = topicFor(b);
    return ((ta ? ta.id : 999) - (tb ? tb.id : 999)) || (a.id - b.id);
  });
}

function refresh(view, keep) {
  const prevId = list[idx] && list[idx].id;
  buildList();
  idx = keep && prevId != null ? Math.max(0, list.findIndex(q => q.id === prevId)) : 0;
  patchPro({ lastPractice: { filters: f, id: list[idx] ? list[idx].id : null } });
  show(view);
}

function move(view, d) {
  if (!list.length) return;
  idx = (idx + d + list.length) % list.length;
  patchPro({ lastPractice: { filters: f, id: list[idx].id } });
  show(view);
}

function show(view) {
  const host = view.querySelector("#q-host");
  const q = list[idx];
  view.querySelector("#q-count").textContent = list.length ? `Question ${idx + 1} of ${list.length}` : "No questions match";
  view.querySelector("#q-meter").style.width = list.length ? ((idx + 1) / list.length * 100) + "%" : "0%";
  view.querySelector("#q-bm").textContent = q && isBookmarked(q.id) ? "★" : "☆";
  if (!q) { host.innerHTML = `<div class="empty">Change the filters to see questions.</div>`; return; }

  const t = topicFor(q);
  const a = current(q);
  answered = !!a;
  shownAt = performance.now();
  pushRecent(q.id);

  host.innerHTML = `
    <div class="qcard">
      <div class="qmeta">
        <span class="tag ${discOf(q) === "Obstetrics" ? "obs" : "gyn"}">${esc(discOf(q))}</span>
        <span class="tag">${esc(q.kind)}</span>
        <span class="tag" dir="auto">${esc(q.chapter)}</span>
        ${t ? `<span class="tag topic" dir="auto">${t.id}. ${esc(t.label)}</span>` : `<span class="tag">Outside curriculum</span>`}
        <span class="tag">#${q.id}</span>
      </div>
      <p class="qstem" dir="auto">${esc(q.stem)}</p>
      <div class="opts">${q.options.map((o, i) => `
        <button class="opt" data-i="${i}"><span class="key">${LETTERS[i]}</span><span dir="auto">${esc(o)}</span></button>`).join("")}
      </div>
      <div class="ex-slot"></div>
    </div>`;

  host.querySelectorAll(".opt").forEach(btn => btn.addEventListener("click", () => answer(view, q, Number(btn.dataset.i))));
  if (a) paintAnswer(view, q, a.choice, false);
  bindLightbox(host);
}

function answer(view, q, choice) {
  if (answered) return;
  answered = true;
  const correct = choice === q.answer;
  const first = !shared().answers[q.id];
  recordAnswer(q, choice, correct, performance.now() - shownAt);
  const fresh = checkBadges(stats().streak);
  paintAnswer(view, q, choice, true);
  const xpGain = first ? (correct ? 10 : 3) : (correct ? 5 : 0);
  if (fresh.length) setTimeout(() => toast("Badge unlocked: " + fresh.map(b => b.name).join(", ")), 900);
  if (xpGain) setTimeout(() => toast("+" + xpGain + " XP"), 350);
}

function paintAnswer(view, q, choice, announce) {
  const host = view.querySelector("#q-host");
  host.querySelectorAll(".opt").forEach((btn, i) => {
    btn.disabled = true;
    if (i === q.answer) btn.classList.add("correct");
    else if (i === choice) btn.classList.add("wrong");
    else btn.classList.add("dim");
  });
  const slot = host.querySelector(".ex-slot");
  const wrongWhy = (q.wrong || []).map((w, i) => ({ w, i })).filter(x => hasSpecificWrong(q, x.i));
  slot.innerHTML = `
    <div class="explain">
      <div class="ex-block"><h4>${choice === q.answer ? "Correct" : "The correct answer is " + LETTERS[q.answer]}</h4><p dir="auto">${esc(q.why)}</p>
        ${q.refs ? `<p class="refs" dir="auto">Source: ${esc(q.refs)}</p>` : ""}</div>
      ${wrongWhy.length ? `<div class="ex-block wrong-why"><h4>Why the other options are wrong</h4><ul>${wrongWhy.map(x => `<li dir="auto"><b>${LETTERS[x.i]}.</b> ${esc(x.w)}</li>`).join("")}</ul></div>` : ""}
      ${q.hy ? `<div class="ex-block hy"><h4>High-yield</h4><p dir="auto">${esc(q.hy)}</p></div>` : ""}
      ${q.pearl ? `<div class="ex-block pearl"><h4>Clinical pearl</h4><p dir="auto">${esc(q.pearl)}</p></div>` : ""}
      ${figHtml(q)}
      ${vidsHtml(q)}
    </div>`;
  bindLightbox(slot);
  if (announce) {
    toast(choice === q.answer ? "Correct ✓" : "Not quite — read the explanation");
    slot.scrollIntoView({ behavior: "smooth", block: "nearest" });
  }
}

function openNote(view) {
  const q = list[idx]; if (!q) return;
  const host = view.querySelector("#q-host");
  const existing = host.querySelector(".note-editor");
  if (existing) { existing.remove(); return; }
  const box = document.createElement("div");
  box.className = "note-card note-editor";
  box.style.marginTop = "12px";
  box.innerHTML = `<div class="field"><label>Your note on question ${q.id}</label>
    <textarea class="input" placeholder="Write a private note…">${esc(getNote(q.id))}</textarea></div>
    <div style="display:flex;gap:8px;margin-top:10px"><button class="btn btn-primary btn-sm" data-save>Save note</button>
    <button class="btn btn-ghost btn-sm" data-del>Delete</button></div>`;
  box.querySelector("[data-save]").addEventListener("click", () => { setNote(q.id, box.querySelector("textarea").value); toast("Note saved"); box.remove(); });
  box.querySelector("[data-del]").addEventListener("click", () => { setNote(q.id, ""); toast("Note deleted"); box.remove(); });
  host.querySelector(".qcard").appendChild(box);
  box.querySelector("textarea").focus();
}

// keyboard shortcuts for the practice view
export function practiceKey(e, view) {
  const q = list[idx]; if (!q) return false;
  if (/^[1-8]$/.test(e.key)) {
    const i = Number(e.key) - 1;
    if (i < q.options.length && !answered) { answer(view, q, i); return true; }
  }
  if (e.key === "ArrowRight") { move(view, 1); return true; }
  if (e.key === "ArrowLeft") { move(view, -1); return true; }
  if (e.key.toLowerCase() === "b") { view.querySelector("#q-bm").click(); return true; }
  if (e.key.toLowerCase() === "n") { openNote(view); return true; }
  return false;
}

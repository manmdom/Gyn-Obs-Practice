// views/cards.js — flashcard deck home + review session (SM-2).
import { queue, review, srStats, addCustomCard, deleteCustomCard, esc } from "../sr.js";
import { byId, figFor, resolveMediaSrc } from "../data.js";
import { el, toast, bindLightbox, meter } from "../components.js";
import { checkBadges, xpInfo } from "../gamify.js";
import { stats } from "../store.js";

let session = null; // {cards, i, flipped, done, again:[]}

export function renderCards(view) {
  session = null;
  const q = queue();
  const s = srStats();
  const deckSize = q.due.length + q.fresh.length;
  view.innerHTML = `
    <div class="grid cards-4">
      <div class="card stat"><strong>${q.due.length}</strong><span>Due for review</span><small>scheduled by SM-2</small></div>
      <div class="card stat"><strong>${q.fresh.length}</strong><span>New today</span><small>of ${q.totalNew} never seen</small></div>
      <div class="card stat"><strong>${s.mastered}</strong><span>Mastered</span><small>interval ≥ 3 weeks</small></div>
      <div class="card stat"><strong>${s.retention == null ? "—" : Math.round(s.retention * 100) + "%"}</strong><span>Retention</span><small>${s.reviews} reviews so far</small></div>
    </div>
    <div class="section-title"><h2>Study session</h2><small>${deckSize} cards ready</small></div>
    <div class="card">
      ${deckSize ? `<p style="color:var(--muted);font-size:14px;margin:0 0 12px">Cards come from the question bank's own stems, answers and high-yield notes — nothing invented. Rate your recall honestly; the algorithm schedules the next review.</p>
        <button class="btn btn-primary" id="start-session">Start review (${deckSize} cards)</button>` :
        `<div class="empty">Nothing due right now. New cards unlock tomorrow, or add your own below.</div>`}
    </div>
    <div class="section-title"><h2>Add a custom card</h2></div>
    <div class="card">
      <div class="field"><label>Front (question or prompt)</label><textarea id="cc-front" class="input" dir="auto"></textarea></div>
      <div class="field" style="margin-top:10px"><label>Back (answer)</label><textarea id="cc-back" class="input" dir="auto"></textarea></div>
      <button class="btn btn-primary btn-sm" id="cc-add" style="margin-top:12px">Add card</button>
    </div>
    ${customListHtml()}`;

  const startBtn = view.querySelector("#start-session");
  if (startBtn) startBtn.addEventListener("click", () => startSession(view));
  view.querySelector("#cc-add").addEventListener("click", () => {
    const f = view.querySelector("#cc-front").value.trim(), b = view.querySelector("#cc-back").value.trim();
    if (!f || !b) { toast("Both sides are needed"); return; }
    addCustomCard(f, b); toast("Card added"); renderCards(view);
  });
  view.querySelectorAll("[data-del-custom]").forEach(btn => btn.addEventListener("click", () => {
    deleteCustomCard(btn.dataset.delCustom); toast("Card deleted"); renderCards(view);
  }));
}

function customListHtml() {
  const p = JSON.parse(localStorage.getItem("obgyn_pro_state_v1") || "{}");
  const custom = p.customCards || [];
  if (!custom.length) return "";
  return `<div class="section-title"><h2>Your custom cards</h2><small>${custom.length}</small></div>
    <div class="row-list">${custom.map(c => `<div class="row-item"><div class="grow"><b dir="auto">${esc(c.front)}</b><small dir="auto">${esc(c.back)}</small></div>
    <button class="btn btn-ghost btn-sm" data-del-custom="${c.id}">Delete</button></div>`).join("")}</div>`;
}

function startSession(view) {
  const q = queue();
  session = { cards: q.due.concat(q.fresh), i: 0, flipped: false, again: [] };
  showCard(view);
}

function showCard(view) {
  const c = session.cards[session.i];
  if (!c) { finishSession(view); return; }
  const q = c.qid ? byId(c.qid) : null;
  const fig = q ? figFor(q) : null;
  view.innerHTML = `
    <div class="qbar"><span class="count">Card ${session.i + 1} of ${session.cards.length}</span><span class="meter" style="flex:1"><i style="width:${(session.i) / session.cards.length * 100}%"></i></span></div>
    <div class="qcard">
      <div class="qmeta">
        <span class="tag">${c.custom ? "Custom card" : esc(c.area)}</span>
        ${c.tag ? `<span class="tag" dir="auto">${esc(c.tag)}</span>` : ""}
        ${c.topic ? `<span class="tag topic" dir="auto">${esc(c.topic)}</span>` : ""}
        <span class="tag">${c.kind === "fact" ? "Key fact" : c.custom ? "Custom" : "Question card"}</span>
      </div>
      <p class="qstem" dir="auto">${esc(c.front)}</p>
      ${fig ? `<figure class="fig"><button type="button" class="fig-btn" data-zoom aria-label="Enlarge image"><img src="${esc(resolveMediaSrc(fig.src))}" alt="${esc(fig.alt || "")}" loading="lazy"></button><figcaption>${esc(fig.caption || "")}</figcaption></figure>` : ""}
      <div class="ex-slot"></div>
      <div class="qnav" id="card-actions">
        ${session.flipped ? "" : `<button class="btn btn-primary btn-block" id="flip">Show answer</button>`}
      </div>
    </div>
    <div class="qnav"><button class="btn btn-ghost" id="quit">End session</button></div>`;
  bindLightbox(view);
  const flip = view.querySelector("#flip");
  if (flip) flip.addEventListener("click", () => {
    session.flipped = true;
    view.querySelector(".ex-slot").innerHTML = `<div class="explain"><div class="ex-block"><h4>Answer</h4><p dir="auto">${esc(c.back).replace(/\n/g, "<br>")}</p></div></div>`;
    view.querySelector("#card-actions").innerHTML = `
      <button class="btn btn-ghost" data-g="0" style="flex:1">Again<br><small>&lt;10 min</small></button>
      <button class="btn btn-ghost" data-g="1" style="flex:1">Hard</button>
      <button class="btn btn-primary" data-g="2" style="flex:1">Good</button>
      <button class="btn btn-ghost" data-g="3" style="flex:1">Easy</button>`;
    view.querySelectorAll("[data-g]").forEach(btn => btn.addEventListener("click", () => grade(view, Number(btn.dataset.g))));
  });
  view.querySelector("#quit").addEventListener("click", () => finishSession(view));
}

function grade(view, g) {
  const c = session.cards[session.i];
  review(c.id, g);
  if (g === 0) session.again.push(c);
  session.i++;
  session.flipped = false;
  showCard(view);
}

function finishSession(view) {
  const done = session ? session.i : 0;
  const fresh = checkBadges(stats().streak);
  session = null;
  const xp = xpInfo();
  view.innerHTML = `
    <div class="card" style="text-align:center;padding:34px">
      <h2 style="margin:0 0 8px">Session complete</h2>
      <p style="color:var(--muted)">${done} card${done === 1 ? "" : "s"} reviewed · +${done * 2} XP · Level ${xp.level}</p>
      ${fresh.length ? `<p style="color:var(--gold);font-weight:700">Badge unlocked: ${fresh.map(b => esc(b.name)).join(", ")}</p>` : ""}
      <div style="display:flex;gap:8px;justify-content:center;margin-top:8px">
        <a class="btn btn-primary" href="#/cards">Back to deck</a>
        <a class="btn btn-ghost" href="#/dashboard">Dashboard</a>
      </div>
    </div>`;
  fresh.forEach(b => toast("Badge unlocked: " + b.name));
}

// views/cases.js — sequential clinical case runner.
import { CASES, DISCLAIMER } from "../cases.js";
import { esc, Q } from "../data.js";
import { pro, savePro, stats } from "../store.js";
import { toast, meter } from "../components.js";
import { checkBadges } from "../gamify.js";

let run = null; // {caseId, stage, picks:[idx], score, done}

export function renderCases(view, params) {
  const caseId = params.get("case");
  const c = CASES.find(x => x.id === caseId);
  if (!c) { renderList(view); return; }
  if (!run || run.caseId !== c.id) run = { caseId: c.id, stage: 0, picks: [], score: 0, done: false };
  renderStage(view, c);
}

function renderList(view) {
  run = null;
  const p = pro();
  const done = p.casesDone || [];
  view.innerHTML = `
    <div class="card" style="margin-bottom:14px;border-color:var(--gold)">
      <b style="color:var(--gold)">Educational simulations</b>
      <p style="color:var(--muted);font-size:13.5px;margin:6px 0 0">${esc(DISCLAIMER)}</p>
    </div>
    <div class="row-list">
      ${CASES.map(c => {
        const best = done.filter(d => d.caseId === c.id).sort((a, b) => b.score - a.score)[0];
        return `<a class="row-item" href="#/cases?case=${c.id}">
          <div class="grow"><b>${esc(c.title)}</b>
          <small>${esc(c.area)} · ${esc(c.level)} · ${c.stages.length} stages${best ? ` · best ${best.score}/${best.max}` : ""}</small></div>
          <span class="tag ${c.area === "Obstetrics" ? "obs" : "gyn"}">${esc(c.area)}</span></a>`;
      }).join("")}
    </div>`;
}

function renderStage(view, c) {
  const s = c.stages[run.stage];
  const pick = run.picks[run.stage];
  view.innerHTML = `
    <div class="qbar">
      <span class="count">${esc(c.title)}</span>
      <span class="meter" style="flex:1"><i style="width:${run.stage / c.stages.length * 100}%"></i></span>
      <span class="tag">Stage ${run.stage + 1}/${c.stages.length}</span>
    </div>
    <div class="qcard">
      <div class="qmeta"><span class="tag ${c.area === "Obstetrics" ? "obs" : "gyn"}">${esc(c.area)}</span>
      <span class="tag">${esc(s.title)}</span></div>
      <p class="qstem" dir="auto">${esc(s.text)}</p>
      <div class="opts">
        ${s.options.map((o, i) => {
          let cls = "";
          if (pick != null) cls = o.best ? "correct" : i === pick ? "wrong" : "dim";
          return `<button class="opt ${cls}" data-i="${i}" ${pick != null ? "disabled" : ""}>
            <span class="key">${String.fromCharCode(65 + i)}</span><span dir="auto">${esc(o.text)}</span></button>`;
        }).join("")}
      </div>
      <div class="ex-slot">${pick != null ? feedbackHtml(s, pick) : ""}</div>
      <div class="qnav">
        ${run.stage > 0 ? `<button class="btn btn-ghost" id="c-prev">← Previous stage</button>` : `<a class="btn btn-ghost" href="#/cases">All cases</a>`}
        <span class="spacer"></span>
        ${pick != null ? (run.stage < c.stages.length - 1
          ? `<button class="btn btn-primary" id="c-next">Next stage →</button>`
          : `<button class="btn btn-primary" id="c-finish">See final diagnosis →</button>`) : ""}
      </div>
    </div>
    <p class="kbd-hint" style="padding:0 4px">${esc(DISCLAIMER)}</p>`;

  view.querySelectorAll("[data-i]").forEach(btn => btn.addEventListener("click", () => {
    if (run.picks[run.stage] != null) return;
    const i = Number(btn.dataset.i);
    run.picks[run.stage] = i;
    if (s.options[i].best) run.score++;
    renderStage(view, c);
  }));
  const prev = view.querySelector("#c-prev");
  if (prev) prev.addEventListener("click", () => { run.stage--; renderStage(view, c); });
  const next = view.querySelector("#c-next");
  if (next) next.addEventListener("click", () => { run.stage++; renderStage(view, c); });
  const fin = view.querySelector("#c-finish");
  if (fin) fin.addEventListener("click", () => finishCase(view, c));
}

function feedbackHtml(s, pick) {
  const o = s.options[pick];
  return `<div class="explain">
    <div class="ex-block ${o.best ? "" : "wrong-why"}">
      <h4>${o.best ? "Best decision" : "Not the best decision"}</h4>
      <p dir="auto">${esc(o.fb)}</p>
    </div>
    ${!o.best ? `<div class="ex-block"><h4>Best choice</h4><p dir="auto">${esc(s.options.find(x => x.best).text)} — ${esc(s.options.find(x => x.best).fb)}</p></div>` : ""}
  </div>`;
}

function finishCase(view, c) {
  run.done = true;
  const p = pro();
  p.casesDone ||= [];
  p.casesDone.push({ caseId: c.id, score: run.score, max: c.stages.length, ts: Date.now() });
  if (p.casesDone.length > 100) p.casesDone = p.casesDone.slice(-100);
  savePro(p);
  const fresh = checkBadges(stats().streak);
  const related = Q.filter(q => q.chapter === c.chapter).slice(0, 1)[0];
  view.innerHTML = `
    <div class="card" style="text-align:center;padding:30px">
      <div class="eyebrow">FINAL DIAGNOSIS</div>
      <h2 style="margin:8px 0" dir="auto">${esc(c.diagnosis)}</h2>
      <p style="font-size:22px;font-weight:800;color:var(--${run.score === c.stages.length ? "green" : run.score * 2 >= c.stages.length ? "gold" : "red"})">
        ${run.score} / ${c.stages.length} best decisions</p>
      ${fresh.length ? `<p style="color:var(--gold);font-weight:700">Badge unlocked: ${fresh.map(b => esc(b.name)).join(", ")}</p>` : ""}
    </div>
    <div class="card" style="margin-top:14px">
      <h3>Discussion</h3>
      <p style="color:var(--muted);font-size:14.5px;line-height:1.6" dir="auto">${esc(c.discussion)}</p>
      <p class="refs" dir="auto">References: ${esc(c.refs)}</p>
    </div>
    <div class="qnav" style="margin-top:14px">
      <button class="btn btn-ghost" id="c-review">Review my decisions</button>
      <span class="spacer"></span>
      ${related ? `<a class="btn btn-ghost" href="#/practice?area=${encodeURIComponent(related.area)}&chapter=${encodeURIComponent(related.chapter)}">Practise this topic</a>` : ""}
      <a class="btn btn-primary" href="#/cases">All cases</a>
    </div>`;
  fresh.forEach(b => toast("Badge unlocked: " + b.name));
  view.querySelector("#c-review").addEventListener("click", () => { run.stage = 0; renderStage(view, c); window.scrollTo(0, 0); });
}

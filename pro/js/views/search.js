// views/search.js — global search across stems, options, chapters, explanations.
import { Q, esc, topicFor, discOf } from "../data.js";
import { shared } from "../store.js";

export function renderSearch(view, params) {
  view.innerHTML = `
    <div class="card" style="margin-bottom:14px">
      <div class="field"><label for="s-input">Search all 302 questions — text, options, topic or explanation</label>
      <input id="s-input" class="input" type="search" placeholder="e.g. shoulder dystocia, magnesium, PCOS…" value="${esc(params.get("q") || "")}"></div>
      <div class="filters" style="margin-top:10px">
        <div class="field"><label>Discipline</label><select id="s-area" class="input"><option value="all">All</option><option>Obstetrics</option><option>Gynecology</option></select></div>
        <div class="field"><label>Type</label><select id="s-kind" class="input"><option value="all">MCQ + EMQ</option><option>MCQ</option><option>EMQ</option></select></div>
      </div>
    </div>
    <div id="s-count" class="section-title"><h2></h2></div>
    <div class="row-list" id="s-results"></div>`;

  const input = view.querySelector("#s-input");
  const area = view.querySelector("#s-area");
  const kind = view.querySelector("#s-kind");
  const results = view.querySelector("#s-results");
  const count = view.querySelector("#s-count h2");

  function run() {
    const term = input.value.trim().toLowerCase();
    const s = shared();
    let hits = Q.filter(q => {
      if (area.value !== "all" && discOf(q) !== area.value) return false;
      if (kind.value !== "all" && q.kind !== kind.value) return false;
      if (!term) return true;
      const hay = [q.stem, q.chapter, q.area, q.kind, q.why, q.hy, q.pearl, ...(q.options || []), (topicFor(q) || {}).label || ""].join(" ").toLowerCase();
      return term.split(/\s+/).every(w => hay.includes(w));
    });
    count.textContent = term ? `${hits.length} result${hits.length === 1 ? "" : "s"}` : "Type to search";
    results.innerHTML = hits.slice(0, 60).map(q => {
      const a = s.answers[q.id];
      const t = topicFor(q);
      return `<div class="row-item" data-id="${q.id}">
        <div class="grow"><b dir="auto">${esc(q.stem)}</b>
        <small dir="auto">${esc(q.chapter)}${t ? " · " + esc(t.label) : ""}</small></div>
        <span class="tag ${q.area === "Obstetrics" ? "obs" : "gyn"}">${esc(q.kind)}</span>
        ${a ? `<span class="tag" style="color:var(--${a.correct ? "green" : "red"})">${a.correct ? "✓" : "✗"}</span>` : ""}
      </div>`;
    }).join("") || `<div class="empty">No questions match.</div>`;
    if (hits.length > 60) results.insertAdjacentHTML("beforeend", `<div class="empty">Showing the first 60 of ${hits.length}. Narrow your search.</div>`);
    results.querySelectorAll("[data-id]").forEach(r => r.addEventListener("click", () => {
      location.hash = "#/practice?id=" + r.dataset.id;
    }));
  }
  input.addEventListener("input", run);
  area.addEventListener("change", run);
  kind.addEventListener("change", run);
  run();
  if (!params.get("q")) input.focus();
}

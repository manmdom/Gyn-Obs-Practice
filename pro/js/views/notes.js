// views/notes.js — all personal notes.
import { pro, setNote } from "../store.js";
import { byId, esc } from "../data.js";
import { toast } from "../components.js";

export function renderNotes(view) {
  const p = pro();
  const entries = Object.entries(p.notes).filter(([id]) => byId(id));
  view.innerHTML = `
    <div class="section-title"><h2>Your notes</h2><small>${entries.length} note${entries.length === 1 ? "" : "s"}</small></div>
    <div class="grid" id="notes-host">
      ${entries.length ? entries.map(([id, text]) => {
        const q = byId(id);
        return `<div class="note-card" data-id="${esc(id)}">
          <div class="nq" dir="auto">Q${esc(id)} · ${esc(q.area)} · ${esc(q.chapter)} — ${esc(q.stem)}</div>
          <div class="field"><textarea class="input" dir="auto">${esc(text)}</textarea></div>
          <div style="display:flex;gap:8px;margin-top:10px">
            <button class="btn btn-primary btn-sm" data-save>Save</button>
            <button class="btn btn-ghost btn-sm" data-open>Open question</button>
            <button class="btn btn-ghost btn-sm" data-del>Delete</button>
          </div>
        </div>`;
      }).join("") : `<div class="empty">No notes yet. Open any question in Practice and press <b>✎ Note</b>.</div>`}
    </div>`;
  view.querySelectorAll(".note-card").forEach(card => {
    const id = card.dataset.id;
    card.querySelector("[data-save]").addEventListener("click", () => { setNote(id, card.querySelector("textarea").value); toast("Note saved"); });
    card.querySelector("[data-del]").addEventListener("click", () => { setNote(id, ""); card.remove(); toast("Note deleted"); });
    card.querySelector("[data-open]").addEventListener("click", () => { location.hash = "#/practice?id=" + id; });
  });
}

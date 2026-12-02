// views/bookmarks.js
import { shared, toggleBookmark } from "../store.js";
import { byId, esc, topicFor } from "../data.js";
import { toast } from "../components.js";

export function renderBookmarks(view) {
  const s = shared();
  const items = s.bookmarks.map(byId).filter(Boolean);
  view.innerHTML = `
    <div class="section-title"><h2>Bookmarked questions</h2><small>${items.length}</small></div>
    <div class="row-list">
      ${items.length ? items.map(q => {
        const t = topicFor(q);
        return `<div class="row-item" data-id="${q.id}">
          <div class="grow"><b dir="auto">${esc(q.stem)}</b><small dir="auto">${esc(q.area)} · ${esc(q.kind)} · ${esc(q.chapter)}${t ? " · " + esc(t.label) : ""}</small></div>
          <button class="btn btn-ghost btn-sm" data-un="${q.id}">Remove</button>
        </div>`;
      }).join("") : `<div class="empty">No bookmarks yet. Tap ☆ on any question.</div>`}
    </div>`;
  view.querySelectorAll("[data-id]").forEach(r => r.addEventListener("click", e => {
    if (e.target.dataset.un) return;
    location.hash = "#/practice?id=" + r.dataset.id;
  }));
  view.querySelectorAll("[data-un]").forEach(b => b.addEventListener("click", () => {
    toggleBookmark(Number(b.dataset.un) || b.dataset.un);
    toast("Bookmark removed");
    renderBookmarks(view);
  }));
}

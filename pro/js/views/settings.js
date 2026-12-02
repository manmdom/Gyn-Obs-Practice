// views/settings.js — theme, daily goal, data export/import.
import { pro, patchPro, exportAll, importAll, stats } from "../store.js";
import { toast } from "../components.js";

export function renderSettings(view) {
  const p = pro();
  const s = stats();
  view.innerHTML = `
    <div class="grid cards-2">
      <div class="card">
        <h3>Appearance</h3>
        <div class="field"><label for="set-theme">Theme</label>
          <select id="set-theme" class="input">
            <option value="dark" ${p.theme === "dark" ? "selected" : ""}>Dark</option>
            <option value="light" ${p.theme === "light" ? "selected" : ""}>Light</option>
          </select></div>
      </div>
      <div class="card">
        <h3>Study goal</h3>
        <div class="field"><label for="set-goal">Questions per day</label>
          <input id="set-goal" class="input" type="number" min="1" max="200" value="${p.dailyGoal}"></div>
      </div>
      <div class="card">
        <h3>Backup your data</h3>
        <p style="color:var(--muted);font-size:13.5px">Export answers, bookmarks, notes and history as a JSON file, or restore from one. Data also stays shared with the standard versions of this site.</p>
        <div style="display:flex;gap:8px;flex-wrap:wrap">
          <button class="btn btn-primary btn-sm" id="set-export">Export JSON</button>
          <label class="btn btn-ghost btn-sm">Import JSON<input id="set-import" type="file" accept="application/json" hidden></label>
        </div>
      </div>
      <div class="card">
        <h3>Progress</h3>
        <p style="color:var(--muted);font-size:13.5px">${s.attempted} of ${s.total} answered · ${s.bookmarks} bookmarked · ${Object.keys(p.notes).length} notes.</p>
        <button class="btn btn-ghost btn-sm" id="set-reset">Reset all Pro data (answers stay)</button>
      </div>
    </div>`;

  view.querySelector("#set-theme").addEventListener("change", e => {
    patchPro({ theme: e.target.value });
    document.documentElement.dataset.theme = e.target.value;
  });
  view.querySelector("#set-goal").addEventListener("change", e => {
    patchPro({ dailyGoal: Math.max(1, Math.min(200, Number(e.target.value) || 20)) });
    toast("Daily goal updated");
  });
  view.querySelector("#set-export").addEventListener("click", () => {
    const blob = new Blob([exportAll()], { type: "application/json" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = "obgyn-pro-backup.json";
    a.click();
    URL.revokeObjectURL(a.href);
  });
  view.querySelector("#set-import").addEventListener("change", e => {
    const file = e.target.files[0]; if (!file) return;
    file.text().then(txt => { try { importAll(txt); toast("Backup restored"); setTimeout(() => location.reload(), 600); } catch { toast("That file is not a valid backup"); } });
  });
  view.querySelector("#set-reset").addEventListener("click", () => {
    if (!confirm("Delete Pro data (history, notes, goals)? Your answers and bookmarks are kept.")) return;
    localStorage.removeItem("obgyn_pro_state_v1");
    location.reload();
  });
}

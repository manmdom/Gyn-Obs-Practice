// views/badges.js — achievements page.
import { BADGES, badgeContext, xpInfo, weeklyGoal, dailyChallenge } from "../gamify.js";
import { pro, stats } from "../store.js";
import { meter } from "../components.js";
import { esc } from "../data.js";

export function renderBadges(view) {
  const p = pro();
  const owned = new Map(p.badges.map(b => [b.id, b.at]));
  const xp = xpInfo();
  const week = weeklyGoal();
  const ch = dailyChallenge();
  const earned = BADGES.filter(b => owned.has(b.id)).length;

  view.innerHTML = `
    <div class="grid cards-4">
      <div class="card stat"><strong class="accent">${xp.total}</strong><span>Total XP</span><small>answers + reviews</small></div>
      <div class="card stat"><strong>Level ${xp.level}</strong><span>Progression</span>
        <div class="goal-line">${meter(xp.intoLevel / xp.levelNeed)}</div>
        <small>${xp.intoLevel} / ${xp.levelNeed} XP to level ${xp.level + 1}</small></div>
      <div class="card stat"><strong>${earned} / ${BADGES.length}</strong><span>Badges</span><small>achievements unlocked</small></div>
      <div class="card stat"><strong>${week.count} / ${week.goal}</strong><span>This week</span>
        <div class="goal-line">${meter(week.pct)}</div>
        <small>questions since Monday</small></div>
    </div>

    <div class="section-title"><h2>Today's challenge</h2></div>
    <div class="card">
      <div class="row-item" style="cursor:default">
        <div class="grow"><b>${esc(ch.text)}</b><small>${Math.min(ch.prog, ch.n)} / ${ch.n} ${ch.done ? "· done ✓" : ""}</small></div>
        ${meter(Math.min(1, ch.prog / ch.n))}
        ${ch.done ? `<span class="tag" style="color:var(--green)">Done ✓</span>` : ""}
      </div>
    </div>

    <div class="section-title"><h2>Achievements</h2><small>${earned} unlocked</small></div>
    <div class="grid cards-2">
      ${BADGES.map(b => {
        const at = owned.get(b.id);
        return `<div class="card" style="${at ? "" : "opacity:.55"}">
          <div style="display:flex;gap:12px;align-items:center">
            <span style="font-size:26px">${b.icon}</span>
            <div><b>${esc(b.name)}</b><br><small style="color:var(--muted)">${esc(b.desc)}</small>
            ${at ? `<br><small style="color:var(--teal)">Unlocked ${new Date(at).toLocaleDateString()}</small>` : `<br><small style="color:var(--faint)">Locked</small>`}</div>
          </div>
        </div>`;
      }).join("")}
    </div>`;
}

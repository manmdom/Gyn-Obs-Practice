// app.js — shell, router, theme, keyboard.
import { pro, patchPro } from "./store.js";
import { renderDashboard } from "./views/dashboard.js";
import { renderPractice, practiceKey } from "./views/practice.js";
import { renderSearch } from "./views/search.js";
import { renderBookmarks } from "./views/bookmarks.js";
import { renderNotes } from "./views/notes.js";
import { renderSettings } from "./views/settings.js";
import { renderCards } from "./views/cards.js";
import { renderBadges } from "./views/badges.js";
import { renderExam, examCleanup } from "./views/exam.js";
import { renderCases } from "./views/cases.js";
import { renderAnalytics } from "./views/analytics.js";
import { renderAssistant } from "./views/assistant.js";

const TITLES = {
  dashboard: "Dashboard", practice: "Practice", search: "Search",
  bookmarks: "Bookmarks", notes: "Notes", settings: "Settings",
  exam: "Exam simulator", cases: "Clinical cases", cards: "Flashcards", badges: "Achievements",
  analytics: "Analytics", assistant: "AI assistant",
};

// theme
document.documentElement.dataset.theme = pro().theme;
document.getElementById("theme-btn").addEventListener("click", () => {
  const next = document.documentElement.dataset.theme === "dark" ? "light" : "dark";
  document.documentElement.dataset.theme = next;
  patchPro({ theme: next });
});

// mobile menu
const side = document.getElementById("side"), scrim = document.getElementById("scrim");
document.getElementById("menu-btn").addEventListener("click", () => { side.classList.add("open"); scrim.classList.add("open"); });
scrim.addEventListener("click", () => { side.classList.remove("open"); scrim.classList.remove("open"); });

let currentRoute = "dashboard";

function route() {
  const hash = location.hash.replace(/^#\/?/, "") || "dashboard";
  const [name, query] = hash.split("?");
  const params = new URLSearchParams(query || "");
  const view = document.getElementById("view");
  examCleanup();
  currentRoute = TITLES[name] ? name : "dashboard";
  document.getElementById("view-title").textContent = TITLES[currentRoute];
  document.querySelectorAll("[data-route]").forEach(a => a.classList.toggle("active", a.dataset.route === currentRoute));
  side.classList.remove("open"); scrim.classList.remove("open");
  window.scrollTo(0, 0);

  switch (currentRoute) {
    case "practice": renderPractice(view, params); break;
    case "search": renderSearch(view, params); break;
    case "bookmarks": renderBookmarks(view); break;
    case "notes": renderNotes(view); break;
    case "settings": renderSettings(view); break;
    case "cards": renderCards(view); break;
    case "badges": renderBadges(view); break;
    case "exam": renderExam(view, params); break;
    case "cases": renderCases(view, params); break;
    case "analytics": renderAnalytics(view); break;
    case "assistant": renderAssistant(view); break;
    default: renderDashboard(view);
  }
}
window.addEventListener("hashchange", route);
route();

// keyboard shortcuts
window.addEventListener("keydown", e => {
  if (e.target.matches("input,textarea,select")) return;
  if (e.key === "/") { e.preventDefault(); location.hash = "#/search"; return; }
  if (currentRoute === "practice") practiceKey(e, document.getElementById("view"));
});

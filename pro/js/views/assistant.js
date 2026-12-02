// views/assistant.js — optional AI study assistant (needs the user's own key in Settings) + recommendations.
import { aiEnabled, askAssistant } from "../ai.js";
import { esc } from "../data.js";
import { recommendations } from "./analytics.js";

const history = [];

export function renderAssistant(view) {
  view.innerHTML = aiEnabled() ? chatHtml() : disabledHtml();
  if (!aiEnabled()) return;
  const log = view.querySelector("#a-log");
  const input = view.querySelector("#a-input");
  const send = view.querySelector("#a-send");
  async function go() {
    const text = input.value.trim();
    if (!text) return;
    input.value = "";
    log.insertAdjacentHTML("beforeend", bubble("you", text));
    const thinking = document.createElement("div");
    thinking.className = "ex-block";
    thinking.innerHTML = "<p style='color:var(--muted)'>Thinking…</p>";
    log.appendChild(thinking);
    log.scrollTop = log.scrollHeight;
    try {
      const reply = await askAssistant(history, text);
      history.push({ role: "user", content: text }, { role: "assistant", content: reply });
      thinking.remove();
      log.insertAdjacentHTML("beforeend", bubble("ai", reply));
    } catch (e) {
      thinking.innerHTML = `<p style="color:var(--red)">Could not reach the AI endpoint (${esc(e.message)}). Check Settings. The rest of the platform works without it.</p>`;
    }
    log.scrollTop = log.scrollHeight;
  }
  send.addEventListener("click", go);
  input.addEventListener("keydown", e => { if (e.key === "Enter") go(); });
}

function bubble(who, text) {
  return `<div class="ex-block" style="${who === "you" ? "border-color:var(--teal)" : ""}">
    <h4>${who === "you" ? "You" : "Assistant"}</h4>
    <p dir="auto">${esc(text).replace(/\n/g, "<br>")}</p></div>`;
}

function chatHtml() {
  return `
    <div class="card" style="border-color:var(--line2)">
      <p style="color:var(--muted);font-size:13px;margin:0 0 10px">Ask about concepts, differentials or why an answer is correct. The assistant can be wrong and never replaces guidelines or the bank's own explanations. Your key stays on this device and goes only to your configured endpoint.</p>
      <div id="a-log" style="display:flex;flex-direction:column;gap:10px;max-height:52vh;overflow:auto;margin-bottom:12px"></div>
      <div style="display:flex;gap:8px">
        <input id="a-input" class="input" placeholder="e.g. Why is magnesium sulfate used in eclampsia?">
        <button id="a-send" class="btn btn-primary">Send</button>
      </div>
    </div>`;
}

function disabledHtml() {
  return `
    <div class="card" style="margin-bottom:14px">
      <h3 style="margin-top:0">AI assistant is optional</h3>
      <p style="color:var(--muted);font-size:14px">Everything on this platform works without AI. If you want an assistant, add your own OpenAI-compatible endpoint and API key in <a href="#/settings">Settings</a> — the key is stored only on this device, sent only to that endpoint, and never written into the code. Without it, this page stays off and nothing else changes.</p>
      <a class="btn btn-primary btn-sm" href="#/settings">Open settings</a>
    </div>
    <div class="section-title"><h2>Your recommendations (from your own data)</h2></div>
    <div class="card"><div class="row-list">
      ${recommendations().map(r => `<a class="row-item" href="${r.href}"><div class="grow"><b dir="auto">${esc(r.text)}</b></div><span class="tag">Go →</span></a>`).join("")}
    </div></div>`;
}

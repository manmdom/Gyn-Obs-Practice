// ai.js — optional AI assistant module.
// Design rules: no keys in code, nothing is required for the platform to work, and the
// assistant only runs when the user adds their own OpenAI-compatible endpoint + key in Settings.
// The key is stored only in this device's localStorage and is sent only to the configured endpoint.
import { pro, patchPro } from "./store.js";

export function aiConfig() {
  const p = pro();
  return { endpoint: p.aiEndpoint || "", model: p.aiModel || "", key: p.aiKey || "" };
}
export function aiEnabled() { const c = aiConfig(); return !!(c.endpoint && c.key); }
export function setAiConfig(cfg) { patchPro({ aiEndpoint: cfg.endpoint || "", aiModel: cfg.model || "", aiKey: cfg.key || "" }); }

const SYSTEM = `You are a study assistant for an obstetrics and gynaecology question bank used by a medical student.
Rules you must follow:
- Help explain difficult concepts, simplify pathophysiology, compare differential diagnoses and summarise topics.
- Never invent references, guideline numbers or citations. If you are not sure a guideline says something, say so.
- Clearly say when you are uncertain.
- Keep answers concise and educational. You are not a substitute for clinical guidelines or patient care.`;

export async function askAssistant(history, userText) {
  const c = aiConfig();
  if (!aiEnabled()) throw new Error("AI is not configured");
  const body = {
    model: c.model || "gpt-4o-mini",
    messages: [{ role: "system", content: SYSTEM }, ...history.slice(-10), { role: "user", content: userText }],
    max_tokens: 700,
  };
  const res = await fetch(c.endpoint.replace(/\/$/, "") + "/chat/completions", {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: "Bearer " + c.key },
    body: JSON.stringify(body),
  });
  if (!res.ok) throw new Error("The AI endpoint returned " + res.status);
  const data = await res.json();
  const text = data.choices && data.choices[0] && data.choices[0].message && data.choices[0].message.content;
  if (!text) throw new Error("Empty response from the AI endpoint");
  return text;
}

// components.js — small UI helpers shared by views.
import { esc, figFor, videosFor, resolveMediaSrc } from "./data.js";

export function el(html) { const t = document.createElement("template"); t.innerHTML = html.trim(); return t.content.firstElementChild; }

export function toast(msg) {
  document.querySelectorAll(".toast").forEach(t => t.remove());
  const t = el(`<div class="toast">${esc(msg)}</div>`);
  document.body.appendChild(t);
  setTimeout(() => t.remove(), 2200);
}

export function ring(pct, size = 92, label = "") {
  const r = (size - 10) / 2, c = 2 * Math.PI * r;
  const off = c * (1 - Math.min(1, Math.max(0, pct)));
  return `<div class="ring-wrap">
    <svg class="ring" width="${size}" height="${size}">
      <circle class="bg" cx="${size/2}" cy="${size/2}" r="${r}" fill="none" stroke-width="8"/>
      <circle class="fg" cx="${size/2}" cy="${size/2}" r="${r}" fill="none" stroke-width="8" stroke-dasharray="${c}" stroke-dashoffset="${off}"/>
    </svg>
    <div><div class="ring-label">${label || Math.round(pct * 100) + "%"}</div></div>
  </div>`;
}

export function meter(pct) {
  const cls = pct < 0.5 ? "low" : pct < 0.75 ? "mid" : "";
  return `<span class="meter ${cls}"><i style="width:${Math.round(pct * 100)}%"></i></span>`;
}

export function figHtml(q) {
  const f = figFor(q); if (!f) return "";
  const src = resolveMediaSrc(f.src);
  const credit = f.ai ? "" : `<span class="fig-credit">Image: ${esc(f.credit)}, ${esc(f.licence)}${f.url ? `, <a href="${esc(f.url)}" target="_blank" rel="noreferrer">Wikimedia Commons</a>` : ""}.</span>`;
  return `<figure class="fig"><button type="button" class="fig-btn" data-zoom aria-label="Enlarge image"><img src="${esc(src)}" alt="${esc(f.alt || "")}" loading="lazy"></button><figcaption>${esc(f.caption || "")} ${credit}</figcaption></figure>`;
}
export function vidsHtml(q) {
  return videosFor(q).map(v => {
    const src = resolveMediaSrc(v.src);
    return `<figure class="fig fig-vid"><video controls preload="none" playsinline aria-label="${esc(v.title)}"><source src="${esc(src)}" type="video/webm">Your browser cannot play this video.</video><figcaption><b>${esc(v.title)}</b> <span class="fig-credit">Video: ${esc(v.credit)}, ${esc(v.licence)}${v.url ? `, <a href="${esc(v.url)}" target="_blank" rel="noreferrer">Wikimedia Commons</a>` : ""}.</span></figcaption></figure>`;
  }).join("");
}

export function bindLightbox(root) {
  root.querySelectorAll("[data-zoom]").forEach(btn => btn.addEventListener("click", () => {
    const img = btn.querySelector("img");
    const lb = el(`<div class="lb" role="dialog" aria-modal="true" aria-label="Image viewer">
      <div class="lb-bar"><button type="button" data-z="-">−</button><button type="button" data-z="+">+</button><button type="button" class="lb-close">Close</button></div>
      <img alt="${esc(img.alt || "")}" src="${esc(img.src)}">
      <p class="lb-cap">${esc(img.alt || "")}</p></div>`);
    const z = lb.querySelector("img"); let zoom = 1;
    lb.querySelector('[data-z="-"]').onclick = () => { zoom = Math.max(1, zoom - .5); z.style.maxWidth = zoom * 100 + "%"; };
    lb.querySelector('[data-z="+"]').onclick = () => { zoom = Math.min(4, zoom + .5); z.style.maxWidth = "none"; z.style.width = zoom * 100 + "%"; };
    lb.querySelector(".lb-close").onclick = () => lb.remove();
    lb.addEventListener("click", e => { if (e.target === lb) lb.remove(); });
    window.addEventListener("keydown", function onKey(e) { if (e.key === "Escape") { lb.remove(); window.removeEventListener("keydown", onKey); } });
    document.body.appendChild(lb);
  }));
}

export const LETTERS = ["A", "B", "C", "D", "E", "F", "G", "H"];

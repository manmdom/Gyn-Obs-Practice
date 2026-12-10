(() => {
  "use strict";
  const REVIEW = /[?&#]review(=1|=true|&|$)/.test(location.search + location.hash);
  const questions = Array.isArray(window.QUESTIONS) ? window.QUESTIONS : [];
  const $ = id => document.getElementById(id);
  const KEY = "obgyn_master_v2_state";
  const safeRead = () => { try { return JSON.parse(localStorage.getItem(KEY)) || {answers:{},bookmarks:[]}; } catch { return {answers:{},bookmarks:[]}; } };
  const state = safeRead();
  state.answers ||= {}; state.bookmarks ||= [];
  const saveState = () => { try { localStorage.setItem(KEY, JSON.stringify(state)); } catch {} };
  let view = "study", currentId = null, visible = [];
  const byId = id => questions.find(q => String(q.id) === String(id));
  const persist = () => { try { localStorage.setItem(KEY, JSON.stringify(state)); } catch {} updateStats(); };
  const esc = value => String(value ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));

  const MEDIA = window.MEDIA || {figs:{},ai:{},special:{},videos:[]};
  const VIDEO_RULES = window.VIDEO_RULES || [];
  const REPORT_EMAIL = "abcrainbowclub@proton.me";
  const GENERIC_WRONG = /^(Incorrect for this question\.|Does not fit the features described\.)$/;
  const hasWrong = (q,i) => i !== q.answer && !!(q.wrong||[])[i] && !GENERIC_WRONG.test(String(q.wrong[i]).trim());
  const isDerived = q => !!q.flag && /ANSWER NOT FROM KEY/.test(q.flag);
  function figFor(q){
    if (MEDIA.special && MEDIA.special[q.id]) return MEDIA.special[q.id];
    if (MEDIA.ai && MEDIA.ai[q.id]) return {src:MEDIA.ai[q.id],alt:"AI-generated illustration related to this question",caption:"AI-generated illustration, may be simplified.",credit:"",licence:"",url:"",ai:true};
    const c = MEDIA.figs && MEDIA.figs[q.id];
    return c ? {src:c.src,alt:"Illustration related to this question: "+c.title,caption:"Illustration related to the topic of this question.",credit:c.credit,licence:c.licence,url:c.url} : null;
  }
  function videosFor(q){
    const ch = q.orig || q.chapter, text = q.stem+" "+(q.options||[]).join(" "), out = [], vids = MEDIA.videos || [];
    const add = v => { if (v && !out.includes(v)) out.push(v); };
    VIDEO_RULES.forEach(r => { if (r.chapters.includes(ch)) r.vids.forEach(t => add(vids.find(x => x.title === t))); });
    if (ch === "Ovarian cancer" || ch === "Ovarian tumours" || (ch === "Gynaecological oncology" && /ovar/i.test(text))) vids.forEach(v => { if (/ovarian cancer/i.test(v.title)) add(v); });
    if (/candid|thrush|curdy/i.test(text)) add(vids.find(v => v.title === "Candidal infections"));
    if (/syphilis|treponema/i.test(text)) add(vids.find(v => v.title === "Syphilis"));
    return out;
  }
  const reportHref = q => "mailto:"+REPORT_EMAIL+"?subject="+encodeURIComponent("Error report: question "+q.id+" ("+q.chapter+")")+"&body="+encodeURIComponent("Question ID: "+q.id+"\nArea: "+q.area+" / "+q.kind+"\nChapter: "+q.chapter+"\n\nWhat is wrong:\n\n\nSuggested correction:\n");
  function figHtml(f){
    const credit = f.ai ? "" : '<span class="fig-credit">Image: '+esc(f.credit)+', '+esc(f.licence)+', <a href="'+esc(f.url)+'" target="_blank" rel="noreferrer">Wikimedia Commons</a>.</span>';
    return '<figure class="fig"><button type="button" class="fig-btn" data-zoom aria-label="Enlarge image"><img src="'+esc(f.src)+'" alt="'+esc(f.alt||"")+'" loading="lazy"><span class="fig-zoom">Tap to zoom</span></button><figcaption>'+esc(f.caption||"")+' '+credit+'</figcaption></figure>';
  }
  function vidHtml(v){
    return '<figure class="vid"><video controls preload="none" playsinline aria-label="'+esc(v.title)+'"><source src="'+esc(v.src)+'" type="video/webm">Your browser cannot play this video.</video><figcaption><b>'+esc(v.title)+'</b> <span class="fig-credit">Video: '+esc(v.credit)+', '+esc(v.licence)+', <a href="'+esc(v.url)+'" target="_blank" rel="noreferrer">Wikimedia Commons</a> (opens the video page if it will not play here).</span></figcaption></figure>';
  }
  function openLightbox(f){
    let zoom = 1;
    const lb = document.createElement("div"); lb.className = "lb"; lb.setAttribute("role","dialog"); lb.setAttribute("aria-modal","true"); lb.setAttribute("aria-label","Image viewer");
    lb.innerHTML = '<div class="lb-bar"><button type="button" data-z="-" aria-label="Zoom out">−</button><span>100%</span><button type="button" data-z="+" aria-label="Zoom in">+</button><button type="button" class="lb-close" aria-label="Close">Close</button></div><div class="lb-stage"><img alt="'+esc(f.alt||"")+'" src="'+esc(f.src)+'"></div><p class="lb-cap">'+esc(f.caption||"")+(f.ai?"":" Image: "+esc(f.credit)+", "+esc(f.licence)+". ")+(f.url?'<a href="'+esc(f.url)+'" target="_blank" rel="noreferrer">Source</a>':"")+'</p>';
    const img = lb.querySelector("img"), pct = lb.querySelector(".lb-bar span");
    const setZoom = z => { zoom = Math.min(4,Math.max(1,z)); img.style.width = zoom*100+"%"; pct.textContent = Math.round(zoom*100)+"%"; };
    const done = () => { lb.remove(); window.removeEventListener("keydown",onKey); };
    const onKey = e => { if (e.key === "Escape") done(); };
    lb.querySelector('[data-z="-"]').onclick = () => setZoom(zoom-0.5);
    lb.querySelector('[data-z="+"]').onclick = () => setZoom(zoom+0.5);
    lb.querySelector(".lb-stage").onclick = () => setZoom(zoom === 1 ? 2 : 1);
    lb.querySelector(".lb-close").onclick = done;
    window.addEventListener("keydown",onKey);
    document.body.appendChild(lb);
  }
  // one-time import of progress from the classic version (separate storage key)
  if (!state.migrated) {
    try {
      const old = JSON.parse(localStorage.getItem("obgyn-bank-v1") || "null");
      if (old) {
        Object.keys(old.answers||{}).forEach(id => { const q = questions.find(x => String(x.id) === String(id)); if (q && !state.answers[id]) state.answers[id] = {choice:old.answers[id],correct:old.answers[id] === q.answer,at:"imported"}; });
        (old.bookmarks||[]).forEach(id => { if (!state.bookmarks.includes(id)) state.bookmarks.push(id); });
      }
    } catch {}
    state.migrated = true; try { localStorage.setItem(KEY, JSON.stringify(state)); } catch {}
  }
  function renderWeak(){
    const box = $("weak"); if (!box) return;
    const by = {};
    questions.forEach(q => { const a = state.answers[q.id]; if (!a) return; const k = q.area+"|"+q.kind+"|"+q.chapter; (by[k] ||= {q,done:0,right:0}); by[k].done++; if (a.correct) by[k].right++; });
    const weak = Object.values(by).filter(w => w.done >= 2 && w.right/w.done < 0.7).sort((a,b) => a.right/a.done - b.right/b.done || b.done - a.done).slice(0,3);
    box.innerHTML = weak.length ? '<h3 class="weak-title">Weak topics</h3><p class="weak-sub">Chapters scoring below 70%. Tap to practise again.</p>'+weak.map((w,i) => '<button class="weak-btn" data-weak="'+i+'"><b dir="auto">'+esc(w.q.chapter)+'</b><span>'+w.right+'/'+w.done+' correct · '+w.q.kind+'</span></button>').join("") : "";
    box.querySelectorAll("[data-weak]").forEach(b => b.addEventListener("click", () => { const w = weak[Number(b.dataset.weak)]; view = "study"; document.querySelectorAll("[data-view]").forEach(x => x.classList.toggle("active", x.dataset.view === "study")); $("page-title").textContent = "Question bank"; $("search").value = ""; $("status").value = "all"; $("area").value = w.q.area; $("kind").value = w.q.kind; rebuildChapters(); $("chapter").value = w.q.chapter; renderList(true); window.scrollTo({top:0,behavior:"smooth"}); }));
  }
  const answerState = q => state.answers[q.id];
  function updateStats(){
    const attempted = Object.keys(state.answers).filter(id => byId(id));
    const correct = attempted.filter(id => state.answers[id].correct).length;
    $("stat-total").textContent = questions.length;
    $("stat-attempted").textContent = attempted.length;
    $("stat-accuracy").textContent = attempted.length ? Math.round(correct/attempted.length*100)+"%" : "—";
    $("stat-bookmarks").textContent = state.bookmarks.length;
    renderWeak();
  }
  function rebuildChapters(){
    const area=$("area").value, kind=$("kind").value, prev=$("chapter").value;
    const chapters=[...new Set(questions.filter(q=>(area==="all"||q.area===area)&&(kind==="all"||q.kind===kind)).map(q=>q.chapter).filter(Boolean))].sort((a,b)=>a.localeCompare(b));
    $("chapter").innerHTML='<option value="all">All chapters</option>'+chapters.map(c=>'<option value="'+esc(c)+'">'+esc(c)+'</option>').join("");
    $("chapter").value=chapters.includes(prev)?prev:"all";
  }
  function initFilters(){
    rebuildChapters();
    ["search","area","kind","chapter","status"].forEach(id=>$(id).addEventListener(id==="search"?"input":"change",()=>{if(id==="area"||id==="kind")rebuildChapters();renderList(true);}));
    $("clear-filters").addEventListener("click",()=>{["search","area","kind","chapter","status"].forEach(id=>$(id).value=""+(id==="search"?"": "all"));rebuildChapters();renderList(true);});
  }
  function filtered(){
    const term=$("search").value.trim().toLowerCase(), area=$("area").value, kind=$("kind").value, chapter=$("chapter").value, status=$("status").value;
    return questions.filter(q=>{
      if(area!=="all"&&q.area!==area)return false;
      if(kind!=="all"&&q.kind!==kind)return false;
      if(chapter!=="all"&&q.chapter!==chapter)return false;
      if(term&&!([q.stem,q.chapter,q.area,q.kind,...(q.options||[])].join(" ").toLowerCase().includes(term)))return false;
      const a=answerState(q);
      if(status==="unanswered"&&a)return false;
      if(status==="correct"&&(!a||!a.correct))return false;
      if(status==="incorrect"&&(!a||a.correct))return false;
      if(view==="bookmarks"&&!state.bookmarks.includes(q.id))return false;
      if(view==="review"&&(!a||a.correct))return false;
      return true;
    });
  }
  function renderList(reset){
    visible=filtered();
    $("result-count").textContent=visible.length+" questions found";
    const inView = id => visible.some(q=>String(q.id)===String(id));
    if(!inView(currentId)){const last=byId(state.lastId);currentId=(last&&inView(last.id))?last.id:(visible[0]?.id??null);}
    renderQuestion();
  }
  function renderQuestion(){
    const q=byId(currentId), card=$("question-card");
    if(!q){$("position").textContent="No question selected";card.innerHTML='<div class="empty">No questions match these filters.<br>Try clearing a filter or changing your search.</div>';$("previous").disabled=true;$("next").disabled=true;$("bookmark").disabled=true;return;}
    const index=visible.findIndex(x=>x.id===q.id), saved=answerState(q), bookmarked=state.bookmarks.includes(q.id);
    $("position").textContent="Question "+(index+1)+" of "+visible.length;
    $("bookmark").disabled=false;$("bookmark").textContent=bookmarked?"★":"☆";$("bookmark").setAttribute("aria-label",bookmarked?"Remove bookmark":"Bookmark question");
    $("previous").disabled=index<=0;$("next").disabled=index===visible.length-1;
    const letters="ABCDEFGHIJKLMNOPQRSTUVWXYZ";
    const options=(q.options||[]).map((option,i)=>{
      const correct=i===q.answer, chosen=saved&&saved.choice===i;
      const cls=saved?(correct?"correct":chosen?"incorrect":""):"";
      return '<button class="option '+cls+'" data-option="'+i+'" '+(saved?"disabled":"")+'><span class="option-letter">'+(saved&&correct?"✓":saved&&chosen?"×":letters[i]||i+1)+'</span><span>'+esc(option)+'</span></button>';
    }).join("");
    const reviewFlag=(REVIEW&&q.flag)?'<div class="review-warning"><b>Editorial review note:</b> '+esc(q.flag)+'</div>':"";
    let feedback="";
    if(saved) feedback='<div class="feedback '+(saved.correct?"good":"bad")+'">'+(saved.correct?"Correct — well done.":"Not quite. The correct answer is "+letters[q.answer]+".")+'</div>';
    const f=figFor(q), media=saved?((f?'<section class="explain-block">'+figHtml(f)+'</section>':"")+videosFor(q).map(v=>'<section class="explain-block">'+vidHtml(v)+'</section>').join("")):"";
    let emq="";
    if(q.kind==="EMQ"){const set=questions.filter(x=>x.kind==="EMQ"&&x.area===q.area&&x.chapter===q.chapter);emq='<p class="emq-set">EMQ set · '+set.length+' items · this is item '+(set.findIndex(x=>x.id===q.id)+1)+'. Pick the single best option from the shared list.</p>';}
    const explain=saved?'<div class="explanation"><section class="explain-block"><h3>WHY THIS IS THE ANSWER</h3><p>'+esc(q.why||"No explanation has been added yet.")+'</p>'+(q.hy?'<p><b>High-yield:</b> '+esc(q.hy)+'</p>':"")+(q.pearl?'<p><b>Clinical pearl:</b> '+esc(q.pearl)+'</p>':"")+'</section><section class="explain-block"><h3>WHY THE OTHER OPTIONS ARE WRONG</h3>'+(q.options||[]).map((o,i)=>hasWrong(q,i)?'<p><b>'+letters[i]+'. '+esc(o)+'</b><br>'+esc(q.wrong[i])+'</p>':"").join("")+'</section>'+media+(q.refs?'<section class="explain-block"><h3>SOURCE</h3><p class="reference" dir="auto">'+esc(q.refs)+'</p>'+(isDerived(q)?'<p class="derived">Answer based on RCOG / NICE / WHO references.</p>':"")+'</section>':"")+'<div class="report"><a href="'+esc(reportHref(q))+'">Report an error in this question</a></div></div>':"";
    card.innerHTML='<div class="question-meta"><span class="tag">'+esc(q.area)+'</span><span class="tag">'+esc(q.kind)+'</span><span class="tag gold">'+esc(q.chapter)+'</span>'+(REVIEW&&q.flag?'<span class="tag warn">REVIEW NOTE</span>':"")+'</div>'+emq+'<h2 dir="auto">'+esc(q.stem)+'</h2><div class="options">'+options+'</div>'+feedback+explain+reviewFlag;
    card.querySelectorAll("[data-zoom]").forEach(b=>b.addEventListener("click",()=>openLightbox(f)));
    card.querySelectorAll("[data-option]").forEach(btn=>btn.addEventListener("click",()=>choose(q,Number(btn.dataset.option))));
    state.lastId=q.id; saveState(); renderChrome(q);
  }
  /* ---- UX pass (10 Dec 2026): rail, chips, keyboard, mobile bar, resume ---- */
  let resumePending = true;
  const statusOf = q => { const a = answerState(q); return a ? (a.correct ? "right" : "wrong") : "new"; };
  function setStatusFilter(value){ $("status").value = value; renderList(true); }
  function activeFilters(){
    const out = [];
    const term = $("search").value.trim();
    if (term) out.push({ key:"search", label:"\u201c" + term + "\u201d" });
    if ($("area").value !== "all") out.push({ key:"area", label:$("area").value });
    if ($("kind").value !== "all") out.push({ key:"kind", label:$("kind").value });
    if ($("chapter").value !== "all") out.push({ key:"chapter", label:$("chapter").value });
    if ($("status").value !== "all") out.push({ key:"status", label:$("status").selectedOptions[0].textContent });
    if (view !== "study") out.push({ key:"view", label: view === "bookmarks" ? "Bookmarks" : "Review answers" });
    return out;
  }
  function renderChips(){
    const box = $("filter-chips"); if (!box) return;
    const list = activeFilters();
    box.innerHTML = list.map(f => '<span class="chip">' + esc(f.label) + '<button type="button" data-clear="' + f.key + '" aria-label="Remove filter ' + esc(f.label) + '">\u00d7</button></span>').join("");
    box.querySelectorAll("[data-clear]").forEach(b => b.addEventListener("click", () => {
      const k = b.dataset.clear;
      if (k === "search") $("search").value = "";
      else if (k === "view") {
        view = "study";
        document.querySelectorAll("[data-view]").forEach(x => x.classList.toggle("active", x.dataset.view === "study"));
        $("page-title").textContent = "Question bank";
      } else $(k).value = "all";
      if (k === "area" || k === "kind") rebuildChapters();
      renderList(true);
    }));
    const badge = $("filter-count");
    if (badge) { badge.textContent = list.length; badge.hidden = !list.length; }
    document.querySelectorAll(".chip-btn").forEach(b => b.setAttribute("aria-pressed", String($("status").value === b.dataset.status)));
  }
  function renderChrome(q){
    const attempted = Object.keys(state.answers).filter(id => byId(id)).length;
    const pct = questions.length ? Math.round(attempted / questions.length * 100) : 0;
    const prog = $("study-progress");
    if (prog) { prog.querySelector(".bar span").style.width = pct + "%"; prog.querySelector(".pct").textContent = pct + "% answered"; }
    const rail = $("rail");
    if (rail) {
      rail.innerHTML = visible.map((item, i) => {
        const st = statusOf(item), cur = q && String(item.id) === String(q.id);
        const stateText = st === "right" ? ", correct" : st === "wrong" ? ", incorrect" : ", not answered";
        return '<button type="button" class="rail-dot ' + st + (cur ? " current" : "") + '" data-jump="' + esc(item.id) + '" aria-label="Question ' + (i + 1) + stateText + '" title="' + esc(item.chapter || "") + '">' + (i + 1) + '</button>';
      }).join("");
      const cur = rail.querySelector(".current");
      if (cur) rail.scrollTo({ left: cur.offsetLeft - rail.clientWidth / 2 + cur.offsetWidth / 2, behavior: "auto" });
    }
    const idx = q ? visible.findIndex(x => String(x.id) === String(q.id)) : -1;
    const mob = $("mobile-actions");
    if (mob) {
      const pos = mob.querySelector(".mob-pos"); if (pos) pos.textContent = q ? (idx + 1) + " / " + visible.length : "\u2014";
      const fill = mob.querySelector(".mob-progress span"); if (fill) fill.style.width = (visible.length && idx >= 0 ? Math.round((idx + 1) / visible.length * 100) : 0) + "%";
      const mp = $("m-prev"), mn = $("m-next"), mb = $("m-bookmark");
      if (mp) mp.disabled = !q || idx <= 0;
      if (mn) mn.disabled = !q || idx === visible.length - 1;
      if (mb) { mb.disabled = !q; mb.textContent = (q && state.bookmarks.includes(q.id)) ? "\u2605" : "\u2606"; }
    }
    renderChips();
    if (resumePending) { resumePending = false; showResume(); }
  }
  function jumpTo(id){ const q = byId(id); if (!q) return; currentId = q.id; renderQuestion(); window.scrollTo({ top: 0, behavior: "smooth" }); }
  function showResume(){
    const box = $("resume"); if (!box) return;
    const last = byId(state.lastId);
    const attempted = Object.keys(state.answers).length;
    const idx = last ? visible.findIndex(q => String(q.id) === String(last.id)) : -1;
    if (!last || !attempted || idx < 0) { box.hidden = true; return; }
    box.innerHTML = '<span>Resumed where you left off \u00b7 <b>Question ' + (idx + 1) + ' of ' + visible.length + '</b></span><button type="button" id="start-over">Start from question 1</button>';
    box.hidden = false;
    const btn = box.querySelector("#start-over");
    if (btn) btn.addEventListener("click", () => { const first = visible[0]; if (first) { currentId = first.id; state.lastId = first.id; saveState(); renderQuestion(); } box.hidden = true; });
  }
  function toggleShortcuts(force){
    const box = $("shortcuts"); if (!box) return;
    const show = force === undefined ? box.hidden : force;
    box.hidden = !show;
    if (show) { const b = box.querySelector("button"); if (b) b.focus(); }
  }
  function initChrome(){
    const rail = $("rail");
    if (rail) rail.addEventListener("click", e => { const b = e.target.closest("[data-jump]"); if (b) jumpTo(b.dataset.jump); });
    document.querySelectorAll(".chip-btn").forEach(b => b.addEventListener("click", () => setStatusFilter($("status").value === b.dataset.status ? "all" : b.dataset.status)));
    const ft = $("filters-toggle");
    if (ft) ft.addEventListener("click", () => { const open = ft.closest(".filters").classList.toggle("open"); ft.setAttribute("aria-expanded", String(open)); });
    const mp = $("m-prev"), mn = $("m-next"), mb = $("m-bookmark");
    if (mp) mp.addEventListener("click", () => move(-1));
    if (mn) mn.addEventListener("click", () => move(1));
    if (mb) mb.addEventListener("click", () => $("bookmark").click());
    const sb = $("shortcuts-btn"); if (sb) sb.addEventListener("click", () => toggleShortcuts());
    const sc = $("shortcuts-close"); if (sc) sc.addEventListener("click", () => toggleShortcuts(false));
    const box = $("shortcuts"); if (box) box.addEventListener("click", e => { if (e.target === box) toggleShortcuts(false); });
    document.addEventListener("keydown", e => {
      const tag = (e.target.tagName || "").toLowerCase();
      if (tag === "input" || tag === "select" || tag === "textarea" || e.metaKey || e.ctrlKey || e.altKey) return;
      if (e.key === "Escape") { toggleShortcuts(false); return; }
      if (e.key === "?") { e.preventDefault(); toggleShortcuts(); return; }
      if (e.key === "/") { e.preventDefault(); $("search").focus(); return; }
      if (e.key === "ArrowRight" || e.key === "j" || e.key === "J" || e.key === "Enter") { e.preventDefault(); move(1); return; }
      if (e.key === "ArrowLeft" || e.key === "k" || e.key === "K") { e.preventDefault(); move(-1); return; }
      if (e.key === "b" || e.key === "B") { e.preventDefault(); $("bookmark").click(); return; }
      if (e.key === "r" || e.key === "R") { e.preventDefault(); $("random").click(); return; }
      const q = byId(currentId);
      if (!q || answerState(q)) return;
      let i = -1;
      if (/^[1-9]$/.test(e.key)) i = Number(e.key) - 1;
      else if (/^[a-z]$/i.test(e.key)) i = "abcdefghijklmnopqrstuvwxyz".indexOf(e.key.toLowerCase());
      if (i >= 0 && i < (q.options || []).length) { e.preventDefault(); choose(q, i); }
    });
  }
  function choose(q,choice){
    if(answerState(q))return;
    state.answers[q.id]={choice,correct:choice===q.answer,at:new Date().toISOString()};
    persist();renderQuestion();
    // on a phone the fixed action bar sits over the card: bring the verdict into view
    if(window.matchMedia("(max-width:900px)").matches){
      const fb=document.querySelector(".feedback");
      if(fb&&fb.getBoundingClientRect().top>window.innerHeight*0.55)fb.scrollIntoView({block:"center",behavior:"smooth"});
    }
  }
  function move(delta){
    const i=visible.findIndex(q=>q.id===currentId),next=visible[i+delta];
    if(next){currentId=next.id;renderQuestion();window.scrollTo({top:0,behavior:"smooth"});}
  }
  $("previous").addEventListener("click",()=>move(-1));
  $("next").addEventListener("click",()=>move(1));
  $("bookmark").addEventListener("click",()=>{const q=byId(currentId);if(!q)return;state.bookmarks=state.bookmarks.includes(q.id)?state.bookmarks.filter(id=>id!==q.id):[...state.bookmarks,q.id];persist();renderQuestion();renderList(false);});
  $("random").addEventListener("click",()=>{if(!visible.length)return;const pool=visible.filter(q=>q.id!==currentId);const q=(pool.length?pool:visible)[Math.floor(Math.random()*(pool.length||visible.length))];currentId=q.id;renderQuestion();});
  document.querySelectorAll("[data-view]").forEach(btn=>btn.addEventListener("click",()=>{view=btn.dataset.view;document.querySelectorAll("[data-view]").forEach(x=>x.classList.toggle("active",x===btn));$("page-title").textContent=view==="study"?"Question bank":view==="bookmarks"?"Bookmarked questions":"Review answers";renderList(true);}));
  initChrome();initFilters();updateStats();renderList(true);
})();
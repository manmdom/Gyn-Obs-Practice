(() => {
  "use strict";
  const REVIEW = /[?&#]review(=1|=true|&|$)/.test(location.search + location.hash);
  const questions = Array.isArray(window.QUESTIONS) ? window.QUESTIONS : [];
  // --- curriculum ordering ---
  const TOPICS = Array.isArray(window.CURRICULUM_TOPICS) ? window.CURRICULUM_TOPICS : [];
  const topicOf = {};
  TOPICS.forEach(t => (t.chapters || []).forEach(pair => { topicOf[pair[0] + "|" + pair[1]] = t; }));
  const topicFor = q => topicOf[q.area + "|" + q.chapter] || null;
  const firstIdx = {};
  questions.forEach((q, i) => {
    q._i = i;
    const t = topicFor(q);
    q._topicIdx = t ? t.id - 1 : null;
    q._topicLabel = t ? t.label : null;
    const k = q.area + "|" + q.chapter;
    if (!(k in firstIdx)) firstIdx[k] = i;
  });
  const chapPos = {};
  TOPICS.forEach(t => (t.chapters || []).forEach((pair, pos) => { chapPos[t.id + "|" + pair[0] + "|" + pair[1]] = pos; }));
  const kindRank = q => q.kind === "EMQ" ? 1 : 0;
  const cmpQ = (a, b) => {
    const am = a._topicIdx !== null, bm = b._topicIdx !== null;
    if (am !== bm) return am ? -1 : 1;
    if (am) {
      if (a._topicIdx !== b._topicIdx) return a._topicIdx - b._topicIdx;
      const ap = chapPos[(a._topicIdx + 1) + "|" + a.area + "|" + a.chapter] ?? 0;
      const bp = chapPos[(b._topicIdx + 1) + "|" + b.area + "|" + b.chapter] ?? 0;
      if (ap !== bp) return ap - bp;
      if (kindRank(a) !== kindRank(b)) return kindRank(a) - kindRank(b);
      return a._i - b._i;
    }
    const ai = firstIdx[a.area + "|" + a.chapter] ?? a._i, bi = firstIdx[b.area + "|" + b.chapter] ?? b._i;
    if (ai !== bi) return ai - bi;
    if (kindRank(a) !== kindRank(b)) return kindRank(a) - kindRank(b);
    return a._i - b._i;
  };
  // --- end curriculum ordering ---
  const $ = id => document.getElementById(id);
  const KEY = "obgyn_master_v2_state";
  const safeRead = () => { try { return JSON.parse(localStorage.getItem(KEY)) || {answers:{},bookmarks:[]}; } catch { return {answers:{},bookmarks:[]}; } };
  const state = safeRead();
  state.answers ||= {}; state.bookmarks ||= [];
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
    box.querySelectorAll("[data-weak]").forEach(b => b.addEventListener("click", () => { const w = weak[Number(b.dataset.weak)]; view = "study"; document.querySelectorAll("[data-view]").forEach(x => x.classList.toggle("active", x.dataset.view === "study")); $("page-title").textContent = "Question bank"; $("search").value = ""; $("status").value = "all"; $("area").value = w.q.area; $("kind").value = w.q.kind; rebuildChapters(); const wt = topicFor(w.q); $("chapter").value = wt ? "t:"+wt.id : "c:"+w.q.chapter; renderList(true); window.scrollTo({top:0,behavior:"smooth"}); }));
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
    const match = q => (area==="all"||q.area===area)&&(kind==="all"||q.kind===kind);
    let html = '<option value="all">All topics (curriculum order)</option>';
    ["Obstetrics","Gynecology"].forEach(group => {
      if (area!=="all" && area!==group) return;
      const items = TOPICS.filter(t => t.group===group).map(t => {
        const n = questions.filter(q => topicFor(q)===t && match(q)).length;
        return n ? '<option value="t:'+t.id+'">'+esc(t.label)+' ('+n+')</option>' : "";
      }).join("");
      if (items) html += '<optgroup label="'+esc(group)+' curriculum">'+items+'</optgroup>';
    });
    const outMap = {};
    questions.filter(q => !topicFor(q) && match(q)).forEach(q => { const k=q.area+"|"+q.chapter; (outMap[k] ||= {chapter:q.chapter, n:0}); outMap[k].n++; });
    const outKeys = Object.keys(outMap).sort((a,b)=>(firstIdx[a]??0)-(firstIdx[b]??0));
    if (outKeys.length) html += '<optgroup label="Outside curriculum">'+outKeys.map(k=>'<option value="c:'+esc(outMap[k].chapter)+'">'+esc(outMap[k].chapter)+' ('+outMap[k].n+')</option>').join("")+'</optgroup>';
    $("chapter").innerHTML = html;
    const valid = [...$("chapter").querySelectorAll("option")].some(o => o.value === prev);
    $("chapter").value = valid ? prev : "all";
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
      if(chapter!=="all"){
        if(chapter.startsWith("t:")){ if(topicFor(q)!==TOPICS.find(t=>"t:"+t.id===chapter))return false; }
        else if(chapter.startsWith("c:")){ if(q.chapter!==chapter.slice(2))return false; }
      }
      if(term&&!([q.stem,q.chapter,q._topicLabel||"",q.area,q.kind,...(q.options||[])].join(" ").toLowerCase().includes(term)))return false;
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
    visible=filtered().sort(cmpQ);
    $("result-count").textContent=visible.length+" questions found";
    if(reset||!visible.some(q=>String(q.id)===String(currentId)))currentId=visible[0]?.id??null;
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
    card.innerHTML='<div class="question-meta"><span class="tag">'+esc(q.area)+'</span><span class="tag">'+esc(q.kind)+'</span><span class="tag gold">'+esc(q.chapter)+'</span>'+(q._topicLabel?'<span class="tag topic">'+esc(q._topicLabel)+'</span>':'<span class="tag topic-out">Outside curriculum</span>')+(REVIEW&&q.flag?'<span class="tag warn">REVIEW NOTE</span>':"")+'</div>'+emq+'<h2 dir="auto">'+esc(q.stem)+'</h2><div class="options">'+options+'</div>'+feedback+explain+reviewFlag;
    card.querySelectorAll("[data-zoom]").forEach(b=>b.addEventListener("click",()=>openLightbox(f)));
    card.querySelectorAll("[data-option]").forEach(btn=>btn.addEventListener("click",()=>choose(q,Number(btn.dataset.option))));
  }
  function choose(q,choice){
    if(answerState(q))return;
    state.answers[q.id]={choice,correct:choice===q.answer,at:new Date().toISOString()};
    persist();renderQuestion();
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
  initFilters();updateStats();renderList(true);
})();
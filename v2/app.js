(() => {
  "use strict";
  const REVIEW = /[?&#]review(=1|=true|&|$)/.test(location.search + location.hash);
  const questions = Array.isArray(window.QUESTIONS) ? window.QUESTIONS : [];
  const $ = id => document.getElementById(id);
  const KEY = "obgyn_master_v2_state";
  const safeRead = () => { try { return JSON.parse(localStorage.getItem(KEY)) || {answers:{},bookmarks:[]}; } catch { return {answers:{},bookmarks:[]}; } };
  const state = safeRead();
  state.answers ||= {}; state.bookmarks ||= [];
  let view = "study", currentId = null, visible = [];
  const byId = id => questions.find(q => String(q.id) === String(id));
  const persist = () => { try { localStorage.setItem(KEY, JSON.stringify(state)); } catch {} updateStats(); };
  const esc = value => String(value ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
  const answerState = q => state.answers[q.id];
  function updateStats(){
    const attempted = Object.keys(state.answers).filter(id => byId(id));
    const correct = attempted.filter(id => state.answers[id].correct).length;
    $("stat-total").textContent = questions.length;
    $("stat-attempted").textContent = attempted.length;
    $("stat-accuracy").textContent = attempted.length ? Math.round(correct/attempted.length*100)+"%" : "—";
    $("stat-bookmarks").textContent = state.bookmarks.length;
  }
  function initFilters(){
    const chapters = [...new Set(questions.map(q=>q.chapter).filter(Boolean))].sort((a,b)=>a.localeCompare(b));
    $("chapter").innerHTML = '<option value="all">All chapters</option>'+chapters.map(c=>'<option value="'+esc(c)+'">'+esc(c)+'</option>').join("");
    ["search","area","kind","chapter","status"].forEach(id=>$(id).addEventListener(id==="search"?"input":"change",()=>{renderList(true);}));
    $("clear-filters").addEventListener("click",()=>{["search","area","kind","chapter","status"].forEach(id=>$(id).value=""+(id==="search"?"": "all"));renderList(true);});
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
    const explain=saved?'<div class="explanation"><section class="explain-block"><h3>WHY THIS IS THE ANSWER</h3><p>'+esc(q.why||"No explanation has been added yet.")+'</p>'+(q.hy?'<p><b>High-yield:</b> '+esc(q.hy)+'</p>':"")+(q.pearl?'<p><b>Clinical pearl:</b> '+esc(q.pearl)+'</p>':"")+'</section><section class="explain-block"><h3>WHY THE OTHER OPTIONS ARE WRONG</h3>'+(q.options||[]).map((o,i)=>i===q.answer?"":'<p><b>'+letters[i]+'. '+esc(o)+'</b><br>'+esc((q.wrong||[])[i]||"No option-specific explanation supplied in the source.")+'</p>').join("")+(q.refs?'<p class="reference"><b>References supplied with this question:</b> '+esc(q.refs)+'</p>':"")+'</section></div>':"";
    card.innerHTML='<div class="question-meta"><span class="tag">'+esc(q.area)+'</span><span class="tag">'+esc(q.kind)+'</span><span class="tag gold">'+esc(q.chapter)+'</span>'+(REVIEW&&q.flag?'<span class="tag warn">REVIEW NOTE</span>':"")+'</div><h2>'+esc(q.stem)+'</h2><div class="options">'+options+'</div>'+feedback+explain+reviewFlag;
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
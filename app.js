/* OB/GYN Question Bank - single-page app (no build step) */
(function () {
  "use strict";

  var QUESTIONS = window.QUESTIONS;
  var MEDIA = window.MEDIA;
  var VIDEO_RULES = window.VIDEO_RULES;
  var REPORT_EMAIL = "abcrainbowclub@proton.me";
  var STORE_KEY = "obgyn-bank-v1";
  var LETTERS = ["A", "B", "C", "D", "E", "F", "G", "H", "I", "J"];
  var REVIEW = /[?&#]review(=1|=true|&|$)/.test(location.search + location.hash);
  var GENERIC_WRONG = /^(Incorrect for this question\.|Does not fit the features described\.)$/;

  /* ---------- store ---------- */
  function loadStore() {
    try {
      var e = JSON.parse(localStorage.getItem(STORE_KEY) || "");
      return { answers: e.answers || {}, notes: e.notes !== false, bookmarks: e.bookmarks || [] };
    } catch (err) {
      return { answers: {}, notes: true, bookmarks: [] };
    }
  }
  function saveStore(s) {
    try { localStorage.setItem(STORE_KEY, JSON.stringify(s)); } catch (err) {}
  }
  var store = loadStore();

  /* ---------- helpers ---------- */
  function el(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text !== undefined) n.textContent = text;
    return n;
  }
  function stats(qs, answers) {
    var done = 0, right = 0;
    for (var i = 0; i < qs.length; i++) {
      var a = answers[qs[i].id];
      if (a !== undefined) { done++; if (a === qs[i].answer) right++; }
    }
    return { done: done, right: right, total: qs.length };
  }
  function byAreaKind(area, kind) {
    return QUESTIONS.filter(function (q) { return q.area === area && q.kind === kind; });
  }
  function chaptersOf(qs) {
    var seen = {}, out = [];
    qs.forEach(function (q) { if (!seen[q.chapter]) { seen[q.chapter] = 1; out.push(q.chapter); } });
    return out;
  }
  function hasWrongText(q, i) {
    return i !== q.answer && !!q.wrong[i] && !GENERIC_WRONG.test(String(q.wrong[i]).trim());
  }
  function isDerived(q) {
    return !!q.flag && /ANSWER NOT FROM KEY/.test(q.flag);
  }
  function figFor(q) {
    if (MEDIA.special[q.id]) return MEDIA.special[q.id];
    if (MEDIA.ai[q.id]) {
      return { src: MEDIA.ai[q.id], alt: "AI-generated illustration related to this question", caption: "AI-generated illustration, may be simplified.", credit: "", licence: "", url: "", ai: true };
    }
    var c = MEDIA.figs[q.id];
    if (c) {
      return { src: c.src, alt: "Illustration related to this question: " + c.title, caption: "Illustration related to the topic of this question.", credit: c.credit, licence: c.licence, url: c.url };
    }
    return null;
  }
  function videosFor(q) {
    var ch = q.orig || q.chapter;
    var text = (q.stem + " " + q.options.join(" "));
    var out = [];
    for (var i = 0; i < VIDEO_RULES.length; i++) {
      if (VIDEO_RULES[i].chapters.indexOf(ch) >= 0) {
        VIDEO_RULES[i].vids.forEach(function (t) {
          var v = MEDIA.videos.filter(function (x) { return x.title === t; })[0];
          if (v && out.indexOf(v) < 0) out.push(v);
        });
      }
    }
    if (ch === "Ovarian cancer" || ch === "Ovarian tumours" || (ch === "Gynaecological oncology" && /ovar/i.test(text))) {
      MEDIA.videos.forEach(function (v) {
        if (/ovarian cancer/i.test(v.title) && out.indexOf(v) < 0) out.push(v);
      });
    }
    if (/candid|thrush|curdy/i.test(text)) {
      var z = MEDIA.videos.filter(function (v) { return v.title === "Candidal infections"; })[0];
      if (z && out.indexOf(z) < 0) out.push(z);
    }
    if (/syphilis|treponema/i.test(text)) {
      var s = MEDIA.videos.filter(function (v) { return v.title === "Syphilis"; })[0];
      if (s && out.indexOf(s) < 0) out.push(s);
    }
    return out;
  }
  function reportHref(q) {
    var subject = "Error report: question " + q.id + " (" + q.chapter + ")";
    var body = "Question ID: " + q.id + "\nArea: " + q.area + " / " + q.kind + "\nChapter: " + q.chapter + "\n\nWhat is wrong:\n\n\nSuggested correction:\n";
    return "mailto:" + REPORT_EMAIL + "?subject=" + encodeURIComponent(subject) + "&body=" + encodeURIComponent(body);
  }

  /* ---------- ring ---------- */
  function ring(value, size, stroke, label, tone) {
    size = size || 56; stroke = stroke || 6; tone = tone || "teal";
    var r = (size - stroke) / 2, c = 2 * Math.PI * r;
    var wrap = el("div", "ring ring-" + tone);
    wrap.style.width = size + "px"; wrap.style.height = size + "px";
    wrap.setAttribute("role", "img");
    wrap.setAttribute("aria-label", Math.round(value * 100) + " percent");
    var ns = "http://www.w3.org/2000/svg";
    var svg = document.createElementNS(ns, "svg");
    svg.setAttribute("width", size); svg.setAttribute("height", size);
    svg.setAttribute("viewBox", "0 0 " + size + " " + size);
    var bg = document.createElementNS(ns, "circle");
    bg.setAttribute("cx", size / 2); bg.setAttribute("cy", size / 2); bg.setAttribute("r", r);
    bg.setAttribute("class", "ring-bg"); bg.setAttribute("stroke-width", stroke); bg.setAttribute("fill", "none");
    var fg = document.createElementNS(ns, "circle");
    fg.setAttribute("cx", size / 2); fg.setAttribute("cy", size / 2); fg.setAttribute("r", r);
    fg.setAttribute("class", "ring-fg"); fg.setAttribute("stroke-width", stroke); fg.setAttribute("fill", "none");
    fg.setAttribute("stroke-dasharray", c);
    fg.setAttribute("stroke-dashoffset", c);
    fg.setAttribute("stroke-linecap", "round");
    fg.setAttribute("transform", "rotate(-90 " + size / 2 + " " + size / 2 + ")");
    svg.appendChild(bg); svg.appendChild(fg);
    wrap.appendChild(svg);
    wrap.appendChild(el("span", "ring-label", label !== undefined ? label : Math.round(value * 100) + "%"));
    requestAnimationFrame(function () { fg.setAttribute("stroke-dashoffset", c * (1 - value)); });
    return wrap;
  }

  /* ---------- lightbox ---------- */
  function openLightbox(fig) {
    var zoom = 1;
    var lb = el("div", "lb");
    lb.setAttribute("role", "dialog");
    lb.setAttribute("aria-modal", "true");
    lb.setAttribute("aria-label", "Image viewer");
    var bar = el("div", "lb-bar");
    var minus = el("button", null, "−"); minus.type = "button"; minus.setAttribute("aria-label", "Zoom out");
    var pct = el("span", null, "100%");
    var plus = el("button", null, "+"); plus.type = "button"; plus.setAttribute("aria-label", "Zoom in");
    var close = el("button", "lb-close", "Close"); close.type = "button"; close.setAttribute("aria-label", "Close");
    bar.appendChild(minus); bar.appendChild(pct); bar.appendChild(plus); bar.appendChild(close);
    var stage = el("div", "lb-stage");
    var img = document.createElement("img");
    img.src = fig.src; img.alt = fig.alt || "";
    stage.appendChild(img);
    var cap = el("p", "lb-cap");
    cap.appendChild(document.createTextNode((fig.caption || "") + " "));
    if (!fig.ai) cap.appendChild(document.createTextNode("Image: " + fig.credit + ", " + fig.licence + ". "));
    if (fig.url) {
      var a = el("a", null, "Source"); a.href = fig.url; a.target = "_blank"; a.rel = "noreferrer";
      cap.appendChild(a);
    }
    lb.appendChild(bar); lb.appendChild(stage); lb.appendChild(cap);
    function setZoom(z) {
      zoom = Math.min(4, Math.max(1, z));
      img.style.width = zoom * 100 + "%";
      pct.textContent = Math.round(zoom * 100) + "%";
    }
    minus.addEventListener("click", function () { setZoom(zoom - 0.5); });
    plus.addEventListener("click", function () { setZoom(zoom + 0.5); });
    stage.addEventListener("click", function () { setZoom(zoom === 1 ? 2 : 1); });
    function done() { document.body.removeChild(lb); window.removeEventListener("keydown", onKey); }
    close.addEventListener("click", done);
    function onKey(e) { if (e.key === "Escape") done(); }
    window.addEventListener("keydown", onKey);
    document.body.appendChild(lb);
  }

  function figureCard(fig) {
    var f = el("figure", "fig");
    var btn = el("button", "fig-btn"); btn.type = "button"; btn.setAttribute("aria-label", "Enlarge image");
    var img = document.createElement("img");
    img.src = fig.src; img.alt = fig.alt || ""; img.loading = "lazy";
    btn.appendChild(img);
    btn.appendChild(el("span", "fig-zoom", "Tap to zoom"));
    btn.addEventListener("click", function () { openLightbox(fig); });
    f.appendChild(btn);
    var cap = el("figcaption");
    cap.appendChild(document.createTextNode((fig.caption || "") + " "));
    if (!fig.ai) {
      var cr = el("span", "fig-credit");
      cr.appendChild(document.createTextNode("Image: " + fig.credit + ", " + fig.licence + ", "));
      var a = el("a", null, "Wikimedia Commons"); a.href = fig.url; a.target = "_blank"; a.rel = "noreferrer";
      cr.appendChild(a); cr.appendChild(document.createTextNode("."));
      cap.appendChild(cr);
    }
    f.appendChild(cap);
    return f;
  }

  function videoCard(v) {
    var f = el("figure", "vid");
    var vid = document.createElement("video");
    vid.controls = true; vid.preload = "none"; vid.playsInline = true;
    vid.setAttribute("aria-label", v.title);
    var src = document.createElement("source");
    src.src = v.src; src.type = "video/webm";
    vid.appendChild(src);
    vid.appendChild(document.createTextNode("Your browser cannot play this video."));
    f.appendChild(vid);
    var cap = el("figcaption");
    var b = el("b", null, v.title);
    cap.appendChild(b); cap.appendChild(document.createTextNode(" "));
    var cr = el("span", "fig-credit");
    cr.appendChild(document.createTextNode("Video: " + v.credit + ", " + v.licence + ", "));
    var a = el("a", null, "Wikimedia Commons"); a.href = v.url; a.target = "_blank"; a.rel = "noreferrer";
    cr.appendChild(a);
    cr.appendChild(document.createTextNode(" (opens the video page if it will not play here)."));
    cap.appendChild(cr);
    f.appendChild(cap);
    return f;
  }

  /* ---------- app state ---------- */
  var root = document.getElementById("root");
  var state = { area: "Obstetrics", kind: "MCQ", set: null };
  // set: {chapter: string|null, ids: number[]|null, label: string}

  function render() {
    root.innerHTML = "";
    if (state.set) renderSession();
    else renderHome();
    if (REVIEW) {
      var b = el("div", "review-badge", "review");
      root.appendChild(b);
    }
  }

  /* ---------- home ---------- */
  function renderHome() {
    var main = el("main", "wrap home");
    var qs = byAreaKind(state.area, state.kind);
    var all = stats(QUESTIONS, store.answers);
    var cur = stats(qs, store.answers);

    var hero = el("header", "hero rise");
    var hd = el("div");
    hd.appendChild(el("p", "eyebrow", "Medical question bank"));
    hd.appendChild(el("h1", null, "OB/GYN practice"));
    hd.appendChild(el("p", "sub", "Choose a set, answer, and read the explanation. Progress is saved on this device."));
    hero.appendChild(hd);
    hero.appendChild(ring(all.done / all.total, 84, 8, all.done + "/" + all.total));
    main.appendChild(hero);

    var seg1 = el("div", "seg rise"); seg1.style.animationDelay = "60ms";
    seg1.setAttribute("role", "group"); seg1.setAttribute("aria-label", "Subject");
    ["Obstetrics", "Gynecology"].forEach(function (a) {
      var b = el("button", state.area === a ? "on" : "", a); b.type = "button";
      b.addEventListener("click", function () { state.area = a; render(); });
      seg1.appendChild(b);
    });
    main.appendChild(seg1);

    var seg2 = el("div", "seg rise"); seg2.style.animationDelay = "100ms";
    seg2.setAttribute("role", "group"); seg2.setAttribute("aria-label", "Question type");
    [["MCQ", "MCQs · knowledge"], ["EMQ", "EMQs · clinical cases"]].forEach(function (p) {
      var b = el("button", state.kind === p[0] ? "on" : "", p[1]); b.type = "button";
      b.addEventListener("click", function () { state.kind = p[0]; render(); });
      seg2.appendChild(b);
    });
    main.appendChild(seg2);

    var grid = el("section", "grid");
    grid.setAttribute("aria-label", "Chapters");

    // All chapters card
    var allBtn = el("button", "card chap all rise"); allBtn.type = "button"; allBtn.style.animationDelay = "140ms";
    allBtn.appendChild(ring(cur.total ? cur.done / cur.total : 0, 56, 6, cur.done + "/" + cur.total));
    var at = el("div", "chap-txt");
    at.appendChild(el("strong", null, "All chapters"));
    at.appendChild(el("span", null, cur.total + " questions" + (cur.done ? " · " + Math.round(100 * cur.right / Math.max(cur.done, 1)) + "% correct" : "")));
    allBtn.appendChild(at);
    allBtn.addEventListener("click", function () { state.set = { chapter: null }; render(); });
    grid.appendChild(allBtn);

    // Bookmarked card
    var bmQs = QUESTIONS.filter(function (q) { return store.bookmarks.indexOf(q.id) >= 0; });
    if (bmQs.length) {
      var bd = stats(bmQs, store.answers);
      var bmBtn = el("button", "card chap rise"); bmBtn.type = "button"; bmBtn.style.animationDelay = "160ms";
      bmBtn.appendChild(ring(bd.total ? bd.done / bd.total : 0, 56, 6, bd.done + "/" + bd.total, "amber"));
      var bt = el("div", "chap-txt");
      bt.appendChild(el("strong", null, "★ Bookmarked"));
      bt.appendChild(el("span", null, bmQs.length + " question" + (bmQs.length === 1 ? "" : "s") + (bd.done ? " · " + Math.round(100 * bd.right / Math.max(bd.done, 1)) + "% correct" : "")));
      bmBtn.appendChild(bt);
      bmBtn.addEventListener("click", function () { state.set = { ids: bmQs.map(function (q) { return q.id; }), label: "Bookmarked" }; render(); });
      grid.appendChild(bmBtn);
    }

    chaptersOf(qs).forEach(function (ch, i) {
      var cqs = qs.filter(function (q) { return q.chapter === ch; });
      var g = stats(cqs, store.answers);
      var btn = el("button", "card chap rise"); btn.type = "button";
      btn.style.animationDelay = (180 + i * 35) + "ms";
      btn.appendChild(ring(g.total ? g.done / g.total : 0, 56, 6, g.done + "/" + g.total, g.done && g.right === g.done ? "green" : "teal"));
      var t = el("div", "chap-txt");
      var st = el("strong", null, ch); st.dir = "auto";
      t.appendChild(st);
      t.appendChild(el("span", null, g.total + " question" + (g.total === 1 ? "" : "s") + (g.done ? " · " + Math.round(100 * g.right / g.done) + "% correct" : "")));
      btn.appendChild(t);
      btn.addEventListener("click", function () { state.set = { chapter: ch }; render(); });
      grid.appendChild(btn);
    });
    main.appendChild(grid);

    // Weak topics
    var weak = chaptersOf(qs).map(function (ch) {
      var cqs = qs.filter(function (q) { return q.chapter === ch; });
      var g = stats(cqs, store.answers);
      return { chapter: ch, done: g.done, right: g.right, acc: g.done ? g.right / g.done : 1 };
    }).filter(function (w) { return w.done >= 2 && w.acc < 0.7; })
      .sort(function (a, b) { return a.acc - b.acc || b.done - a.done; })
      .slice(0, 3);
    if (weak.length) {
      var sec = el("section", "weak-sec rise");
      sec.style.animationDelay = "220ms";
      sec.appendChild(el("h2", null, "Weak topics"));
      sec.appendChild(el("p", "sub", "Chapters where your answered questions score below 70%. Tap one to practise it again."));
      var wg = el("div", "grid");
      weak.forEach(function (w, i) {
        var btn = el("button", "card chap rise"); btn.type = "button";
        btn.style.animationDelay = (240 + i * 35) + "ms";
        btn.appendChild(ring(w.acc, 56, 6, Math.round(w.acc * 100) + "%", "red"));
        var t = el("div", "chap-txt");
        var st = el("strong", null, w.chapter); st.dir = "auto";
        t.appendChild(st);
        t.appendChild(el("span", null, w.right + "/" + w.done + " correct"));
        btn.appendChild(t);
        btn.addEventListener("click", function () { state.set = { chapter: w.chapter }; render(); });
        wg.appendChild(btn);
      });
      sec.appendChild(wg);
      main.appendChild(sec);
    }

    var foot = el("footer", "foot");
    foot.appendChild(el("p", null, "For education only. Each explanation cites its source. Progress is saved on this device only."));
    main.appendChild(foot);
    root.appendChild(main);
  }

  /* ---------- session ---------- */
  var sess = null; // {qs, title, idx, finished, reviewIds, scrollAnchor}
  function renderSession() {
    if (!sess || sess.setKey !== setKey()) {
      var qs;
      var label;
      if (state.set.ids) {
        var idset = state.set.ids;
        qs = QUESTIONS.filter(function (q) { return idset.indexOf(q.id) >= 0; });
        label = state.set.label || "Set";
      } else {
        qs = byAreaKind(state.area, state.kind);
        if (state.set.chapter) qs = qs.filter(function (q) { return q.chapter === state.set.chapter; });
        label = state.area + " · " + state.kind + (state.set.chapter ? " · " + state.set.chapter : "");
      }
      var first = 0;
      for (var i = 0; i < qs.length; i++) { if (store.answers[qs[i].id] === undefined) { first = i; break; } first = i; }
      sess = { setKey: setKey(), all: qs, qs: qs, title: label, idx: first, finished: false, reviewIds: null };
    }
    var list = sess.qs;
    var d = stats(list, store.answers);

    if (sess.finished || !list.length) {
      renderFinish(list, d);
      return;
    }

    var q = list[Math.min(sess.idx, list.length - 1)];
    var k = store.answers[q.id];
    var answered = k !== undefined;

    var main = el("main", "wrap sess");
    var anchor = el("div");
    main.appendChild(anchor);

    var top = el("div", "topbar");
    var back = el("button", "back", "‹ Sets"); back.type = "button"; back.setAttribute("aria-label", "Back to sets");
    back.addEventListener("click", exitSet);
    top.appendChild(back);
    var tt = el("span", "topt", sess.title); tt.dir = "auto";
    top.appendChild(tt);
    top.appendChild(el("span", "cnt", (sess.idx + 1) + "/" + list.length));
    var bmBtn = el("button", "bm" + (store.bookmarks.indexOf(q.id) >= 0 ? " on" : ""), store.bookmarks.indexOf(q.id) >= 0 ? "★" : "☆");
    bmBtn.type = "button";
    bmBtn.setAttribute("aria-label", store.bookmarks.indexOf(q.id) >= 0 ? "Remove bookmark" : "Bookmark this question");
    bmBtn.addEventListener("click", function () {
      var ix = store.bookmarks.indexOf(q.id);
      if (ix >= 0) store.bookmarks.splice(ix, 1); else store.bookmarks.push(q.id);
      saveStore(store);
      render();
    });
    top.appendChild(bmBtn);
    main.appendChild(top);

    var bar = el("div", "bar");
    bar.setAttribute("role", "progressbar");
    bar.setAttribute("aria-valuemin", "0");
    bar.setAttribute("aria-valuemax", String(list.length));
    bar.setAttribute("aria-valuenow", String(d.done));
    var fill = el("i"); fill.style.width = (d.done / list.length * 100) + "%";
    bar.appendChild(fill);
    main.appendChild(bar);

    var card = el("article", "card qcard rise");
    var meta = el("p", "meta");
    meta.appendChild(document.createTextNode(q.kind + " · "));
    var chs = el("span"); chs.dir = "auto"; chs.textContent = q.chapter;
    meta.appendChild(chs);
    card.appendChild(meta);
    var stem = el("p", "stem", q.stem); stem.dir = "auto";
    card.appendChild(stem);

    var opts = el("div", "opts");
    opts.setAttribute("role", "group"); opts.setAttribute("aria-label", "Answer options");
    q.options.forEach(function (opt, i) {
      var cls = "";
      if (answered) cls = i === q.answer ? "right" : (k === i ? "wrong" : "dim");
      var b = el("button", "opt stag " + cls);
      b.type = "button"; b.disabled = answered;
      b.style.animationDelay = (80 + i * 50) + "ms";
      var letter = el("span", "letter", cls === "right" ? "✓" : cls === "wrong" ? "✕" : LETTERS[i]);
      b.appendChild(letter);
      var ot = el("span"); ot.dir = "auto"; ot.textContent = opt;
      b.appendChild(ot);
      b.addEventListener("click", function () {
        store.answers[q.id] = i;
        saveStore(store);
        render();
      });
      opts.appendChild(b);
    });
    card.appendChild(opts);

    if (answered) {
      var expl = el("section", "expl");
      expl.setAttribute("aria-live", "polite");
      expl.appendChild(el("div", "verdict " + (k === q.answer ? "ok" : "no"), k === q.answer ? "Correct" : "Not quite. The answer is " + LETTERS[q.answer] + "."));

      var e1 = el("div", "ecard e1");
      e1.appendChild(el("h3", null, "Why this is the answer"));
      var wp = el("p"); wp.dir = "auto"; wp.textContent = q.why;
      e1.appendChild(wp);
      expl.appendChild(e1);

      if (q.options.some(function (o, i) { return hasWrongText(q, i); })) {
        var e2 = el("div", "ecard e2");
        e2.appendChild(el("h3", null, "Why the other options are wrong"));
        var ul = el("ul");
        q.options.forEach(function (opt, i) {
          if (!hasWrongText(q, i)) return;
          var li = el("li");
            var bb = el("b", null, LETTERS[i] + ".");
          li.appendChild(bb); li.appendChild(document.createTextNode(" "));
          var sp = el("span"); sp.dir = "auto"; sp.textContent = q.wrong[i];
          li.appendChild(sp);
          ul.appendChild(li);
        });
        e2.appendChild(ul);
        expl.appendChild(e2);
      }

      if (q.hy) {
        var hy = el("div", "ecard hy");
        hy.appendChild(el("h3", null, "High-yield"));
        var hp = el("p"); hp.dir = "auto"; hp.textContent = q.hy;
        hy.appendChild(hp);
        expl.appendChild(hy);
      }
      if (q.pearl) {
        var pc = el("div", "ecard pearl");
        pc.appendChild(el("h3", null, "Clinical pearl"));
        var pp = el("p"); pp.dir = "auto"; pp.textContent = q.pearl;
        pc.appendChild(pp);
        expl.appendChild(pc);
      }

      var fig = figFor(q);
      if (fig) {
        var e3 = el("div", "ecard e3");
        e3.appendChild(figureCard(fig));
        expl.appendChild(e3);
      }

      videosFor(q).forEach(function (v) {
        var vc = el("div", "ecard e3");
        vc.appendChild(videoCard(v));
        expl.appendChild(vc);
      });

      var e4 = el("div", "ecard e4 src");
      e4.appendChild(el("h3", null, "Source"));
      var rp = el("p"); rp.dir = "auto"; rp.textContent = q.refs;
      e4.appendChild(rp);
      if (isDerived(q)) e4.appendChild(el("p", "derived", "Answer based on RCOG / NICE / WHO references."));
      expl.appendChild(e4);

      if (REVIEW && q.flag) {
        var e5 = el("div", "ecard e5 note");
        e5.appendChild(el("h3", null, "Review note"));
        var fp = el("p"); fp.dir = "auto"; fp.textContent = q.flag;
        e5.appendChild(fp);
        expl.appendChild(e5);
      }

      card.appendChild(expl);
    }
    main.appendChild(card);

    var nav = el("nav", "nav");
    var prev = el("button", "btn ghost", "Previous"); prev.type = "button"; prev.disabled = sess.idx === 0;
    prev.addEventListener("click", function () { sess.idx = Math.max(0, sess.idx - 1); render(); scrollTop(); });
    nav.appendChild(prev);
    if (sess.idx < list.length - 1) {
      var next = el("button", "btn", answered ? "Next" : "Skip"); next.type = "button";
      next.addEventListener("click", function () { sess.idx++; render(); scrollTop(); });
      nav.appendChild(next);
    } else {
      var fin = el("button", "btn", "Finish"); fin.type = "button";
      fin.addEventListener("click", function () { sess.finished = true; render(); scrollTop(); });
      nav.appendChild(fin);
    }
    main.appendChild(nav);

    if (answered) {
      var rep = el("div", "report");
      var ra = el("a", null, "Report an error in this question");
      ra.href = reportHref(q);
      rep.appendChild(ra);
      main.appendChild(rep);
    }

    root.appendChild(main);
    sess.anchor = anchor;
  }

  function renderFinish(list, d) {
    var missed = sess.all.filter(function (q) {
      var a = store.answers[q.id];
      return a !== undefined && a !== q.answer;
    }).map(function (q) { return q.id; });
    var T = d.done ? d.right / d.done : 0;
    var main = el("main", "wrap done");
    var card = el("div", "card finish rise");
    card.appendChild(el("p", "eyebrow", "Set complete"));
    var h = el("h2", null, sess.title); h.dir = "auto";
    card.appendChild(h);
    card.appendChild(ring(T, 150, 12, d.right + "/" + d.total, T >= 0.7 ? "green" : "amber"));
    card.appendChild(el("p", "sub", (d.done < d.total ? (d.total - d.done) + " unanswered. " : "") + Math.round(T * 100) + "% correct of answered."));
    var row = el("div", "row");
    if (missed.length) {
      var rb = el("button", "btn", "Review " + missed.length + " missed"); rb.type = "button";
      rb.addEventListener("click", function () {
        sess.qs = sess.all.filter(function (q) { return missed.indexOf(q.id) >= 0; });
        sess.idx = 0; sess.finished = false;
        render(); scrollTop();
      });
      row.appendChild(rb);
    }
    var bq = el("button", "btn ghost", "Back to questions"); bq.type = "button";
    bq.addEventListener("click", function () { sess.qs = sess.all; sess.idx = 0; sess.finished = false; render(); scrollTop(); });
    row.appendChild(bq);
    var as = el("button", "btn ghost", "All sets"); as.type = "button";
    as.addEventListener("click", exitSet);
    row.appendChild(as);
    card.appendChild(row);
    main.appendChild(card);
    root.appendChild(main);
  }

  function setKey() {
    return state.area + "|" + state.kind + "|" + (state.set ? (state.set.chapter || (state.set.ids ? state.set.ids.join(",") : "ALL")) : "");
  }
  function exitSet() { state.set = null; sess = null; render(); }
  function scrollTop() { window.scrollTo({ top: 0, block: "start" }); }

  render();
})();

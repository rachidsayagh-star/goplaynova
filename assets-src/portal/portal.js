(function(){try{var d=CanvasRenderingContext2D.prototype.drawImage;CanvasRenderingContext2D.prototype.drawImage=function(img){if(img&&img.complete!==undefined&&img.naturalWidth===0)return;try{return d.apply(this,arguments)}catch(e){}}}catch(e){}})();
/* GoPlayNova portal behaviour: drawer, live search, tabs, tag filter, SEO expand.
   Theme + language cycle live in site.js. No login anywhere. */
(function () {
  "use strict";

  /* PageSpeed iter6: run non-critical init in idle time, after LCP.
     Long tasks from portal init (hearts on ~155 cards, index parse,
     stats) were competing with the hero paint on slow phones. */
  function onIdle(fn, timeout) {
    if ("requestIdleCallback" in window) {
      requestIdleCallback(fn, { timeout: timeout || 2000 });
    } else {
      setTimeout(fn, 350);
    }
  }


  /* ---------- long-press guard (owner 2026-12-12) ----------
     Holding a control button must not open the Android copy/paste
     context menu or start a text selection inside the game stage. */
  var stageEl = document.getElementById("stage");
  if (stageEl) {
    ["contextmenu", "selectstart", "dragstart"].forEach(function (ev) {
      stageEl.addEventListener(ev, function (e) { e.preventDefault(); });
    });
  }


  /* ---------- fullscreen lock (owner 2026-12-12) ----------
     In fullscreen the game alone fills the screen: no scrolling down to
     the description, no stage bigger than the screen shifting under the
     finger. Games that request fullscreen on <html> are redirected to
     the stage element; page scroll is locked while fullscreen lasts. */
  var fsStage = document.getElementById("stage") ||
                document.getElementById("frame") ||
                document.getElementById("rally");
  if (fsStage) {
    var fsStyle = document.createElement("style");
    /* Normal mode (owner 2026-12-13): stage fills the viewport and its
       menu overlay captures swipes, so allow vertical pan to scroll the
       page to the description and let overlay scroll chain to the page.
       Fullscreen rules below re-lock everything. */
    fsStyle.textContent =
      "#stage,#frame,#rally{touch-action:pan-y!important;" +
      "overscroll-behavior:auto!important}" +
      "#stage .ov,#frame .ov,#rally .ov{overscroll-behavior:auto!important}" +
      "html.gpn-fs-lock,html.gpn-fs-lock body{overflow:hidden!important;" +
      "overscroll-behavior:none!important;height:100dvh!important}" +
      "body.gpn-fs-lock{position:fixed!important;inset:0!important;" +
      "width:100%!important;touch-action:none}" +
      "#stage:fullscreen,#frame:fullscreen,#rally:fullscreen{" +
      "width:100dvw!important;height:100dvh!important;" +
      "max-width:100dvw!important;max-height:100dvh!important;" +
      "min-width:0!important;min-height:0!important;margin:0!important;" +
      "border-radius:0!important;border:0!important;overflow:hidden!important;" +
      "touch-action:none!important;box-sizing:border-box}" +
      /* Owner 2026-12-13: HUD (back/fullscreen) must stay tappable above
         menu overlays, which otherwise cover it and kill both buttons. */
      "#stage #hud,#frame #hud,#rally #hud,#stage .hud,#frame .hud," +
      "#rally .hud,#stage .topbar,.rally-bar{position:relative;z-index:40!important}" +
      "#fsBtn,#fsBtn2,#fullBtn,#rallyFull,#rallyExitFull,#backBtn," +
      "button[onclick*=\"fullscreen\"]{" +
      "pointer-events:auto!important;z-index:41!important}"; /* no position:relative: it un-absoluted .hud-corner back buttons in early games, stretching them full-width (owner screenshot 2026-12-14) */
    document.head.appendChild(fsStyle);
    if (window.Element && Element.prototype.requestFullscreen &&
        !Element.prototype.__gpnFsPatched) {
      var origFs = Element.prototype.requestFullscreen;
      Element.prototype.requestFullscreen = function (opts) {
        if ((this === document.documentElement || this === document.body) &&
            fsStage && fsStage !== this) {
          try { return origFs.call(fsStage, opts); }
          catch (e) { return origFs.call(fsStage); }
        }
        return origFs.call(this, opts);
      };
      Element.prototype.__gpnFsPatched = true;
    }
    var savedScrollY = 0;
    document.addEventListener("fullscreenchange", function () {
      var on = !!document.fullscreenElement;
      if (on) {
        savedScrollY = window.scrollY || 0;
        document.documentElement.classList.add("gpn-fs-lock");
        document.body.classList.add("gpn-fs-lock");
        document.documentElement.dataset.gpnFs = "1";
      } else {
        document.documentElement.classList.remove("gpn-fs-lock");
        document.body.classList.remove("gpn-fs-lock");
        delete document.documentElement.dataset.gpnFs;
        window.scrollTo(0, savedScrollY);
      }
    });
    document.addEventListener("touchmove", function (e) {
      if (!document.fullscreenElement) return;
      var t = e.target;
      var sc = t && t.closest &&
        t.closest("[data-gpn-scroll],.scrollable,[class*=\"scroll\"]");
      if (sc && sc.scrollHeight > sc.clientHeight + 4) return;
      if (e.cancelable) e.preventDefault();
    }, { passive: false });

    /* Strict lock: no sideways/vertical movement, no wheel/gesture scroll.
       Owner 2026-12-13: the fullscreen button must toggle BOTH ways
       (enter and exit), and the in-game back button must land on the
       same-language homepage. Both are handled here in capture phase so
       no per-game handler, overlay, or stale data-home/HOMES value can
       break them (double-language /ar/ar/ 404 lesson). */
    document.addEventListener("wheel", function (e) {
      if (document.fullscreenElement && e.cancelable) e.preventDefault();
    }, { passive: false });
    ["gesturestart", "gesturechange"].forEach(function (ev) {
      document.addEventListener(ev, function (e) {
        if (document.fullscreenElement && e.cancelable) e.preventDefault();
      }, { passive: false });
    });
    document.addEventListener("click", function (e) {
      var t = e.target;
      if (!t || !t.closest) return;
      if (t.closest("#fsBtn,#fsBtn2,#fullBtn,#rallyFull,#rallyExitFull,button[onclick*=\"fullscreen\"]")) {
        e.preventDefault(); e.stopPropagation(); e.stopImmediatePropagation();
        try {
          if (document.fullscreenElement) {
            var xp = document.exitFullscreen();
            if (xp && xp.catch) xp.catch(function () {});
          } else if (fsStage.requestFullscreen) {
            var rp = fsStage.requestFullscreen();
            if (rp && rp.catch) rp.catch(function () {});
          }
        } catch (err) {}
        return;
      }
      if (t.closest("#backBtn")) {
        e.preventDefault(); e.stopPropagation(); e.stopImmediatePropagation();
        var m = location.pathname.match(/^\/(ar|fr|es|pt)\/games\//);
        var home = m ? "/" + m[1] + "/" : "/";
        var go = function () { location.href = home; };
        if (document.fullscreenElement && document.exitFullscreen) {
          try {
            var ep = document.exitFullscreen();
            if (ep && ep.then) { ep.then(go, go); setTimeout(go, 400); }
            else setTimeout(go, 250);
          } catch (err) { go(); }
        } else { go(); }
      }
    }, true);
    document.documentElement.dataset.gpnFsStrict = "1";
  }

  /* ---------- drawer ---------- */
  var drawer = document.getElementById("drawer");
  var scrim = document.getElementById("scrim");
  var menuBtn = document.getElementById("menuBtn");
  function setDrawer(open) {
    if (!drawer) return;
    drawer.classList.toggle("open", open);
    if (scrim) scrim.hidden = !open;
    if (menuBtn) menuBtn.setAttribute("aria-expanded", open ? "true" : "false");
    document.body.style.overflow = open && window.innerWidth < 1240 ? "hidden" : "";
  }
  if (menuBtn) menuBtn.addEventListener("click", function () {
    setDrawer(!drawer.classList.contains("open"));
  });
  var closeBtn = document.getElementById("drawerClose");
  if (closeBtn) closeBtn.addEventListener("click", function () { setDrawer(false); });
  if (scrim) scrim.addEventListener("click", function () { setDrawer(false); });
  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape") { setDrawer(false); setSearch(false); }
  });

  /* ---------- search ---------- */
  var searchBtn = document.getElementById("searchBtn");
  var searchBar = document.getElementById("searchBar");
  var input = document.getElementById("searchInput");
  var results = document.getElementById("searchResults");
  /* PageSpeed iter6: the search index used to be inlined in every portal
     page (33-47KB of HTML, parsed on every load). It now lives in one
     shared JSON per language (assets/search-index-{lang}.json), fetched
     at low priority in idle time and cached across pages. Search opens
     it urgently if the user gets there first. Inline JSON (old cached
     pages) is still honoured as a fallback. */
  var index = [], indexReady = null;
  function indexHref(slug) {
    var lang = document.documentElement.lang || "en";
    return (lang === "en" ? "/" : "/" + lang + "/") +
           "games/" + slug + "/";
  }
  function loadIndex(urgent) {
    if (indexReady) return indexReady;
    var raw = document.getElementById("gpn-search-index");
    var inline = raw && raw.textContent.trim();
    if (inline) {
      try { index = JSON.parse(inline); } catch (e) { index = []; }
      indexReady = Promise.resolve(index);
      return indexReady;
    }
    var src = raw && raw.getAttribute("data-src");
    if (!src) { indexReady = Promise.resolve(index); return indexReady; }
    indexReady = fetch(src, { priority: urgent ? "high" : "low" })
      .then(function (r) { if (!r.ok) throw 0; return r.json(); })
      .then(function (data) {
        index = (data || []).map(function (g) {
          if (!g.h && g.s) g.h = indexHref(g.s);
          return g;
        });
        return index;
      })
      .catch(function () { index = []; return index; });
    return indexReady;
  }
  var activeIdx = -1, currentHits = [];

  function setSearch(open) {
    if (!searchBar) return;
    searchBar.hidden = !open;
    if (searchBtn) searchBtn.setAttribute("aria-expanded", open ? "true" : "false");
    if (open) {
      loadIndex(true).then(function () {
        if (input && input.value) renderHits(search(input.value));
      });
      if (input) input.focus();
    }
    if (!open && input) { input.value = ""; renderHits([]); }
  }
  function search(q) {
    q = q.trim().toLowerCase();
    if (!q) return [];
    return index.filter(function (g) { return g.k.indexOf(q) !== -1; }).slice(0, 8);
  }
  function renderHits(hits) {
    currentHits = hits; activeIdx = hits.length ? 0 : -1;
    if (!results) return;
    results.innerHTML = hits.map(function (g, i) {
      var gm2 = g.h.match(/games\/([a-z0-9-]+)\//);
      return '<a class="search-hit' + (i === activeIdx ? " active" : "") + '" role="option" href="' +
        g.h + '"><img src="' + g.i + '" alt="" width="96" height="54" loading="lazy" decoding="async"><b>' + g.t + "</b><span>" + g.c + "</span>" +
        (gm2 ? playsSpan(gm2[1]) : "") + "</a>";
    }).join("");
    if (hits.length && typeof fillPlays === "function") fillPlays(results, true);
  }
  if (searchBtn) searchBtn.addEventListener("click", function () {
    setSearch(searchBar.hidden);
  });
  if (input) {
    input.addEventListener("input", function () { renderHits(search(input.value)); });
    input.addEventListener("keydown", function (e) {
      if (e.key === "Enter") {
        e.preventDefault();
        var hit = currentHits[Math.max(0, activeIdx)] || search(input.value)[0];
        if (hit) window.location.href = hit.h;
      } else if (e.key === "ArrowDown" || e.key === "ArrowUp") {
        e.preventDefault();
        if (!currentHits.length) return;
        activeIdx = (activeIdx + (e.key === "ArrowDown" ? 1 : -1) + currentHits.length) % currentHits.length;
        Array.prototype.forEach.call(results.children, function (el, i) {
          el.classList.toggle("active", i === activeIdx);
        });
      }
    });
  }

  /* ---------- tabs (game pages) ---------- */
  var tabBtns = document.querySelectorAll(".tab-btn");
  Array.prototype.forEach.call(tabBtns, function (btn) {
    btn.addEventListener("click", function () {
      Array.prototype.forEach.call(tabBtns, function (b) {
        b.classList.toggle("active", b === btn);
        b.setAttribute("aria-selected", b === btn ? "true" : "false");
      });
      Array.prototype.forEach.call(document.querySelectorAll(".tab-panel"), function (p) {
        p.hidden = p.getAttribute("data-panel") !== btn.getAttribute("data-tab");
      });
    });
  });

  /* ---------- tag filter (category pages) ---------- */
  var chips = document.querySelectorAll("#tagChips .chip");
  Array.prototype.forEach.call(chips, function (chip) {
    chip.addEventListener("click", function () {
      var wasActive = chip.classList.contains("active");
      Array.prototype.forEach.call(chips, function (c) { c.classList.remove("active"); });
      var f = wasActive ? null : chip.getAttribute("data-filter");
      if (!wasActive) chip.classList.add("active");
      Array.prototype.forEach.call(document.querySelectorAll("#catGrid .card"), function (card) {
        card.style.display = !f || (card.getAttribute("data-tags") || "").indexOf(f) !== -1 ? "" : "none";
      });
    });
  });

  /* ---------- SEO expand (homepage) ---------- */
  var seoToggle = document.getElementById("seoToggle");
  var seoMore = document.getElementById("seoMore");
  if (seoToggle && seoMore) seoToggle.addEventListener("click", function () {
    var open = seoMore.hidden;
    seoMore.hidden = !open;
    seoToggle.setAttribute("aria-expanded", open ? "true" : "false");
    seoToggle.textContent = open ? seoToggle.getAttribute("data-less")
                                 : seoToggle.getAttribute("data-more");
  });

  /* ---------- row scroll chevrons (homepage) ----------
     PageSpeed iter4: the old per-row update() read scrollWidth/clientWidth
     right after the previous row's class writes, forcing a synchronous
     layout per row (~15 rows), and re-read layout on every scroll event.
     Now all rows share one registry: a single rAF measures every row
     first (reads), then writes every class (writes). Scroll/resize/load
     only schedule that rAF. Personal rows register here too. */
  var reducedMotion = window.matchMedia &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  /* PageSpeed iter6: forced reflow was still 67ms. Iter4 batched reads,
     but measuring every row (scrollWidth on a ~3.8k-element DOM) right
     after init writes still forced one big synchronous layout, and each
     scroll re-read layout. Now a row is measured only when it nears the
     viewport (IntersectionObserver, idle fallback), its max scroll is
     cached, and scroll handling reads scrollLeft only (no layout read)
     against the cache. Resize/load invalidate the cache. */
  var rowRegistry = [], rowRaf = 0, rowIO = null;
  function measureRow(r) {
    var max = r.scroller.scrollWidth - r.scroller.clientWidth; /* read */
    r.max = max;
    r.btn.classList.toggle("no-overflow", max <= 4);            /* writes */
    r.btn.classList.toggle("at-end",
      max > 4 && Math.abs(r.scroller.scrollLeft) >= max - 8);
  }
  function scheduleRowUpdate(r) {
    if (r.raf) return;
    r.raf = requestAnimationFrame(function () {
      r.raf = 0;
      if (r.max == null) { measureRow(r); return; }
      var left = Math.abs(r.scroller.scrollLeft);               /* read */
      r.btn.classList.toggle("at-end",
        r.max > 4 && left >= r.max - 8);                       /* write */
    });
  }
  function registerRow(scroller, btn) {
    if (!scroller || !btn) return;
    var r = { scroller: scroller, btn: btn, max: null, raf: 0 };
    rowRegistry.push(r);
    btn.addEventListener("click", function () {
      var dir = document.documentElement.getAttribute("dir") === "rtl" ? -1 : 1;
      scroller.scrollBy({ left: dir * scroller.clientWidth * 0.8,
                          behavior: reducedMotion ? "auto" : "smooth" });
    });
    scroller.addEventListener("scroll", function () {
      scheduleRowUpdate(r);
    }, { passive: true });
    if ("IntersectionObserver" in window) {
      if (!rowIO) {
        rowIO = new IntersectionObserver(function (entries) {
          entries.forEach(function (en) {
            if (!en.isIntersecting) return;
            rowIO.unobserve(en.target);
            var row = en.target.__gpnRow;
            if (row) onIdle(function () { measureRow(row); }, 1200);
          });
        }, { rootMargin: "480px 0px" });
      }
      scroller.__gpnRow = r;
      rowIO.observe(scroller);
    } else {
      onIdle(function () { measureRow(r); }, 1500);
    }
  }
  var rowResizeTimer = 0;
  window.addEventListener("resize", function () {
    clearTimeout(rowResizeTimer);
    rowResizeTimer = setTimeout(function () {
      rowRegistry.forEach(function (r) {
        if (r.max != null) { r.max = null; scheduleRowUpdate(r); }
      });
    }, 200);
  });
  window.addEventListener("load", function () {
    rowRegistry.forEach(function (r) {
      if (r.max != null) { r.max = null; scheduleRowUpdate(r); }
    });
  });
  Array.prototype.forEach.call(document.querySelectorAll(".row-wrap"), function (wrap) {
    registerRow(wrap.querySelector(".row-scroll"), wrap.querySelector(".row-arrow"));
  });

  /* ---------- real play counter + Most Played order (owner 2026-12-11) ----------
     Same Cloudflare Worker+KV as article views; keys game-<slug>, start at
     zero, never fake. Hidden gracefully if the counter is unreachable. */
  var VIEWS_API = "https://goplaynova-views.goplaynova.workers.dev";
  function fmtN(n) {
    try { return new Intl.NumberFormat(document.documentElement.lang).format(n); }
    catch (e) { return String(n); }
  }
  /* PageSpeed iter4: ONE shared counts pipeline for the whole page.
     Before, the homepage fired the same 109 game slugs twice (cards +
     stats = 6 chunked requests) plus a separate article-views request,
     all immediately at script parse, on the LCP critical path.
     Now every consumer (cards, stats, personal rows, search hits, and
     the generator's article-views script via window.__gpnCounts) joins
     one queue: slugs are deduped, fetched once in chunks (the Worker
     caps /counts at 50 slugs/request, owner bug 2026-12-13, so chunk
     at 40) at low priority from requestIdleCallback (2s timeout), and
     cached in sessionStorage for 5 minutes so later pages in the same
     session render counters with zero requests. Numbers stay real:
     a slug the Worker does not return is cached as null (hidden, never
     shown as 0), and a waiter whose slugs hit a failed chunk resolves
     {} so stats never present a partial total. Search is user-driven
     and passes urgent=true to flush immediately (usually cache-warm).
     If the Worker cap is ever raised to >=200, set COUNTS_CHUNK=200
     and the homepage becomes a single request; do not raise it before
     the Worker change ships or slugs past 50 silently lose counters. */
  var COUNTS_CHUNK = 40, COUNTS_TTL = 5 * 60 * 1000;
  var countsMem = {}, countsQueue = {}, countsWaiters = [], countsTimer = 0;
  try {
    var savedCounts = JSON.parse(sessionStorage.getItem("gpn-counts-v1") || "null");
    if (savedCounts && Date.now() - savedCounts.t < COUNTS_TTL) {
      countsMem = savedCounts.m || {};
    }
  } catch (e) { countsMem = {}; }
  function saveCounts() {
    try {
      sessionStorage.setItem("gpn-counts-v1",
        JSON.stringify({ t: Date.now(), m: countsMem }));
    } catch (e) {}
  }
  function pickCounts(slugs) {
    var out = {};
    slugs.forEach(function (k) {
      if (typeof countsMem[k] === "number") out[k] = countsMem[k];
    });
    return out;
  }
  function flushCounts() {
    countsTimer = 0;
    var slugs = Object.keys(countsQueue);
    var waiters = countsWaiters;
    countsQueue = {}; countsWaiters = [];
    if (!slugs.length) {
      waiters.forEach(function (w) { w.resolve(pickCounts(w.slugs)); });
      return;
    }
    var chunks = [], failed = {};
    for (var i = 0; i < slugs.length; i += COUNTS_CHUNK) {
      chunks.push(slugs.slice(i, i + COUNTS_CHUNK));
    }
    Promise.all(chunks.map(function (c) {
      return fetch(VIEWS_API + "/counts?slugs=" +
                   encodeURIComponent(c.join(",")),
                   { priority: "low" })
        .then(function (r) { if (!r.ok) throw 0; return r.json(); })
        .then(function (m) {
          c.forEach(function (k) {
            countsMem[k] = typeof m[k] === "number" ? m[k] : null;
          });
        })
        .catch(function () {
          c.forEach(function (k) { failed[k] = 1; });
        });
    })).then(function () {
      saveCounts();
      waiters.forEach(function (w) {
        var bad = w.slugs.some(function (k) {
          return failed[k] && typeof countsMem[k] !== "number";
        });
        w.resolve(bad ? {} : pickCounts(w.slugs));
      });
    });
  }
  function scheduleCounts(urgent) {
    if (urgent) { flushCounts(); return; }
    if (countsTimer) return;
    if ("requestIdleCallback" in window) {
      countsTimer = requestIdleCallback(flushCounts, { timeout: 2000 });
    } else {
      countsTimer = setTimeout(flushCounts, 900);
    }
  }
  function fetchCounts(slugs, urgent) {
    var missing = slugs.filter(function (k) { return !(k in countsMem); });
    if (!missing.length) return Promise.resolve(pickCounts(slugs));
    missing.forEach(function (k) { countsQueue[k] = 1; });
    return new Promise(function (resolve) {
      countsWaiters.push({ slugs: slugs, resolve: resolve });
      scheduleCounts(urgent);
    });
  }
  /* A /hit response carries the new real total ({slug, views}); fold it
     into the cache so the next page is not off by the play just made. */
  function noteHit(data) {
    if (data && data.slug && typeof data.views === "number") {
      countsMem[data.slug] = data.views;
      saveCounts();
    }
  }
  function postHit(slug) {
    fetch(VIEWS_API + "/hit", { method: "POST", keepalive: true,
      priority: "low",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ slug: slug }) })
      .then(function (r) { return r.json(); })
      .then(noteHit)
      .catch(function () {});
  }
  window.__gpnCounts = { fetch: fetchCounts };
  var playsLabels = { en: "plays", ar: "مرة لعب", fr: "parties",
                      es: "partidas", pt: "jogadas" };
  function playsSpan(slug) {
    return '<span class="plays" data-plays="game-' + slug + '" hidden>' +
      '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5v14l11-7z" fill="currentColor"/></svg>' +
      '<b class="plays-n"></b><span>' +
      (playsLabels[document.documentElement.lang] || playsLabels.en) + "</span></span>";
  }
  function fillPlays(scope, urgent) {
    var els = scope.querySelectorAll("[data-plays]");
    var slugs = [];
    Array.prototype.forEach.call(els, function (e) {
      if (slugs.indexOf(e.dataset.plays) < 0) slugs.push(e.dataset.plays);
    });
    if (!slugs.length) return Promise.resolve({});
    return fetchCounts(slugs, urgent).then(function (map) {
      /* One rAF write batch for every counter: no layout reads inside,
         so the browser lays out once instead of per card. */
      requestAnimationFrame(function () {
        Array.prototype.forEach.call(els, function (e) {
          var n = map[e.dataset.plays];
          if (typeof n === "number") {
            e.querySelector(".plays-n").textContent = fmtN(n);
            e.hidden = false;
          }
        });
      });
      return map;
    }).catch(function () { return {}; });
  }
  var playEls = document.querySelectorAll("[data-plays]");
  if (playEls.length) {
    var pslugs = [];
    Array.prototype.forEach.call(playEls, function (e) {
      if (pslugs.indexOf(e.dataset.plays) < 0) pslugs.push(e.dataset.plays);
    });
    fetchCounts(pslugs).then(function (map) {
        Array.prototype.forEach.call(playEls, function (e) {
          var n = map[e.dataset.plays];
          if (typeof n === "number") {
            e.querySelector(".plays-n").textContent = fmtN(n);
            e.hidden = false;
          }
        });
        /* Most Played row: order by real counts once any exist;
           stable fallback = current editorial order while all zero. */
        var track = document.querySelector("#most-played .row-track");
        if (track) {
          var cards = Array.prototype.slice.call(track.querySelectorAll(".card[data-game]"));
          var total = cards.reduce(function (a, c) {
            return a + (map["game-" + c.dataset.game] || 0);
          }, 0);
          if (total > 0) {
            cards.map(function (c, i) { return [c, i]; })
              .sort(function (a, b) {
                var d = (map["game-" + b[0].dataset.game] || 0) -
                        (map["game-" + a[0].dataset.game] || 0);
                return d !== 0 ? d : a[1] - b[1];
              })
              .forEach(function (pair) { track.appendChild(pair[0]); });
          }
        }
    }).catch(function () {});
  }
  /* ---------- small live play stats (owner 2026-12-13) ----------
     Total plays (sum of every game) + most-played game, real counter
     numbers only. Small pills: drawer bottom above the drawer footer,
     and under the homepage Most Played heading. Hidden if API fails. */
  var statsLabels = {
    en: { total: "Total plays", top: "Most played", visitors: "Site visitors" },
    ar: { total: "\u0625\u062c\u0645\u0627\u0644\u064a \u0645\u0631\u0627\u062a \u0627\u0644\u0644\u0639\u0628", top: "\u0627\u0644\u0623\u0643\u062b\u0631 \u0644\u0639\u0628\u064b\u0627", visitors: "\u0632\u0648\u0627\u0631 \u0627\u0644\u0645\u0648\u0642\u0639" },
    fr: { total: "Parties au total", top: "Le plus joué", visitors: "Visiteurs du site" },
    es: { total: "Partidas totales", top: "El más jugado", visitors: "Visitantes del sitio" },
    pt: { total: "Jogadas no total", top: "O mais jogado", visitors: "Visitantes do site" }
  };
  (function playStats() {
    if (!document.getElementById("gpn-search-index")) return;
    onIdle(function () { loadIndex(false).then(playStatsReady); }, 2500);
  })();
  function playStatsReady(data) {
    var games = [];
    (data || []).forEach(function (g) {
      var slug = g.s || ((/games\/([a-z0-9-]+)\//.exec(g.h || "") || [])[1]);
      if (slug) games.push({ slug: slug, title: g.t || slug,
                             href: g.h || indexHref(slug) });
    });
    if (!games.length) return;
    var spots = [];
    var d = document.querySelector(".play-stats-drawer");
    if (!d) {
      var drawerFoot = document.querySelector(".drawer-foot");
      if (drawerFoot) {
        d = document.createElement("div");
        d.className = "play-stats play-stats-drawer"; d.hidden = true;
        drawerFoot.parentNode.insertBefore(d, drawerFoot);
      }
    }
    if (d) spots.push(d);
    var h = document.querySelector("#most-played .play-stats");
    if (!h) {
      var mpHead = document.querySelector("#most-played .section-head");
      if (mpHead) {
        h = document.createElement("div");
        h.className = "play-stats"; h.hidden = true;
        mpHead.appendChild(h);
      }
    }
    if (h) spots.push(h);
    if (!spots.length) return;
    /* Site visitors: anonymous, counted ONCE per browser via a
       localStorage flag (no personal data). Starts at deployment —
       no backfilled/invented past visitors. */
    try {
      if (!localStorage.getItem("gpn-visitor-counted")) {
        localStorage.setItem("gpn-visitor-counted", "1");
        postHit("site-visitor");
      }
    } catch (e) {}
    fetchCounts(games.map(function (g) { return "game-" + g.slug; })
      .concat(["site-visitor"]))
      .then(function (map) {
        var total = 0, top = null;
        games.forEach(function (g) {
          var n = map["game-" + g.slug];
          if (typeof n !== "number") return;
          total += n;
          if (!top || n > top.n) top = { g: g, n: n };
        });
        if (!top) return;
        var L = statsLabels[document.documentElement.lang] || statsLabels.en;
        spots.forEach(function (el) {
          el.innerHTML =
            '<span class="stat-pill">\u25b6 ' + L.total +
            ' <b>' + fmtN(total) + "</b></span>" +
            '<a class="stat-pill stat-top" href="' + top.g.href + '">\u2605 ' +
            L.top + ": " + top.g.title + " <b>" + fmtN(top.n) + "</b></a>" +
            (typeof map["site-visitor"] === "number"
              ? '<span class="stat-pill">\u25cf ' + L.visitors +
                ' <b>' + fmtN(map["site-visitor"]) + "</b></span>"
              : "");
          el.hidden = false;
        });
      }).catch(function () { /* stay hidden, never fake */ });
  }

  /* Count one play per session when a game page opens. */
  var gm = location.pathname.match(/\/games\/([a-z0-9-]+)\//);
  if (gm) {
    try {
      var gkey = "game-" + gm[1];
      if (!sessionStorage.getItem("gpn-play-" + gkey)) {
        sessionStorage.setItem("gpn-play-" + gkey, "1");
        postHit(gkey);
      }
    } catch (e) {}
  }

  /* ---------- Continue Playing + Favorites (owner 2026-12-13) ----------
     No login: recent games + favorites live in localStorage only.
     Hearts decorate every game card; homepage rows appear only when
     the player actually has history/favorites (hidden when empty). */
  var persLabels = {
    en: { cont: "Continue Playing", favs: "My Favorites",
          add: "Add to favorites", remove: "Remove from favorites",
          ribbon: "NEW", scroll: "Scroll" },
    ar: { cont: "أكمل اللعب", favs: "ألعابي المفضلة",
          add: "أضف إلى المفضلة", remove: "أزل من المفضلة",
          ribbon: "جديد", scroll: "التمرير" },
    fr: { cont: "Continuez à jouer", favs: "Mes favoris",
          add: "Ajouter aux favoris", remove: "Retirer des favoris",
          ribbon: "NOUVEAU", scroll: "Défiler" },
    es: { cont: "Sigue jugando", favs: "Mis favoritos",
          add: "Añadir a favoritos", remove: "Quitar de favoritos",
          ribbon: "NUEVO", scroll: "Desplazar" },
    pt: { cont: "Continue jogando", favs: "Meus favoritos",
          add: "Adicionar aos favoritos", remove: "Remover dos favoritos",
          ribbon: "NOVO", scroll: "Rolar" }
  };
  var PL = persLabels[document.documentElement.lang] || persLabels.en;
  function lsGet(key) {
    try {
      var v = JSON.parse(localStorage.getItem(key) || "[]");
      return Array.isArray(v) ? v.filter(function (s) {
        return typeof s === "string" && /^[a-z0-9-]+$/.test(s);
      }) : [];
    } catch (e) { return []; }
  }
  function lsSet(key, arr) {
    try { localStorage.setItem(key, JSON.stringify(arr)); } catch (e) {}
  }
  var recent = lsGet("gpn-recent");
  var favorites = lsGet("gpn-favorites");
  if (gm) {
    recent = [gm[1]].concat(recent.filter(function (s) { return s !== gm[1]; }))
      .slice(0, 12);
    lsSet("gpn-recent", recent);
  }
  var HEART = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="' +
    'M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3' +
    'c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 ' +
    '5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z" ' +
    'fill="currentColor"/></svg>';
  function paintHearts() {
    Array.prototype.forEach.call(
      document.querySelectorAll(".fav-btn[data-fav]"), function (b) {
        var on = favorites.indexOf(b.getAttribute("data-fav")) !== -1;
        b.classList.toggle("on", on);
        b.setAttribute("aria-pressed", on ? "true" : "false");
        b.setAttribute("aria-label", on ? PL.remove : PL.add);
        b.title = on ? PL.remove : PL.add;
      });
  }
  function decorateHearts(scope) {
    Array.prototype.forEach.call(
      scope.querySelectorAll(".card[data-game]"), function (card) {
        if (card.querySelector(".fav-btn")) return;
        var b = document.createElement("button");
        b.type = "button";
        b.className = "fav-btn";
        b.setAttribute("data-fav", card.getAttribute("data-game"));
        b.innerHTML = HEART;
        b.addEventListener("click", function (e) {
          e.preventDefault();
          e.stopPropagation();
          var slug = b.getAttribute("data-fav");
          if (favorites.indexOf(slug) !== -1) {
            favorites = favorites.filter(function (s) { return s !== slug; });
          } else {
            favorites = [slug].concat(favorites).slice(0, 60);
          }
          lsSet("gpn-favorites", favorites);
          paintHearts();
          buildPersonalSections();
        });
        card.appendChild(b);
      });
    paintHearts();
  }
  function slugOfHref(h) {
    var m = (h || "").match(/games\/([a-z0-9-]+)\//);
    return m ? m[1] : null;
  }
  function cardFor(slug) {
    var existing = document.querySelector(
      '.card[data-game="' + slug + '"]:not(.gpn-clone)');
    if (existing) {
      var clone = existing.cloneNode(true);
      clone.classList.add("gpn-clone");
      var old = clone.querySelector(".fav-btn");
      if (old) old.parentNode.removeChild(old);
      return clone;
    }
    var entry = null;
    for (var i = 0; i < index.length; i++) {
      if ((index[i].s || slugOfHref(index[i].h)) === slug) {
        entry = index[i]; break;
      }
    }
    if (!entry) return null;
    var art = document.createElement("article");
    art.className = "card gpn-clone";
    art.setAttribute("data-game", slug);
    art.innerHTML =
      '<a class="thumb" href="' + entry.h + '"><img src="' + entry.i +
      '" alt="" width="480" height="270" loading="lazy" decoding="async">' +
      (entry.n ? '<span class="ribbon">' + PL.ribbon + "</span>" : "") +
      '</a><div class="card-body"><h3><a href="' + entry.h + '">' +
      entry.t + "</a></h3>" +
      (entry.d ? "<p>" + entry.d + "</p>" : "<p></p>") +
      '<span class="card-meta"><span class="cat-tag">' + entry.c +
      "</span>" + playsSpan(slug) + "</span></div>";
    return art;
  }
  function personalSection(id, title, slugs) {
    var cards = [];
    slugs.forEach(function (s) {
      var c = cardFor(s);
      if (c) cards.push(c);
    });
    if (!cards.length) return null;
    var sec = document.createElement("section");
    sec.className = "section gpn-personal";
    sec.id = id;
    sec.innerHTML =
      '<div class="section-head"><div class="title-row">' +
      '<span class="orn" aria-hidden="true"></span><h2>' + title +
      '</h2><span class="orn" aria-hidden="true"></span></div></div>' +
      '<div class="row-wrap"><div class="row-scroll"><div class="row-track">' +
      '</div></div><button class="row-arrow" type="button" aria-label="' +
      PL.scroll + '"><svg viewBox="0 0 24 24" aria-hidden="true">' +
      '<path d="M9 5l7 7-7 7" fill="none" stroke="currentColor" ' +
      'stroke-width="2.6" stroke-linecap="round" ' +
      'stroke-linejoin="round"/></svg></button></div>';
    var track = sec.querySelector(".row-track");
    cards.forEach(function (c) { track.appendChild(c); });
    registerRow(sec.querySelector(".row-scroll"),
                sec.querySelector(".row-arrow"));
    decorateHearts(sec);
    fillPlays(sec);
    return sec;
  }
  function buildPersonalSections() {
    var anchor = document.querySelector("main .all-games-cta");
    var hero = document.querySelector("main .hero");
    if (!anchor && !hero) return;
    ["continue-playing", "favorites"].forEach(function (id) {
      var old = document.getElementById(id);
      if (old) old.parentNode.removeChild(old);
    });
    var favSec = personalSection("favorites", PL.favs, favorites);
    var contSec = personalSection("continue-playing", PL.cont, recent);
    var ref = anchor || hero;
    if (favSec) ref.parentNode.insertBefore(favSec, ref.nextSibling);
    if (contSec) ref.parentNode.insertBefore(contSec, ref.nextSibling);
  }
  /* Hearts are absolutely positioned (no CLS), so decorate in idle
     slices instead of one long task over every card. Personal rows
     insert near the top: build immediately when the player actually
     has history/favorites (returning user, avoids late shift), using
     on-page cards; clone-from-index needs the index, so if any slug
     is not on this page, wait for the idle index load first. */
  (function decorateHeartsChunked() {
    var cards = Array.prototype.slice.call(
      document.querySelectorAll(".card[data-game]"));
    var i = 0;
    function slice() {
      var end = Math.min(cards.length, i + 40);
      for (; i < end; i++) {
        var card = cards[i];
        if (card.querySelector(".fav-btn")) continue;
        var b = document.createElement("button");
        b.type = "button";
        b.className = "fav-btn";
        b.setAttribute("data-fav", card.getAttribute("data-game"));
        b.innerHTML = HEART;
        b.addEventListener("click", function (e) {
          e.preventDefault();
          e.stopPropagation();
          var slug = this.getAttribute("data-fav");
          if (favorites.indexOf(slug) !== -1) {
            favorites = favorites.filter(function (x) { return x !== slug; });
          } else {
            favorites = [slug].concat(favorites).slice(0, 60);
          }
          lsSet("gpn-favorites", favorites);
          paintHearts();
          buildPersonalSections();
        });
        card.appendChild(b);
      }
      paintHearts();
      if (i < cards.length) onIdle(slice, 1500);
    }
    if (cards.length) onIdle(slice, 1200);
  })();
  if (recent.length || favorites.length) {
    var needIndex = recent.concat(favorites).some(function (slug) {
      return !document.querySelector(
        '.card[data-game="' + slug + '"]:not(.gpn-clone)');
    });
    if (needIndex) {
      loadIndex(false).then(buildPersonalSections);
    } else {
      buildPersonalSections();
    }
  }

  /* ---------- floating scroll button (portal pages only) ---------- */
  if (!gm) {
    var fabLabels = { en: "Scroll", ar: "التمرير", fr: "Défiler",
                      es: "Desplazar", pt: "Rolar" };
    var fab = document.createElement("button");
    fab.type = "button";
    fab.className = "scroll-fab";
    fab.setAttribute("aria-label",
      fabLabels[document.documentElement.lang] || fabLabels.en);
    fab.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true">' +
      '<path d="M5 9l7 7 7-7" fill="none" stroke="currentColor" ' +
      'stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"/></svg>';
    document.body.appendChild(fab);
    var fabRaf = 0;
    function fabUpdate() {
      if (fabRaf) return;
      fabRaf = requestAnimationFrame(function () {
        fabRaf = 0;
        fab.classList.toggle("up", window.scrollY > 400);
      });
    }
    fab.addEventListener("click", function () {
      var up = fab.classList.contains("up");
      window.scrollTo({ top: up ? 0 : document.documentElement.scrollHeight,
                        behavior: reducedMotion ? "auto" : "smooth" });
    });
    window.addEventListener("scroll", fabUpdate, { passive: true });
    fabUpdate();
  }
})();

/* Real player star ratings (owner 2026-12-13): stored in the same
   Cloudflare counters worker (/ratings + /rate). One rating per browser
   per game (localStorage), changeable; no account, no fake stars. */
(function(){
/* gpn-rate-scope-fix: own API base + idle helper (portal IIFE scope is separate) */
var VIEWS_API="https://goplaynova-views.goplaynova.workers.dev";
function onIdle(fn,timeout){if("requestIdleCallback" in window){requestIdleCallback(fn,{timeout:timeout||2000});}else{setTimeout(fn,350);}}
var RL={en:{none:"No ratings yet — be the first to rate it",yours:"Your rating",one:"rating",many:"ratings",thanks:"Thanks for rating!"},
ar:{none:"لا توجد تقييمات بعد — كن أول من يقيّم هذه اللعبة",yours:"تقييمك",one:"تقييم",many:"تقييمات",thanks:"شكرًا على تقييمك!"},
fr:{none:"Aucune note pour le moment — soyez le premier à noter ce jeu",yours:"Votre note",one:"note",many:"notes",thanks:"Merci pour votre note !"},
es:{none:"Aún no hay valoraciones — sé el primero en valorar este juego",yours:"Tu valoración",one:"valoración",many:"valoraciones",thanks:"¡Gracias por tu valoración!"},
pt:{none:"Ainda sem avaliações — seja o primeiro a avaliar este jogo",yours:"A sua avaliação",one:"avaliação",many:"avaliações",thanks:"Obrigado pela sua avaliação!"}};
var L=RL[document.documentElement.lang]||RL.en;
function starsText(avg){var f=Math.round(avg);return "★".repeat(f)+"☆".repeat(5-f);}
function myRating(slug){try{return parseInt(localStorage.getItem("gpn-rate-"+slug)||"0",10)||0;}catch(e){return 0;}}
function paintBox(box,r,justRated,preview){
  var slug=box.getAttribute("data-rate-box"),mine=preview||myRating(slug);
  if(r)box._gpnR=r;
  var rr=r||box._gpnR;
  Array.prototype.forEach.call(box.querySelectorAll(".rate-star"),function(b){
    var n=parseInt(b.getAttribute("data-stars"),10);
    b.classList.toggle("on",n<=mine);b.setAttribute("aria-checked",n===mine?"true":"false");});
  var txt;
  if(rr&&rr.count>0){txt=starsText(rr.avg)+" "+rr.avg.toFixed(1)+" · "+rr.count+" "+(rr.count===1?L.one:L.many)+(mine?" · "+L.yours+": "+mine+"★":"")+(justRated?" · "+L.thanks:"");}
  else if(mine&&!preview){txt=L.yours+": "+mine+"★"+(justRated?" · "+L.thanks:"");}
  else{txt=L.none;}
  /* Remove any stray duplicate status line outside the widget (99 pages
     carried one above it, white-on-light in light mode), then sync the
     widget's own status line. */
  Array.prototype.forEach.call(document.querySelectorAll("[data-rate-status]"),function(st){
    if(st.closest&&st.closest("[data-rate-box]"))st.textContent=txt;
    else if(st.parentNode)st.parentNode.removeChild(st);});
}
var cardEls=document.querySelectorAll("[data-rating]");
var boxes=document.querySelectorAll("[data-rate-box]");
if(!cardEls.length&&!boxes.length)return;
var slugs=[];
Array.prototype.forEach.call(cardEls,function(e){var s=e.getAttribute("data-rating");if(slugs.indexOf(s)<0)slugs.push(s);});
Array.prototype.forEach.call(boxes,function(e){var s=e.getAttribute("data-rate-box");if(slugs.indexOf(s)<0)slugs.push(s);});
function loadRatings(){
  var chunks=[];for(var i=0;i<slugs.length;i+=40)chunks.push(slugs.slice(i,i+40));
  return Promise.all(chunks.map(function(c){
    return fetch(VIEWS_API+"/ratings?slugs="+encodeURIComponent(c.join(",")),{priority:"low"})
      .then(function(r){return r.ok?r.json():{};}).catch(function(){return{};});
  })).then(function(parts){
    var map={};parts.forEach(function(p){for(var k in p)map[k]=p[k];});
    requestAnimationFrame(function(){
      Array.prototype.forEach.call(cardEls,function(e){
        var r=map[e.getAttribute("data-rating")];
        if(r&&r.count>0){e.textContent=starsText(r.avg)+" "+r.avg.toFixed(1)+" ("+r.count+")";e.hidden=false;}
      });
      Array.prototype.forEach.call(boxes,function(box){paintBox(box,map[box.getAttribute("data-rate-box")],false);});
    });
    return map;
  });
}
if(boxes.length){loadRatings();}else{onIdle(loadRatings,2500);}
Array.prototype.forEach.call(boxes,function(box){
  var slug=box.getAttribute("data-rate-box");
  paintBox(box,null,false);
  function paintPreview(n){paintBox(box,null,false,n);}
  box.addEventListener("pointerleave",function(){paintBox(box,null,false);});
  Array.prototype.forEach.call(box.querySelectorAll(".rate-star"),function(b){
    var n=parseInt(b.getAttribute("data-stars"),10);
    b.addEventListener("pointerenter",function(){paintPreview(n);});
    b.addEventListener("focus",function(){paintPreview(n);});
    b.addEventListener("blur",function(){paintBox(box,null,false);});
    b.addEventListener("click",function(){
      var stars=parseInt(b.getAttribute("data-stars"),10),prev=myRating(slug);
      try{localStorage.setItem("gpn-rate-"+slug,String(stars));}catch(e){}
      paintBox(box,null,true);
      if(stars===prev)return;
      fetch(VIEWS_API+"/rate",{method:"POST",headers:{"Content-Type":"application/json"},
        body:JSON.stringify({slug:slug,stars:stars,prev:prev})})
      .then(function(r){if(!r.ok)throw 0;return r.json();})
      .then(function(r){try{localStorage.setItem("gpn-rate-"+slug,String(stars));}catch(e){}
        paintBox(box,r,true);})
      .catch(function(){paintBox(box,null,true);});
    });
  });
});
/* Gentle rating prompt (owner 2026-12-13): on exit from fullscreen
   (finish/exit/back to page), once per game per browser until rated;
   if already rated, thanks/change at most once per 7 days. Dismissible,
   non-blocking, never during gameplay. */
if(boxes.length){
  var box0=boxes[0],slug0=box0.getAttribute("data-rate-box");
  var PL={en:{please:"Enjoyed the game? Please rate it",thanks:"Thank you for rating!",change:"Thanks for your rating — tap to change it",close:"Dismiss"},
  ar:{please:"هل أعجبتك اللعبة؟ قيّمها من فضلك",thanks:"شكرًا على تقييمك!",change:"شكرًا على تقييمك — انقر لتغييره",close:"إغلاق"},
  fr:{please:"Le jeu vous a plu ? Notez-le, s'il vous plaît",thanks:"Merci pour votre note !",change:"Merci pour votre note — touchez pour la changer",close:"Fermer"},
  es:{please:"¿Te gustó el juego? Valóralo, por favor",thanks:"¡Gracias por tu valoración!",change:"Gracias por tu valoración — toca para cambiarla",close:"Cerrar"},
  pt:{please:"Gostou do jogo? Avalie, por favor",thanks:"Obrigado pela sua avaliação!",change:"Obrigado pela sua avaliação — toque para alterá-la",close:"Fechar"}};
  var P=PL[document.documentElement.lang]||PL.en;
  function promptSeen(){try{return parseInt(localStorage.getItem("gpn-rate-prompt-"+slug0)||"0",10)||0;}catch(e){return 0;}}
  function globalSeen(){try{return parseInt(localStorage.getItem("gpn-rate-prompt-global")||"0",10)||0;}catch(e){return 0;}}
  function markPrompt(){try{var now=String(Date.now());
    localStorage.setItem("gpn-rate-prompt-"+slug0,now);
    localStorage.setItem("gpn-rate-prompt-global",now);}catch(e){}}
  function shouldShowPrompt(){
    /* Owner spec: at most once every 2.5 hours per browser. The old
       per-game once-ever (unrated) and 7-day (rated) gates permanently
       suppressed the prompt after one unseen trigger, so they are gone. */
    return Date.now()-globalSeen()>=2.5*36e5;}
  function showPrompt(){
    if(document.querySelector(".rate-prompt")||!shouldShowPrompt())return false;
    var mine=myRating(slug0);
    var el=document.createElement("div");el.className="rate-prompt";el.setAttribute("role","dialog");
    var txt=document.createElement("p");txt.textContent=mine?P.change:P.please;el.appendChild(txt);
    var row=document.createElement("div");row.className="rate-stars";el.appendChild(row);
    function fill(n){Array.prototype.forEach.call(row.children,function(b,i){
      b.classList.toggle("on",i<n);});}
    for(var i=1;i<=5;i++){(function(n){
      var b=document.createElement("button");b.type="button";b.className="rate-star";
      b.textContent="★";b.setAttribute("aria-label",String(n));
      b.addEventListener("pointerenter",function(){fill(n);});
      b.addEventListener("click",function(){fill(n);
        var target=box0.querySelector('[data-stars="'+n+'"]');
        if(target)target.click();
        txt.textContent=P.thanks;
        /* gpn-pause freezes page timers while auto-paused on scroll, so
           dismiss via Web Animations (not frozen) with timer fallback. */
        try{var anim=el.animate([{opacity:1},{opacity:1,offset:.85},{opacity:0}],{duration:2500,easing:"ease"});
          anim.onfinish=function(){if(el.parentNode)el.parentNode.removeChild(el);};}
        catch(e){setTimeout(function(){if(el.parentNode)el.parentNode.removeChild(el);},2500);}});
      row.appendChild(b);})(i);}
    fill(mine);
    var x=document.createElement("button");x.type="button";x.className="rate-prompt-x";
    x.textContent="×";x.setAttribute("aria-label",P.close);
    x.addEventListener("click",function(){markPrompt();
      if(el.parentNode)el.parentNode.removeChild(el);});
    el.appendChild(x);document.body.appendChild(el);
    /* Consume the 2.5h slot only if the rectangle is really on screen
       (not covered by the pause overlay / off-viewport); otherwise remove
       it and let a later trigger retry instead of silently eating it. */
    var r=el.getBoundingClientRect();
    var cx=r.left+r.width/2,cy=r.top+r.height/2;
    var hit=(cx>=0&&cy>=0&&cx<window.innerWidth&&cy<window.innerHeight)
      ?document.elementFromPoint(cx,cy):null;
    if(!hit||!(hit===el||el.contains(hit))){
      if(el.parentNode)el.parentNode.removeChild(el);
      return false;}
    markPrompt();
    return true;
  }
  var wasFs=false;
  document.addEventListener("fullscreenchange",function(){
    if(document.fullscreenElement){wasFs=true;}
    else if(wasFs){wasFs=false;showPrompt();}});
  /* Owner 2026-12-13: prompt must also appear after finishing/leaving the
     game in normal mode, not only on fullscreen exit. Triggers (all still
     capped once per 2.5h globally): scrolling down past the stage to the
     text after having touched the game, or tapping the game back button
     (first tap shows the in-place prompt, second tap leaves). */
  var played=false,promptDone=false;
  var stageEls=document.querySelectorAll("#stage,#frame,#wrap,.stage,.game-wrap,.rally-wrap");
  Array.prototype.forEach.call(stageEls,function(el){
    el.addEventListener("pointerdown",function(){played=true;},{passive:true,capture:true});});
  function maybePrompt(){
    if(promptDone||!played||document.fullscreenElement)return;
    var r=box0.getBoundingClientRect();
    if(r.top<window.innerHeight*0.95&&window.scrollY>120){
      if(showPrompt())promptDone=true;}}
  window.addEventListener("scroll",maybePrompt,{passive:true});
  if("IntersectionObserver" in window){
    new IntersectionObserver(function(es){
      if(es[0]&&es[0].isIntersecting)maybePrompt();
    },{threshold:0.2}).observe(box0);}
  var backEls=document.querySelectorAll(".hud-back,#backBtn,.back-btn");
  Array.prototype.forEach.call(backEls,function(backEl){
    backEl.addEventListener("click",function(ev){
      if(played&&!promptDone&&!document.fullscreenElement&&showPrompt()){
        promptDone=true;ev.preventDefault();ev.stopPropagation();}},true);});
}
})();

/* Featured carousel (owner 2026-12-13): featured games auto-rotating
   continuously with a SEAMLESS infinite loop: clones of the last/first
   slides sit at both ends, motion always continues in the same direction
   and the wrap jump happens invisibly on an identical clone (no rewind),
   in RTL and LTR. Swipe/drag, arrows, dots; pauses on touch/hover/focus,
   hidden tab, and prefers-reduced-motion. Transform-only motion. */
(function(){
var root=document.querySelector("[data-hero-carousel]");
if(!root)return;
var track=root.querySelector(".hero-track");
if(!track)return;
var rtl=document.documentElement.dir==="rtl"||getComputedStyle(root).direction==="rtl";
var slides=[],dots=[],n=0,idx=0,pos=1,timer=0,holdUntil=0,jumpTimer=0;
var reduced=window.matchMedia&&window.matchMedia("(prefers-reduced-motion: reduce)").matches;
function setPos(p,animate){
  pos=p;
  track.style.transition=animate?"":"none";
  track.style.transform="translateX("+((rtl?1:-1)*pos*100)+"%)";
  if(!animate){
    /* force reflow so the next animated move transitions again */
    void track.offsetWidth;
    track.style.transition="";
  }
}
function paint(){
  Array.prototype.forEach.call(slides,function(s,j){
    s.classList.toggle("is-active",j===idx);
    s.setAttribute("aria-hidden",j===idx?"false":"true");
    var a=s.querySelector(".hero-play");
    if(a)a.tabIndex=j===idx?0:-1;
  });
  Array.prototype.forEach.call(dots,function(d,j){
    d.classList.toggle("is-active",j===idx);
  });
  var next=slides[(idx+1)%n]&&slides[(idx+1)%n].querySelector("img.hero-art");
  if(next&&next.loading==="lazy")next.loading="eager";
}
function settle(){
  if(pos===n+1)setPos(1,false);
  else if(pos===0)setPos(n,false);
}
track.addEventListener("transitionend",function(e){
  if(e.propertyName==="transform")settle();
});
function go(i){
  if(n<2)return;
  var target=((i%n)+n)%n;
  if(i===idx+1){idx=target;setPos(pos+1,true);}
  else if(i===idx-1){idx=target;setPos(pos-1,true);}
  else{idx=target;setPos(idx+1,true);}
  paint();
  if(jumpTimer)clearTimeout(jumpTimer);
  jumpTimer=setTimeout(settle,700);
}
function rebuild(){
  Array.prototype.forEach.call(
    track.querySelectorAll("[data-hero-clone]"),
    function(c){c.parentNode.removeChild(c);});
  slides=Array.prototype.slice.call(track.querySelectorAll("[data-hero-slide]"));
  dots=Array.prototype.filter.call(
    root.querySelectorAll("[data-hero-dot]"),
    function(d){return d.style.display!=="none";});
  n=Math.min(slides.length,dots.length||slides.length);
  slides=slides.slice(0,n);
  if(n<2)return;
  var firstClone=slides[0].cloneNode(true);
  var lastClone=slides[n-1].cloneNode(true);
  [firstClone,lastClone].forEach(function(c){
    c.setAttribute("data-hero-clone","1");
    c.removeAttribute("data-hero-slide");
    c.setAttribute("aria-hidden","true");
    var a=c.querySelector(".hero-play");if(a)a.tabIndex=-1;
    var img=c.querySelector("img.hero-art");
    if(img){img.loading="lazy";img.removeAttribute("fetchpriority");}
  });
  track.insertBefore(lastClone,track.firstChild);
  track.appendChild(firstClone);
  idx=0;setPos(1,false);paint();
}
function stop(){if(timer){clearInterval(timer);timer=0;}}
function start(){
  stop();
  if(reduced)return;
  timer=setInterval(function(){
    if(document.hidden||Date.now()<holdUntil)return;
    go(idx+1);
  },4500);
}
function hold(ms){holdUntil=Date.now()+(ms||8000);}
var prev=root.querySelector("[data-hero-prev]");
var next=root.querySelector("[data-hero-next]");
if(prev)prev.addEventListener("click",function(){hold();go(idx-1);});
if(next)next.addEventListener("click",function(){hold();go(idx+1);});
Array.prototype.forEach.call(root.querySelectorAll("[data-hero-dot]"),function(d){
  d.addEventListener("click",function(){
    hold();go(parseInt(d.getAttribute("data-hero-dot"),10)||0);
  });
});
root.addEventListener("pointerenter",function(){hold(60000);});
root.addEventListener("pointerleave",function(){hold(1200);});
root.addEventListener("focusin",function(){hold(60000);});
root.addEventListener("focusout",function(){hold(1200);});
var startX=null,startY=null;
root.addEventListener("pointerdown",function(e){
  startX=e.clientX;startY=e.clientY;hold();
});
root.addEventListener("pointerup",function(e){
  if(startX===null)return;
  var dx=e.clientX-startX,dy=e.clientY-startY;
  startX=startY=null;
  if(Math.abs(dx)<40||Math.abs(dx)<Math.abs(dy))return;
  var forward=rtl?dx>0:dx<0;
  go(idx+(forward?1:-1));
});
root.addEventListener("pointercancel",function(){startX=startY=null;});
document.addEventListener("visibilitychange",function(){
  if(document.hidden)stop();else start();
});
window.__gpnHeroGo=go;
window.__gpnHeroRebuild=rebuild;
rebuild();start();
})();

/* Owner featured picks (2026-12-13): saved privately via the hidden owner
   picker (worker /featured). Picks come first in saved order, auto slides
   fill the rest; empty list = pure hybrid auto selection baked at build. */
(function(){
var root=document.querySelector("[data-hero-carousel]");
if(!root||!window.fetch)return;
var API="https://goplaynova-views.goplaynova.workers.dev";
function apply(picks,cap){
  cap=Math.min(10,Math.max(3,cap||10));
  if((!picks||!picks.length)&&cap>=10)return;
  picks=picks||[];
  var track=root.querySelector(".hero-track");
  var slides=Array.prototype.slice.call(track.querySelectorAll("[data-hero-slide]"));
  var bySlug={};
  slides.forEach(function(s){bySlug[s.getAttribute("data-slug")]=s;});
  var missing=picks.filter(function(s){return !bySlug[s];});
  function finish(){
    var ordered=[];
    picks.forEach(function(s){if(bySlug[s]&&ordered.indexOf(bySlug[s])<0)ordered.push(bySlug[s]);});
    slides.forEach(function(s){if(ordered.indexOf(s)<0)ordered.push(s);});
    ordered=ordered.slice(0,cap);
    slides.forEach(function(s){if(ordered.indexOf(s)<0&&s.parentNode)s.parentNode.removeChild(s);});
    ordered.forEach(function(s,i){
      track.appendChild(s);
      s.setAttribute("aria-label",(i+1)+" / "+ordered.length);
    });
    var dots=root.querySelectorAll("[data-hero-dot]");
    Array.prototype.forEach.call(dots,function(d,i){d.style.display=i<ordered.length?"":"none";});
    var first=ordered[0].querySelector("img.hero-art");
    if(first&&first.loading==="lazy")first.loading="eager";
    if(window.__gpnHeroRebuild)window.__gpnHeroRebuild();
  }
  if(!missing.length){finish();return;}
  var raw=document.getElementById("gpn-search-index");
  var src=raw&&raw.getAttribute("data-src");
  if(!src){finish();return;}
  fetch(src,{priority:"low"}).then(function(r){return r.json();}).then(function(index){
    var lang=document.documentElement.lang||"en";
    missing.forEach(function(slug){
      var e=null;
      for(var i=0;i<index.length;i++){if(index[i].s===slug){e=index[i];break;}}
      if(!e)return;
      var slide=slides[0].cloneNode(true);
      slide.setAttribute("data-slug",slug);
      slide.classList.remove("is-active");
      var img=slide.querySelector("img.hero-art");
      var hero=e.i.replace("thumbnail-card-160.webp","thumbnail-hero-672.webp");
      var pic=slide.querySelector("picture");
      if(pic){var im=pic.querySelector("img");pic.parentNode.replaceChild(im,pic);img=im;}
      img.src=hero;
      img.srcset=hero+" 672w, "+hero.replace("hero-672","hero-768")+" 768w, "+
        hero.replace("hero-672","hero")+" 960w";
      img.alt=e.t;img.loading="lazy";img.removeAttribute("fetchpriority");
      slide.querySelector("h2").textContent=e.t;
      slide.querySelector(".hero-body p").textContent=e.d||"";
      var play=slide.querySelector(".hero-play");
      play.href=(lang==="en"?"/":"/"+lang+"/")+"games/"+slug+"/";
      var st=slide.querySelector("[data-rating]");
      if(st){st.setAttribute("data-rating",slug);st.hidden=true;st.textContent="";}
      var pl=slide.querySelector("[data-plays]");
      if(pl){pl.setAttribute("data-plays","game-"+slug);pl.hidden=true;}
      track.appendChild(slide);
      bySlug[slug]=slide;slides.push(slide);
    });
    finish();
  }).catch(finish);
}
fetch(API+"/config",{priority:"low"}).then(function(r){return r.ok?r.json():null;})
  .then(function(d){if(d)apply(d.featured,(d.counts&&d.counts.featured)||10);}).catch(function(){});
})();

/* Owner dashboard config (2026-12-13): one private config saved server-side
   (worker /config) drives featured picks, homepage section order, drawer
   category/language order, Our Picks, and first-10 per category. Empty or
   failed config = baked defaults, no layout shift beyond reorder. */
(function(){
var API="https://goplaynova-views.goplaynova.workers.dev";
if(!window.fetch)return;
function reorder(parent,items,keyOf,order){
  if(!parent||!order||!order.length)return;
  var byKey={};
  items.forEach(function(el){byKey[keyOf(el)]=el;});
  var done=[];
  order.forEach(function(k){if(byKey[k]&&done.indexOf(byKey[k])<0)done.push(byKey[k]);});
  items.forEach(function(el){if(done.indexOf(el)<0)done.push(el);});
  done.forEach(function(el){parent.appendChild(el);});
}
function applySections(order){
  var main=document.querySelector("main.wrap");
  if(!main)return;
  var items=Array.prototype.slice.call(main.querySelectorAll("[data-section]"));
  if(!items.length)return;
  var anchor=items[items.length-1].nextSibling;
  reorder(main,items,function(el){return el.getAttribute("data-section");},order);
  /* keep reordered block where it was (before seo card) */
  items.forEach(function(el){main.insertBefore(el,anchor);});
}
function applyDrawer(cfg){
  var drawer=document.querySelector(".drawer");
  if(!drawer)return;
  if(cfg.drawerCats&&cfg.drawerCats.length){
    var links=Array.prototype.slice.call(drawer.querySelectorAll('a.drawer-link[href*="categories/"]'));
    if(links.length)reorder(links[0].parentNode,links,function(a){
      var m=/categories\/([a-z0-9-]+)\//.exec(a.getAttribute("href")||"");
      return m?m[1]:"";
    },cfg.drawerCats);
  }
  if(cfg.drawerLangs&&cfg.drawerLangs.length){
    var langs=Array.prototype.slice.call(drawer.querySelectorAll("a.drawer-link[hreflang]"));
    if(langs.length)reorder(langs[0].parentNode,langs,function(a){
      return a.getAttribute("hreflang");
    },cfg.drawerLangs);
  }
}
function loadIndex(){
  var raw=document.getElementById("gpn-search-index");
  var src=raw&&raw.getAttribute("data-src");
  if(!src)return Promise.resolve([]);
  return fetch(src,{priority:"low"}).then(function(r){return r.json();})
    .catch(function(){return[];});
}
function cardFromIndex(e,template){
  var lang=document.documentElement.lang||"en";
  var card=template.cloneNode(true);
  card.classList.remove("gpn-clone");
  card.setAttribute("data-game",e.s);
  var fav=card.querySelector(".fav-btn");if(fav)fav.parentNode.removeChild(fav);
  var href=(lang==="en"?"/":"/"+lang+"/")+"games/"+e.s+"/";
  Array.prototype.forEach.call(card.querySelectorAll("a"),function(a){a.href=href;});
  var img=card.querySelector("img");
  if(img){
    var pic=card.querySelector("picture");
    if(pic){pic.parentNode.replaceChild(img,pic);}
    img.src=e.i.replace("thumbnail-card-160.webp","thumbnail-card-336b.webp");
    img.srcset=img.src+" 336w, "+e.i.replace("thumbnail-card-160.webp","thumbnail-card.webp")+" 480w";
    img.alt=e.t;img.loading="lazy";
  }
  var h=card.querySelector("h3 a")||card.querySelector("h3");
  if(h)h.textContent=e.t;
  var d=card.querySelector(".card-body p");if(d)d.textContent=e.d||"";
  var ct=card.querySelector(".cat-tag");if(ct)ct.textContent=e.c;
  var st=card.querySelector("[data-rating]");
  if(st){st.setAttribute("data-rating",e.s);st.hidden=true;st.textContent="";}
  var pl=card.querySelector("[data-plays]");
  if(pl){pl.setAttribute("data-plays","game-"+e.s);pl.hidden=true;}
  var rib=card.querySelector(".ribbon");
  if(rib)rib.style.display=e.n?"":"none";
  return card;
}
function applyCardList(container,picks,index,cap){
  if(!container||!picks||!picks.length)return;
  var cards=Array.prototype.slice.call(container.querySelectorAll(".card[data-game]"));
  if(!cards.length)return;
  var bySlug={};
  cards.forEach(function(c){bySlug[c.getAttribute("data-game")]=c;});
  var byIndex={};
  index.forEach(function(e){byIndex[e.s]=e;});
  var ordered=[];
  picks.slice(0,cap||10).forEach(function(s){
    if(bySlug[s])ordered.push(bySlug[s]);
    else if(byIndex[s])ordered.push(cardFromIndex(byIndex[s],cards[0]));
  });
  cards.forEach(function(c){if(ordered.indexOf(c)<0)ordered.push(c);});
  var plus=container.querySelector(".plus-tile");
  ordered.forEach(function(c){container.insertBefore(c,plus||null);});
}
function apply(cfg){
  if(!cfg)return;
  applySections(cfg.sections);
  applyDrawer(cfg);
  var needIndex=(cfg.picks&&cfg.picks.length)||
    (cfg.catFirst&&Object.keys(cfg.catFirst).length);
  if(!needIndex)return;
  loadIndex().then(function(index){
    if(cfg.picks&&cfg.picks.length){
      var sel=document.querySelector(".section.selection .row-track");
      applyCardList(sel,cfg.picks,index,(cfg.counts&&cfg.counts.picks)||10);
    }
    if(cfg.catFirst){
      Object.keys(cfg.catFirst).forEach(function(cat){
        var block=document.querySelector('[data-cat="'+cat+'"] .row-track');
        applyCardList(block,cfg.catFirst[cat],index,(cfg.counts&&cfg.counts.catFirst)||10);
        var grid=document.querySelector("#catGrid");
        var onCat=location.pathname.indexOf("/categories/"+cat+"/")>=0;
        if(grid&&onCat)applyCardList(grid,cfg.catFirst[cat],index,(cfg.counts&&cfg.counts.catFirst)||10);
      });
    }
  });
}
fetch(API+"/config",{priority:"low"}).then(function(r){return r.ok?r.json():null;})
  .then(apply).catch(function(){});
})();

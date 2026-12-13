/* GoPlayNova portal behaviour: drawer, live search, tabs, tag filter, SEO expand.
   Theme + language cycle live in site.js. No login anywhere. */
(function () {
  "use strict";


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
    fsStyle.textContent =
      "html.gpn-fs-lock,html.gpn-fs-lock body{overflow:hidden!important;" +
      "overscroll-behavior:none!important;height:100dvh!important}" +
      "body.gpn-fs-lock{position:fixed!important;inset:0!important;" +
      "width:100%!important;touch-action:none}" +
      "#stage:fullscreen,#frame:fullscreen,#rally:fullscreen{" +
      "width:100dvw!important;height:100dvh!important;" +
      "max-width:100dvw!important;max-height:100dvh!important;" +
      "min-width:0!important;min-height:0!important;margin:0!important;" +
      "border-radius:0!important;border:0!important;overflow:hidden!important;" +
      "touch-action:none;box-sizing:border-box}";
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

    /* Strict lock: no sideways/vertical movement, no wheel/gesture scroll;
       exit only via in-game back button or the phone back button, so the
       fullscreen toggle itself is inert while fullscreen is active. */
    document.addEventListener("wheel", function (e) {
      if (document.fullscreenElement && e.cancelable) e.preventDefault();
    }, { passive: false });
    ["gesturestart", "gesturechange"].forEach(function (ev) {
      document.addEventListener(ev, function (e) {
        if (document.fullscreenElement && e.cancelable) e.preventDefault();
      }, { passive: false });
    });
    document.addEventListener("click", function (e) {
      if (!document.fullscreenElement) return;
      var t = e.target;
      if (t && t.closest && t.closest("#fsBtn,#fsBtn2,#fullBtn,#rallyFull")) {
        e.preventDefault(); e.stopPropagation(); e.stopImmediatePropagation();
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
  var index = [];
  try {
    var raw = document.getElementById("gpn-search-index");
    if (raw) index = JSON.parse(raw.textContent);
  } catch (e) { index = []; }
  var activeIdx = -1, currentHits = [];

  function setSearch(open) {
    if (!searchBar) return;
    searchBar.hidden = !open;
    if (searchBtn) searchBtn.setAttribute("aria-expanded", open ? "true" : "false");
    if (open && input) input.focus();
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
        g.h + '"><img src="' + g.i + '" alt=""><b>' + g.t + "</b><span>" + g.c + "</span>" +
        (gm2 ? playsSpan(gm2[1]) : "") + "</a>";
    }).join("");
    if (hits.length && typeof fillPlays === "function") fillPlays(results);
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

  /* ---------- row scroll chevrons (homepage) ---------- */
  var reducedMotion = window.matchMedia &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  Array.prototype.forEach.call(document.querySelectorAll(".row-wrap"), function (wrap) {
    var scroller = wrap.querySelector(".row-scroll");
    var btn = wrap.querySelector(".row-arrow");
    if (!scroller || !btn) return;
    function update() {
      var max = scroller.scrollWidth - scroller.clientWidth;
      btn.classList.toggle("no-overflow", max <= 4);
      btn.classList.toggle("at-end", max > 4 && Math.abs(scroller.scrollLeft) >= max - 8);
    }
    btn.addEventListener("click", function () {
      var dir = document.documentElement.getAttribute("dir") === "rtl" ? -1 : 1;
      scroller.scrollBy({ left: dir * scroller.clientWidth * 0.8,
                          behavior: reducedMotion ? "auto" : "smooth" });
    });
    scroller.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);
    window.addEventListener("load", update);
    update();
  });

  /* ---------- real play counter + Most Played order (owner 2026-12-11) ----------
     Same Cloudflare Worker+KV as article views; keys game-<slug>, start at
     zero, never fake. Hidden gracefully if the counter is unreachable. */
  var VIEWS_API = "https://goplaynova-views.goplaynova.workers.dev";
  function fmtN(n) {
    try { return new Intl.NumberFormat(document.documentElement.lang).format(n); }
    catch (e) { return String(n); }
  }
  /* The Worker caps /counts at 50 slugs per request (owner bug
     2026-12-13: cards past the first 50 unique games showed no counter).
     Always chunk at 40 and merge, so every card gets its real count. */
  function fetchCounts(slugs) {
    var chunks = [];
    for (var i = 0; i < slugs.length; i += 40) chunks.push(slugs.slice(i, i + 40));
    return Promise.all(chunks.map(function (c) {
      return fetch(VIEWS_API + "/counts?slugs=" + encodeURIComponent(c.join(",")))
        .then(function (r) { if (!r.ok) throw 0; return r.json(); });
    })).then(function (maps) {
      var merged = {};
      maps.forEach(function (m) { for (var k in m) merged[k] = m[k]; });
      return merged;
    });
  }
  var playsLabels = { en: "plays", ar: "مرة لعب", fr: "parties",
                      es: "partidas", pt: "jogadas" };
  function playsSpan(slug) {
    return '<span class="plays" data-plays="game-' + slug + '" hidden>' +
      '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5v14l11-7z" fill="currentColor"/></svg>' +
      '<b class="plays-n"></b><span>' +
      (playsLabels[document.documentElement.lang] || playsLabels.en) + "</span></span>";
  }
  function fillPlays(scope) {
    var els = scope.querySelectorAll("[data-plays]");
    var slugs = [];
    Array.prototype.forEach.call(els, function (e) {
      if (slugs.indexOf(e.dataset.plays) < 0) slugs.push(e.dataset.plays);
    });
    if (!slugs.length) return Promise.resolve({});
    return fetchCounts(slugs).then(function (map) {
      Array.prototype.forEach.call(els, function (e) {
        var n = map[e.dataset.plays];
        if (typeof n === "number") {
          e.querySelector(".plays-n").textContent = fmtN(n);
          e.hidden = false;
        }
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
  /* Count one play per session when a game page opens. */
  var gm = location.pathname.match(/\/games\/([a-z0-9-]+)\//);
  if (gm) {
    try {
      var gkey = "game-" + gm[1];
      if (!sessionStorage.getItem("gpn-play-" + gkey)) {
        sessionStorage.setItem("gpn-play-" + gkey, "1");
        fetch(VIEWS_API + "/hit", { method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ slug: gkey }) }).catch(function () {});
      }
    } catch (e) {}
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
    function fabUpdate() {
      fab.classList.toggle("up", window.scrollY > 400);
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

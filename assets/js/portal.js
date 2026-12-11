/* GoPlayNova portal behaviour: drawer, live search, tabs, tag filter, SEO expand.
   Theme + language cycle live in site.js. No login anywhere. */
(function () {
  "use strict";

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
      return '<a class="search-hit' + (i === activeIdx ? " active" : "") + '" role="option" href="' +
        g.h + '"><img src="' + g.i + '" alt=""><b>' + g.t + "</b><span>" + g.c + "</span></a>";
    }).join("");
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
})();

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
  var language = document.documentElement.lang || "en";
  var labels = {
    en:{add:"Add to favorites",remove:"Remove from favorites"},
    ar:{add:"أضف إلى المفضلة",remove:"أزل من المفضلة"},
    fr:{add:"Ajouter aux favoris",remove:"Retirer des favoris"}
  }[language] || {add:"Add to favorites",remove:"Remove from favorites"};
  var isPortal = document.body.classList.contains("portal-page");
  var readList = function(key){
    try { var data=JSON.parse(localStorage.getItem(key)||"[]"); return Array.isArray(data)?data.filter(function(v){return typeof v==="string";}):[]; }
    catch(e){return [];}
  };
  var writeList = function(key,list){try{localStorage.setItem(key,JSON.stringify(list));}catch(e){}};
  var gameId = function(url){var hit=new URL(url,location.href).pathname.match(/\/games\/([^/]+)\/(?:index\.html)?$/);return hit?hit[1]:null;};
  var favorites=readList("gpn-favorites"), recent=readList("gpn-recent");
  var currentGame=gameId(location.href);
  if(currentGame){
    recent=[currentGame].concat(recent.filter(function(id){return id!==currentGame;})).slice(0,8);
    writeList("gpn-recent",recent);
  }
  function favoriteButtons(){
    document.querySelectorAll(".card").forEach(function(card){
      var link=card.querySelector(".thumb"); if(!link)return;
      var id=gameId(link.href); if(!id)return;
      var btn=card.querySelector(".favorite-btn");
      if(!btn){
        btn=document.createElement("button");btn.className="favorite-btn";btn.type="button";
        btn.addEventListener("click",function(){
          favorites=favorites.includes(id)?favorites.filter(function(v){return v!==id;}):[id].concat(favorites);
          writeList("gpn-favorites",favorites);renderLibrary();favoriteButtons();
        });
        card.appendChild(btn);
      }
      var selected=favorites.includes(id);
      btn.textContent=selected?"♥":"♡";
      btn.setAttribute("aria-pressed",String(selected));
      btn.setAttribute("aria-label",selected?labels.remove:labels.add);
      btn.title=btn.getAttribute("aria-label");
    });
  }
  function renderLibrary(){
    [["recent-games","recentTrack",recent],["favorite-games","favoriteTrack",favorites]].forEach(function(entry){
      var section=document.getElementById(entry[0]),track=document.getElementById(entry[1]),grid=document.querySelector("#all-games .grid");
      if(!section||!track||!grid)return;
      var cards=Array.from(grid.querySelectorAll(".card"));
      track.replaceChildren();
      entry[2].forEach(function(id){
        var source=cards.find(function(card){return gameId(card.querySelector(".thumb").href)===id;});
        if(source){var copy=source.cloneNode(true);var btn=copy.querySelector(".favorite-btn");if(btn)btn.remove();track.appendChild(copy);}
      });
      section.hidden=!track.children.length;
    });
  }
  // Portal views share favorites and recent history across languages.
  if(isPortal){
    renderLibrary();favoriteButtons();
    window.addEventListener("pageshow",function(){
      favorites=readList("gpn-favorites");recent=readList("gpn-recent");renderLibrary();favoriteButtons();
    });
  }
  if(drawer)drawer.addEventListener("click",function(e){if(e.target.closest("a"))setDrawer(false);});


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
    if (!hits.length && input && input.value.trim()) {
      var empty=document.createElement("p");empty.className="search-empty";empty.textContent=results.dataset.empty||"No games found";results.replaceChildren(empty);return;
    }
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
})();

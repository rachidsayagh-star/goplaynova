/* GoPlayNova portal behaviour: theme toggle + language popup. */
(function () {
  "use strict";
  var KEY = "gpn-theme";
  function current() {
    return document.documentElement.getAttribute("data-theme") === "light" ? "light" : "dark";
  }
  function apply(t) {
    if (t === "light") document.documentElement.setAttribute("data-theme", "light");
    else document.documentElement.removeAttribute("data-theme");
    var meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute("content", t === "light" ? "#f3f5ff" : "#0b1026");
    var btn = document.getElementById("themeBtn");
    if (btn) {
      btn.textContent = t === "light" ? "🌙" : "☀️";
      btn.setAttribute("aria-label", t === "light" ? "Dark mode" : "Light mode");
      btn.title = btn.getAttribute("aria-label");
    }
  }
  apply(current());
  var tb = document.getElementById("themeBtn");
  if (tb) tb.addEventListener("click", function () {
    var next = current() === "light" ? "dark" : "light";
    try { localStorage.setItem(KEY, next); } catch (e) {}
    apply(next);
  });
  /* language popup: globe button opens a small menu of the 3 languages */
  var langBtn = document.getElementById("langBtn");
  var langPop = document.getElementById("langPop");
  function setLangPop(open) {
    if (!langPop || !langBtn) return;
    langPop.hidden = !open;
    langBtn.setAttribute("aria-expanded", open ? "true" : "false");
    if (open) {
      var cur = langPop.querySelector('[aria-current="true"]') || langPop.querySelector("a");
      if (cur) cur.focus();
    }
  }
  if (langBtn && langPop) {
    langBtn.addEventListener("click", function (e) {
      e.stopPropagation();
      setLangPop(langPop.hidden);
    });
    document.addEventListener("click", function (e) {
      if (!langPop.hidden && !langPop.contains(e.target)) setLangPop(false);
    });
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && !langPop.hidden) {
        setLangPop(false);
        langBtn.focus();
      }
    });
  }
})();

/* GoPlayNova portal behaviour: theme toggle + one-button language cycle. */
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
  var lb = document.getElementById("langCycle");
  if (lb) lb.addEventListener("click", function () {
    var href = lb.getAttribute("data-next");
    if (href) window.location.href = href;
  });
})();

/* GoPlayNova universal pause (owner 2026-12-13): every game gets a clear
   pause button in the HUD safe band; pausing freezes gameplay timers /
   animation frames AND music. Scrolling the stage out of view or hiding
   the page auto-pauses; sound only ever resumes on an explicit resume
   tap (no surprise audio). Back/exit stops music immediately.
   Loaded synchronously in <head> of every game page (generator
   ensure_pause) so the wrappers below are installed before game code. */
(function () {
  "use strict";
  if (window.__gpnPause) return;
  var L = (document.documentElement.lang || "en").slice(0, 2);
  var T = {
    en: { pause: "Pause", resume: "Resume", paused: "Game paused" },
    ar: { pause: "إيقاف مؤقت", resume: "استئناف اللعب", paused: "اللعبة متوقفة مؤقتا" },
    fr: { pause: "Pause", resume: "Reprendre", paused: "Jeu en pause" },
    es: { pause: "Pausa", resume: "Continuar", paused: "Juego en pausa" },
    pt: { pause: "Pausa", resume: "Continuar", paused: "Jogo em pausa" }
  }[L] || { pause: "Pause", resume: "Resume", paused: "Game paused" };

  var paused = false, silent = false, started = false;
  var pauseStart = 0, pausedTotal = 0;
  var rafQueue = {}, rafSeq = 0;
  var media = [], contexts = [], resumeMedia = [], resumeCtx = [], pendingPlay = [];
  var btn = null, overlay = null, stage = null;

  var _raf = window.requestAnimationFrame.bind(window);
  var _caf = window.cancelAnimationFrame.bind(window);
  var _setTimeout = window.setTimeout.bind(window);
  var _setInterval = window.setInterval.bind(window);
  var _now = function () { return performance.now(); };

  /* --- gameplay freeze: rAF callbacks queue while paused and the frame
         timestamp timeline excludes paused time, so dt never jumps. --- */
  window.requestAnimationFrame = function (cb) {
    var id = ++rafSeq;
    if (paused) { rafQueue[id] = cb; return id; }
    rafQueue[id] = _raf(function (ts) { delete rafQueue[id]; cb(ts - pausedTotal); });
    return id;
  };
  window.cancelAnimationFrame = function (id) {
    var v = rafQueue[id];
    if (typeof v === "number") _caf(v);
    delete rafQueue[id];
  };
  window.setInterval = function (cb, ms) {
    var args = [].slice.call(arguments, 2);
    return _setInterval(function () { if (!paused) cb.apply(null, args); }, ms);
  };
  window.setTimeout = function (cb, ms) {
    var args = [].slice.call(arguments, 2);
    if (typeof cb !== "function") return _setTimeout(cb, ms);
    var fire = function () {
      if (paused) { _setTimeout(fire, 200); return; }
      cb.apply(null, args);
    };
    return _setTimeout(fire, ms);
  };

  /* --- audio registry: every media element / context the game creates --- */
  function regMedia(el) { if (el && media.indexOf(el) < 0) media.push(el); }
  if (window.HTMLMediaElement) {
    var _play = HTMLMediaElement.prototype.play;
    HTMLMediaElement.prototype.play = function () {
      regMedia(this); started = true;
      if (paused) {
        if (pendingPlay.indexOf(this) < 0) pendingPlay.push(this);
        return Promise.resolve();
      }
      return _play.apply(this, arguments);
    };
  }
  if (window.Audio) {
    var _Audio = window.Audio;
    var WrappedAudio = function (src) { var a = new _Audio(src); regMedia(a); return a; };
    WrappedAudio.prototype = _Audio.prototype;
    window.Audio = WrappedAudio;
  }
  ["AudioContext", "webkitAudioContext"].forEach(function (name) {
    var Orig = window[name];
    if (!Orig) return;
    var Wrapped = function () {
      var ctx = new (Function.prototype.bind.apply(Orig, [null].concat([].slice.call(arguments))))();
      contexts.push(ctx);
      return ctx;
    };
    Wrapped.prototype = Orig.prototype;
    window[name] = Wrapped;
    if (Orig.prototype.resume && !Orig.prototype.__gpnResume) {
      var _resume = Orig.prototype.resume;
      Orig.prototype.resume = function () {
        if (paused) {
          if (resumeCtx.indexOf(this) < 0) resumeCtx.push(this);
          return Promise.resolve();
        }
        return _resume.apply(this, arguments);
      };
      Orig.prototype.__gpnResume = true;
    }
  });

  function stopAudio() {
    document.querySelectorAll("audio,video").forEach(regMedia);
    media.forEach(function (el) { try { el.pause(); } catch (e) {} });
    contexts.forEach(function (ctx) { try { if (ctx.state === "running") ctx.suspend(); } catch (e) {} });
  }

  function doPause(opts) {
    if (paused) return;
    paused = true; silent = !!(opts && opts.silent); pauseStart = _now();
    resumeMedia = []; resumeCtx = [];
    document.querySelectorAll("audio,video").forEach(regMedia);
    media.forEach(function (el) {
      if (!el.paused && !el.ended) { resumeMedia.push(el); try { el.pause(); } catch (e) {} }
    });
    contexts.forEach(function (ctx) {
      if (ctx.state === "running") { resumeCtx.push(ctx); try { ctx.suspend(); } catch (e) {} }
    });
    if (overlay && !silent) overlay.style.display = "flex";
    if (btn) { btn.textContent = "▶"; btn.setAttribute("aria-label", T.resume); }
  }

  function doResume() {
    if (!paused) return;
    paused = false; silent = false;
    pausedTotal += _now() - pauseStart;
    if (overlay) overlay.style.display = "none";
    if (btn) { btn.textContent = "⏸"; btn.setAttribute("aria-label", T.pause); }
    var q = rafQueue; rafQueue = {};
    Object.keys(q).forEach(function (id) {
      if (typeof q[id] === "function") window.requestAnimationFrame(q[id]);
    });
    var els = resumeMedia.concat(pendingPlay); resumeMedia = []; pendingPlay = [];
    els.forEach(function (el) { try { var p = _play.call(el); if (p && p.catch) p.catch(function () {}); } catch (e) {} });
    var ctxs = resumeCtx; resumeCtx = [];
    ctxs.forEach(function (ctx) { try { ctx.resume(); } catch (e) {} });
  }

  window.__gpnPause = { pause: doPause, resume: doResume, isPaused: function () { return paused; }, _started: function () { return started; } };

  /* --- UI: pause button in HUD safe band + resume overlay --- */
  var CSS = "#gpnPauseBtn{flex:0 0 auto;width:40px;height:40px;min-width:40px;border-radius:50%;"
    + "border:1px solid rgba(255,255,255,.35);background:rgba(10,14,40,.55);color:#fff;"
    + "font-size:17px;line-height:1;display:inline-flex;align-items:center;justify-content:center;"
    + "cursor:pointer;touch-action:pan-y;-webkit-tap-highlight-color:transparent;z-index:9998}"
    + "#gpnPauseBtn.gpn-float{position:absolute;top:calc(env(safe-area-inset-top,0px) + 8px);"
    + "inset-inline-end:8px}"
    + "#gpnPauseOv{position:absolute;top:0;left:0;right:0;height:min(100%,100dvh);display:none;align-items:center;justify-content:center;"
    + "background:rgba(6,8,28,.62);backdrop-filter:blur(3px);z-index:9999;touch-action:pan-y}"
    + "#gpnPauseOv .gpn-card{text-align:center;color:#fff;font-family:inherit;padding:22px 30px;"
    + "border-radius:22px;background:rgba(16,20,54,.88);border:1px solid rgba(255,255,255,.25);"
    + "box-shadow:0 18px 50px rgba(0,0,0,.45)}"
    + "#gpnPauseOv .gpn-ico{font-size:44px;line-height:1}"
    + "#gpnPauseOv .gpn-txt{font-size:19px;font-weight:700;margin:10px 0 16px}"
    + "#gpnPauseOv button{font-size:17px;font-weight:800;color:#fff;border:0;cursor:pointer;"
    + "padding:13px 34px;border-radius:999px;background:linear-gradient(90deg,#7c3aed,#06b6d4);"
    + "touch-action:pan-y;-webkit-tap-highlight-color:transparent}"
    /* Owner 2026-12-13 Beacon screenshot: row buttons (flex:1) placed
       directly in a column overlay stretched into a giant vertical pill
       and pushed the pause title under the HUD. Direct overlay buttons
       must always keep their natural height; pause card clears the HUD. */
    + ".ov>button{flex:0 0 auto!important;height:auto!important;min-height:0!important}"
    + "#pauseOv,#pauseOverlay{z-index:60!important;padding-top:calc(66px + env(safe-area-inset-top,0px))!important}";

  function buildUI() {
    stage = document.querySelector("#stage") || document.querySelector(".stage,.rally-wrap,#frame,#wrap,.game-wrap");
    if (!stage) return;
    if (getComputedStyle(stage).position === "static") stage.style.position = "relative";
    var style = document.createElement("style");
    style.id = "gpn-pause-css"; style.textContent = CSS;
    document.head.appendChild(style);

    overlay = document.createElement("div");
    overlay.id = "gpnPauseOv";
    overlay.innerHTML = '<div class="gpn-card"><div class="gpn-ico">⏸</div>'
      + '<div class="gpn-txt"></div><button type="button"></button></div>';
    overlay.querySelector(".gpn-txt").textContent = T.paused;
    var resumeBtn = overlay.querySelector("button");
    resumeBtn.textContent = "▶ " + T.resume;
    resumeBtn.addEventListener("click", function (e) { e.stopPropagation(); doResume(); });
    stage.appendChild(overlay);

    var existing = document.querySelector("#pauseBtn,#rallyPauseBtn");
    if (existing) {
      /* Game already has a pause button/overlay: hook it so music and
         timers stop too; resume when its overlay hides again. */
      existing.addEventListener("click", function () {
        if (paused) doResume(); else doPause({ silent: true });
      });
      var ovs = document.querySelectorAll("[id*='pauseOv'],[id*='pauseOverlay'],#rallyPauseMenu");
      if (ovs.length && window.MutationObserver) {
        var wasVisible = false;
        var check = function () {
          var vis = false;
          ovs.forEach(function (o) {
            var cs = getComputedStyle(o);
            if (cs.display !== "none" && cs.visibility !== "hidden" && o.offsetParent !== null) vis = true;
          });
          if (vis) wasVisible = true;
          else if (wasVisible && paused && silent) { wasVisible = false; doResume(); }
        };
        var mo = new MutationObserver(check);
        ovs.forEach(function (o) { mo.observe(o, { attributes: true, attributeFilter: ["style", "class"] }); });
      }
    } else {
      btn = document.createElement("button");
      btn.type = "button"; btn.id = "gpnPauseBtn"; btn.textContent = "⏸";
      btn.setAttribute("aria-label", T.pause);
      btn.addEventListener("click", function (e) {
        e.stopPropagation();
        if (paused) doResume(); else doPause();
      });
      var hud = stage.querySelector(".hud,#hud,.hud-row");
      if (hud) hud.appendChild(btn);
      else { btn.classList.add("gpn-float"); stage.appendChild(btn); }
    }

    stage.addEventListener("pointerdown", function () { started = true; }, true);

    /* Auto-pause when the stage is scrolled out of view (owner: music
       kept playing over the description text). Resume is explicit. */
    if (window.IntersectionObserver) {
      var io = new IntersectionObserver(function (entries) {
        entries.forEach(function (en) {
          if (!en.isIntersecting && started && !paused && !document.fullscreenElement) doPause();
        });
      }, { threshold: 0.35 });
      io.observe(stage);
    }
    /* Tall-stage games (Salon .stage spans the whole page) never cross the
       IO threshold; a scroll check on the stage rect covers them. */
    var scrollCheck = function () {
      if (!started || paused || document.fullscreenElement) return;
      var r = stage.getBoundingClientRect();
      if (r.bottom < window.innerHeight * 0.35 || r.top > window.innerHeight * 0.65) doPause();
    };
    window.addEventListener("scroll", scrollCheck, { passive: true });
  }

  document.addEventListener("visibilitychange", function () {
    if (document.hidden && started && !paused) doPause();
  });
  window.addEventListener("pagehide", stopAudio);
  document.addEventListener("click", function (e) {
    var t = e.target;
    if (!t || !t.closest) return;
    if (t.closest("#backBtn,#btnBack,#back,.hud-back,[data-home]")) stopAudio();
    var a = t.closest("a[href]");
    if (a && a.href && a.href.indexOf(location.origin) === 0
        && a.pathname !== location.pathname) stopAudio();
  }, true);

  if (document.readyState === "loading")
    document.addEventListener("DOMContentLoaded", buildUI);
  else buildUI();
})();

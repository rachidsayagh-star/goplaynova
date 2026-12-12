(function () {
  "use strict";
  var T = window.WSV_STRINGS, LANG = window.WSV_LANG, MEDIA = window.WSV_MEDIA, AUDIO = window.WSV_AUDIO;
  var BANK = window.WSV_BANKS[LANG], THEMES = window.WSV_THEMES, C = window.WSVCore;
  var BGS = ["bg-jungle.webp","bg-ocean.webp","bg-desert.webp","bg-snow.webp","bg-space.webp","bg-candy.webp"];
  var WORLD_STARS = [0, 30, 80, 150, 240, 360];
  var COLORS = ["#2f9e5f","#f2762e","#3b82f6","#e84393","#8b5cf6","#eab308","#06b6d4","#ef4444","#84cc16","#f97316","#6366f1","#14b8a6"];
  var SAVE_KEY = "wordSearchVoyageSaveV1";
  var S = { coins: 120, stars: {}, unlocked: 1, dailyDone: {}, streak: 0, lastGift: "",
    chests: 0, achv: {}, world: -1, sound: true, seenOnb: false,
    wordsFound: 0, dailyCount: 0, threeStars: 0, levelsDone: 0 };
  try { var raw = localStorage.getItem(SAVE_KEY); if (raw) Object.assign(S, JSON.parse(raw)); } catch (e) {}
  function save() { try { localStorage.setItem(SAVE_KEY, JSON.stringify(S)); } catch (e) {} }
  function totalStars() { return Object.values(S.stars).reduce(function (a, b) { return a + b; }, 0); }
  function $(id) { return document.getElementById(id); }
  function fmt(s, n) { return s.replace("{n}", n); }
  function todayStr(d) { d = d || new Date(); return d.getFullYear() + "-" + String(d.getMonth()+1).padStart(2,"0") + "-" + String(d.getDate()).padStart(2,"0"); }

  // audio
  var sounds = {}, musicStarted = false;
  function snd(name) {
    if (!S.sound) return;
    try {
      if (!sounds[name]) { sounds[name] = new Audio(AUDIO + name + ".mp3"); sounds[name].preload = "auto"; }
      sounds[name].currentTime = 0; sounds[name].play().catch(function(){});
    } catch (e) {}
  }
  function startMusic() {
    if (!S.sound || musicStarted) return; musicStarted = true;
    try {
      if (!sounds.music) { sounds.music = new Audio(AUDIO + "music.mp3"); sounds.music.loop = true; sounds.music.volume = 0.5; }
      sounds.music.play().catch(function(){ musicStarted = false; });
    } catch (e) {}
  }

  // state
  var mode = "level", level = 1, puzzle = null, found = {}, hintsUsed = 0,
      seconds = 0, timerId = null, playing = false, earned = 0, dailyDate = "",
      anchor = null, dragStart = null, dragCells = null, zenSeed = 0;
  window.__WSV = { get puzzle(){return puzzle;}, get found(){return found;}, state: S };

  function hud() {
    $("coinN").textContent = S.coins; $("starN").textContent = totalStars();
    $("menuCoins").textContent = S.coins; $("menuStars").textContent = totalStars();
    $("menuStreak").textContent = S.streak;
    $("soundBtn").textContent = S.sound ? "🔊" : "🔇";
    var next = Math.min(S.unlocked, 120);
    $("playLabel").textContent = (S.levelsDone > 0 ? T.continue : T.play) + " · " + T.level + " " + next;
    $("dailyDot").style.display = S.dailyDone[todayStr()] ? "none" : "block";
    $("giftDot").style.display = (S.lastGift !== todayStr() || chestReady()) ? "block" : "none";
  }
  function chestReady() { return Math.floor(totalStars() / 30) > S.chests; }
  function msg(t) { $("msg").textContent = t; }
  function showOv(id) {
    document.querySelectorAll(".ov").forEach(function (o) { o.style.display = "none"; });
    if (id) $(id).style.display = "flex";
    hud();
  }
  function setBg(chapter) {
    var idx = S.world >= 0 ? S.world : chapter;
    $("bgImg").src = MEDIA + BGS[idx % 6];
  }

  function startPuzzle(m, lv, dateStr) {
    mode = m; dailyDate = dateStr || "";
    var cfg, seed;
    if (m === "daily") { cfg = C.dailyConfig(dailyDate); seed = C.dailySeed(LANG, dailyDate); level = 0; }
    else if (m === "zen") {
      zenSeed = (Date.now() % 100000000) + Math.floor(Math.random() * 100000);
      cfg = { size: 10, words: 8, dirCount: 6, chapter: zenSeed % 6, themeIdx: zenSeed % 12 };
      seed = zenSeed; level = 0;
    } else { level = lv; cfg = C.levelConfig(lv); seed = C.levelSeed(LANG, lv); }
    puzzle = C.generate(seed, LANG, BANK, THEMES, cfg);
    if (!puzzle) { puzzle = C.generate(seed + 7, LANG, BANK, THEMES, cfg); }
    found = {}; hintsUsed = 0; seconds = 0; earned = 0; anchor = null; playing = true;
    setBg(cfg.chapter);
    var label = m === "daily" ? T.daily : m === "zen" ? T.zen : T.level + " " + level;
    $("levelLabel").textContent = label + " · " + T.theme_labels[puzzle.theme];
    msg(fmt(T.words_left, puzzle.words.length));
    renderGrid(); renderWordList(); updateTimer();
    clearInterval(timerId);
    timerId = setInterval(function () {
      if (playing && !document.querySelector('.ov[style*="flex"]')) { seconds++; updateTimer(); }
    }, 1000);
    showOv(null); hud();
  }
  function updateTimer() {
    $("timerN").textContent = Math.floor(seconds / 60) + ":" + String(seconds % 60).padStart(2, "0");
  }
  function renderWordList() {
    $("wordList").innerHTML = puzzle.words.map(function (w, i) {
      return '<span class="wchip' + (found[w.norm] ? " done" : "") + '" id="chip-' + i + '">' + w.display + "</span>";
    }).join("");
  }
  function cellEl(x, y) { return document.querySelector('.cell[data-x="' + x + '"][data-y="' + y + '"]'); }
  function renderGrid() {
    var g = $("grid"), n = puzzle.size;
    g.style.gridTemplateColumns = "repeat(" + n + ",1fr)";
    g.style.width = "min(100%, calc(100dvh - 360px))";
    var fs = n <= 8 ? 24 : n <= 10 ? 20 : 17;
    var html = "";
    for (var y = 0; y < n; y++) for (var x = 0; x < n; x++) {
      html += '<div class="cell" data-x="' + x + '" data-y="' + y + '" style="font-size:' + fs + 'px">' + puzzle.grid[y][x] + "</div>";
    }
    g.innerHTML = html;
  }
  function paintSelection(cells) {
    document.querySelectorAll(".cell.sel").forEach(function (c) { c.classList.remove("sel"); });
    (cells || []).forEach(function (c) { var el = cellEl(c[0], c[1]); if (el) el.classList.add("sel"); });
  }
  function evaluate(cells) {
    if (!cells || cells.length < 2) return;
    var w = C.matchSelection(puzzle.words.filter(function (x) { return !found[x.norm]; }), cells);
    if (w) collectWord(w); else { snd("wrong"); msg(T.not_word); }
    paintSelection(null); anchor = null;
  }
  function collectWord(w) {
    found[w.norm] = true; S.wordsFound++;
    var idx = puzzle.words.indexOf(w), color = COLORS[idx % COLORS.length];
    w.cells.forEach(function (c) {
      var el = cellEl(c[0], c[1]);
      if (el) { el.classList.add("found"); el.style.background = color; }
    });
    var chip = $("chip-" + idx); if (chip) chip.classList.add("done");
    var gain = 5 + w.norm.length; S.coins += gain; earned += gain;
    snd("found"); msg(T.found + " " + w.display + " +" + gain);
    checkAchv(); save(); hud();
    var left = puzzle.words.filter(function (x) { return !found[x.norm]; }).length;
    if (left === 0) winPuzzle(); else setTimeout(function(){ if (playing) msg(fmt(T.words_left, left)); }, 900);
  }
  function confetti() {
    var box = $("confetti"); box.innerHTML = ""; box.style.display = "block";
    var imgs = ["star.png","coin.png","gem.png","heart.png"];
    for (var i = 0; i < 42; i++) {
      var im = document.createElement("img");
      im.src = MEDIA + imgs[i % imgs.length];
      im.style.left = (Math.random() * 96) + "%";
      im.style.width = (20 + Math.random() * 22) + "px";
      im.style.animationDelay = (Math.random() * 0.7) + "s";
      box.appendChild(im);
    }
    setTimeout(function () { box.style.display = "none"; }, 3800);
  }
  function winPuzzle() {
    playing = false; clearInterval(timerId);
    var stars = C.starsFor(seconds, hintsUsed, puzzle.words.length);
    var bonus = stars * 20; S.coins += bonus; earned += bonus;
    if (mode === "level") {
      if (!S.stars[level]) S.levelsDone++;
      if (stars > (S.stars[level] || 0)) S.stars[level] = stars;
      if (stars === 3) S.threeStars++;
      S.unlocked = Math.max(S.unlocked, Math.min(120, level + 1));
    } else if (mode === "daily") {
      if (!S.dailyDone[dailyDate]) { S.dailyDone[dailyDate] = stars; S.dailyCount++; }
    }
    snd("win"); confetti(); checkAchv(); save(); hud();
    $("endTitle").textContent = mode === "daily" ? T.daily_win : mode === "zen" ? T.zen_win : T.win;
    $("endStars").textContent = "★★★".slice(0, stars) + "☆☆☆".slice(0, 3 - stars);
    $("endBody").textContent = T.time + ": " + $("timerN").textContent + "\n" + T.coins_earned + ": +" + earned;
    $("nextBtn").style.display = mode === "level" && level >= 120 ? "none" : "flex";
    setTimeout(function () { showOv("endOv"); }, 1100);
  }
  // achievements: [check fn]
  var ACHV = [
    function(){return S.wordsFound>=1;}, function(){return S.levelsDone>=10;},
    function(){return S.levelsDone>=50;}, function(){return S.levelsDone>=120;},
    function(){return S.threeStars>=10;}, function(){return S.dailyCount>=3;},
    function(){return S.streak>=3;}, function(){return S.wordsFound>=100;}
  ];
  function checkAchv() {
    ACHV.forEach(function (fn, i) { if (!S.achv[i] && fn()) { S.achv[i] = true; S.coins += 50; } });
  }

  // pointer selection (drag or tap-tap)
  function cellFromEvent(e) {
    var g = $("grid").getBoundingClientRect(), n = puzzle.size;
    var x = Math.floor((e.clientX - g.left) / g.width * n);
    var y = Math.floor((e.clientY - g.top) / g.height * n);
    if (x < 0 || y < 0 || x >= n || y >= n) return null;
    return [x, y];
  }
  function bindGrid() {
    var g = $("grid");
    g.addEventListener("pointerdown", function (e) {
      if (!playing) return; e.preventDefault(); startMusic();
      var c = cellFromEvent(e); if (!c) return;
      if (anchor && (anchor[0] !== c[0] || anchor[1] !== c[1])) {
        var cells = C.lineCells(anchor, c);
        if (cells) { paintSelection(cells); evaluate(cells); return; }
      }
      dragStart = c; dragCells = [c]; paintSelection(dragCells); snd("select");
    });
    g.addEventListener("pointermove", function (e) {
      if (!dragStart || !playing) return;
      var c = cellFromEvent(e); if (!c) return;
      var cells = C.lineCells(dragStart, c);
      if (cells) { dragCells = cells; paintSelection(cells); }
    });
    function up(e) {
      if (!dragStart) return;
      if (dragCells && dragCells.length > 1) evaluate(dragCells);
      else { anchor = dragStart; paintSelection([anchor]); }
      dragStart = null; dragCells = null;
    }
    g.addEventListener("pointerup", up);
    g.addEventListener("pointercancel", up);
  }

  function remaining() { return puzzle.words.filter(function (w) { return !found[w.norm]; }); }
  function useHint() {
    if (!playing) return;
    if (S.coins < 30) { msg(T.need_coins); snd("wrong"); return; }
    S.coins -= 30; hintsUsed++; snd("hint"); msg(T.hint_cost);
    var w = remaining()[Math.floor(Math.random() * remaining().length)];
    var el = cellEl(w.cells[0][0], w.cells[0][1]);
    if (el) { el.classList.add("hintGlow"); setTimeout(function(){ el.classList.remove("hintGlow"); }, 2200); }
    save(); hud();
  }
  function useReveal() {
    if (!playing) return;
    if (S.coins < 80) { msg(T.need_coins); snd("wrong"); return; }
    S.coins -= 80; hintsUsed += 2; snd("hint"); msg(T.reveal_cost);
    save(); hud();
    collectWord(remaining()[0]);
  }

  // overlays content
  function renderLevels() {
    var html = "";
    for (var i = 1; i <= 120; i++) {
      var locked = i > S.unlocked, st = S.stars[i] || 0;
      html += '<button class="lvl-btn' + (locked ? " locked" : "") + (i === Math.min(S.unlocked,120) ? " current" : "") +
        '" data-lvl="' + i + '"' + (locked ? " disabled" : "") + ">" + i +
        "<small>" + (locked ? "🔒" : "★★★".slice(0, st) + "☆☆☆".slice(0, 3 - st)) + "</small></button>";
    }
    $("levelGrid").innerHTML = html;
    document.querySelectorAll(".lvl-btn").forEach(function (b) {
      b.onclick = function () { snd("click"); startPuzzle("level", +b.dataset.lvl); };
    });
  }
  function renderArchive() {
    var now = new Date(), y = now.getFullYear(), m = now.getMonth();
    var days = new Date(y, m + 1, 0).getDate(), html = "";
    for (var d = 1; d <= days; d++) {
      var ds = y + "-" + String(m+1).padStart(2,"0") + "-" + String(d).padStart(2,"0");
      var future = d > now.getDate();
      html += '<button class="cal-day' + (S.dailyDone[ds] ? " done" : "") + (ds === todayStr() ? " today" : "") +
        (future ? " future" : "") + '" data-date="' + ds + '"' + (future ? " disabled" : "") + ">" + d +
        (S.dailyDone[ds] ? " ★" : "") + "</button>";
    }
    $("calGrid").innerHTML = html;
    document.querySelectorAll(".cal-day").forEach(function (b) {
      b.onclick = function () { snd("click"); startPuzzle("daily", 0, b.dataset.date); };
    });
  }
  var GIFT_AMOUNTS = [50, 80, 110, 150, 200, 250, 300];
  function renderGifts() {
    var claimed = S.lastGift === todayStr();
    $("giftInfo").textContent = (claimed ? T.gift_done : T.gift_ready) + " · " + T.streak + ": " + S.streak;
    $("claimBtn").disabled = claimed; $("claimBtn").style.opacity = claimed ? .5 : 1;
    $("giftCal").innerHTML = GIFT_AMOUNTS.map(function (amt, i) {
      var done = i < (S.streak % 7 === 0 && S.streak > 0 ? 7 : S.streak % 7);
      return "<div class=\"" + (done ? "done" : "") + "\"><img src=\"" + MEDIA + "gift.png\" alt=\"\">" + amt + "</div>";
    }).join("");
    var ready = chestReady();
    $("chestInfo").textContent = ready ? T.chest_ready : fmt(T.chest_next, 30 - (totalStars() % 30));
    $("chestBtn").disabled = !ready; $("chestBtn").style.opacity = ready ? 1 : .5;
  }
  function renderAchv() {
    $("achvList").innerHTML = T.achv_names.map(function (name, i) {
      var done = !!S.achv[i];
      return '<div class="row-item' + (done ? "" : " locked-row") + '"><img src="' + MEDIA + (done ? "trophy.png" : "star.png") +
        '" alt=""><div class="grow"><b>' + name + "</b><br><small>" + T.achv_desc[i] + "</small></div>" +
        (done ? "<b>✓ +50</b>" : "") + "</div>";
    }).join("");
  }
  function renderCollection() {
    var ts = totalStars();
    $("collectionList").innerHTML = BGS.map(function (bg, i) {
      var unlocked = ts >= WORLD_STARS[i], sel = S.world === i;
      return '<div class="row-item' + (unlocked ? "" : " locked-row") + '"><img class="thumb" src="' + MEDIA + bg +
        '" alt=""><div class="grow"><b>' + T.theme_names[i] + "</b><br><small>" +
        (unlocked ? "" : fmt(T.theme_unlock, WORLD_STARS[i])) + '</small></div>' +
        '<button data-world="' + i + '"' + (unlocked ? "" : " disabled") + ">" + (sel ? T.selected : T.select) + "</button></div>";
    }).join("");
    document.querySelectorAll("[data-world]").forEach(function (b) {
      b.onclick = function () {
        S.world = +b.dataset.world; save(); snd("pop");
        setBg(0); renderCollection();
      };
    });
  }

  // onboarding
  var onbStep = 0;
  function showOnb(step) {
    onbStep = step;
    $("onbTitle").textContent = T.onb_t[step];
    $("onbBody").textContent = T.onb_b[step];
    $("onbImg").src = MEDIA + ["mascot.png","magnifier.png","chest.png"][step];
    document.querySelectorAll(".onb-dots i").forEach(function (d, i) { d.className = i === step ? "on" : ""; });
    $("onbBtn").querySelector("span").textContent = step === 2 ? T.onb_start : T.onb_next;
    showOv("onbOv");
  }

  function toggleFs() {
    var st = $("stage");
    if (document.fullscreenElement) document.exitFullscreen().catch(function(){});
    else if (st.requestFullscreen) st.requestFullscreen().catch(function(){});
  }

  document.addEventListener("DOMContentLoaded", function () {
    document.querySelectorAll("[data-t]").forEach(function (el) {
      if (T[el.dataset.t]) el.textContent = T[el.dataset.t];
    });
    bindGrid(); hud();
    // preload a first puzzle behind menu/splash
    startPuzzle("level", Math.min(S.unlocked, 120));
    showOv(null);
    var splash = $("splash");
    function dismissSplash() {
      if (splash.style.display === "none") return;
      splash.style.display = "none"; startMusic();
      if (!S.seenOnb) showOnb(0); else showOv("menuOv");
    }
    splash.addEventListener("click", dismissSplash);
    setTimeout(dismissSplash, 1900);

    $("playBtn").onclick = function () { snd("pop"); startMusic(); startPuzzle("level", Math.min(S.unlocked, 120)); };
    $("dailyBtn").onclick = function () { snd("click"); startPuzzle("daily", 0, todayStr()); };
    $("zenBtn").onclick = function () { snd("click"); startPuzzle("zen", 0); };
    $("levelsBtn").onclick = function () { snd("click"); renderLevels(); showOv("levelsOv"); };
    $("archiveBtn").onclick = function () { snd("click"); renderArchive(); showOv("archiveOv"); };
    $("giftsBtn").onclick = function () { snd("click"); renderGifts(); showOv("giftsOv"); };
    $("achvBtn").onclick = function () { snd("click"); renderAchv(); showOv("achvOv"); };
    $("collectionBtn").onclick = function () { snd("click"); renderCollection(); showOv("collectionOv"); };
    $("howBtn").onclick = function () { snd("click"); showOv("howOv"); };
    $("fsBtn").onclick = toggleFs; $("fsBtn2").onclick = toggleFs;
    $("menuBtn").onclick = function () { snd("click"); showOv("menuOv"); };
    $("hintBtn").onclick = useHint;
    $("revealBtn").onclick = useReveal;
    $("restartBtn").onclick = function () {
      snd("click");
      if (mode === "daily") startPuzzle("daily", 0, dailyDate);
      else if (mode === "zen") startPuzzle("zen", 0);
      else startPuzzle("level", level);
    };
    $("soundBtn").onclick = function () {
      S.sound = !S.sound; save(); hud();
      if (!S.sound && sounds.music) sounds.music.pause();
      else if (S.sound) { musicStarted = false; startMusic(); }
    };
    $("claimBtn").onclick = function () {
      if (S.lastGift === todayStr()) return;
      var yesterday = todayStr(new Date(Date.now() - 86400000));
      S.streak = S.lastGift === yesterday ? S.streak + 1 : 1;
      S.lastGift = todayStr();
      S.coins += GIFT_AMOUNTS[(S.streak - 1) % 7];
      snd("gift"); confetti(); checkAchv(); save(); renderGifts(); hud();
    };
    $("chestBtn").onclick = function () {
      if (!chestReady()) return;
      S.chests++; S.coins += 150; snd("chest"); confetti(); save(); renderGifts(); hud();
    };
    $("onbBtn").onclick = function () {
      snd("pop");
      if (onbStep < 2) showOnb(onbStep + 1);
      else { S.seenOnb = true; save(); showOv("menuOv"); }
    };
    $("nextBtn").onclick = function () {
      snd("pop");
      if (mode === "zen") startPuzzle("zen", 0);
      else if (mode === "daily") showOv("menuOv");
      else startPuzzle("level", Math.min(120, level + 1));
    };
    $("retryBtn").onclick = function () {
      snd("click");
      if (mode === "daily") startPuzzle("daily", 0, dailyDate);
      else if (mode === "zen") startPuzzle("zen", 0);
      else startPuzzle("level", level);
    };
    $("endMenuBtn").onclick = function () { snd("click"); showOv("menuOv"); };
    document.querySelectorAll(".close-ov").forEach(function (b) {
      b.onclick = function () { snd("click"); showOv("menuOv"); };
    });
    hud();
  });
})();

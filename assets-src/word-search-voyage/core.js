/* Word Search Voyage core logic — pure, testable in Node and browser. */
(function (root) {
  "use strict";
  function mulberry(seed) {
    let a = seed >>> 0;
    return function () {
      a |= 0; a = (a + 0x6D2B79F5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  function hashStr(s) {
    let h = 2166136261;
    for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
    return h >>> 0;
  }
  function normalize(w) {
    return w.normalize("NFD").replace(/[\u0300-\u036f\u064b-\u065f\u0670]/g, "")
      .replace(/ı/g, "I").toUpperCase().replace(/[^A-Z\u0600-\u06FF]/g, "");
  }
  const ALPHABETS = {
    en: "ABCDEFGHIJKLMNOPQRSTUVWXYZ", fr: "ABCDEFGHIJKLMNOPQRSTUVWXYZ",
    es: "ABCDEFGHIJKLMNOPQRSTUVWXYZ", pt: "ABCDEFGHIJKLMNOPQRSTUVWXYZ",
    ar: "ابتثجحخدذرزسشصضطظعغفقكلمنهوية"
  };
  const DIRS_ALL = [[1,0],[0,1],[1,1],[1,-1],[-1,0],[0,-1],[-1,-1],[-1,1]];
  // level 1..120 -> config. 6 chapters of 20.
  function levelConfig(level) {
    const t = (level - 1) / 119; // 0..1
    const size = level <= 10 ? 8 : level <= 30 ? 9 : level <= 55 ? 10 : level <= 85 ? 11 : 12;
    const words = Math.min(12, 6 + Math.floor(t * 7));
    const dirCount = level <= 15 ? 2 : level <= 40 ? 4 : level <= 75 ? 6 : 8;
    const chapter = Math.floor((level - 1) / 20); // 0..5
    const themeIdx = (level - 1) % 12;
    return { size, words, dirCount, chapter, themeIdx };
  }
  function shuffle(arr, rnd) {
    const a = arr.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(rnd() * (i + 1)); const t = a[i]; a[i] = a[j]; a[j] = t;
    }
    return a;
  }
  // Generate a puzzle. bank = {theme: [words]}, themes = [themeKeys]
  function generate(seed, lang, bank, themes, cfg) {
    const rnd = mulberry(seed);
    const theme = themes[cfg.themeIdx % themes.length];
    const pool = shuffle(bank[theme].map(w => ({ display: w, norm: normalize(w) }))
      .filter(w => w.norm.length >= 3 && w.norm.length <= cfg.size), rnd);
    // prefer longer words later: sort selected by length desc for placement
    const chosen = pool.slice(0, cfg.words).sort((a, b) => b.norm.length - a.norm.length);
    const dirs = DIRS_ALL.slice(0, cfg.dirCount);
    for (let attempt = 0; attempt < 60; attempt++) {
      const grid = Array.from({ length: cfg.size }, () => Array(cfg.size).fill(null));
      const placed = [];
      let ok = true;
      for (const w of chosen) {
        let done = false;
        for (let tries = 0; tries < 300 && !done; tries++) {
          const d = dirs[Math.floor(rnd() * dirs.length)];
          const x = Math.floor(rnd() * cfg.size), y = Math.floor(rnd() * cfg.size);
          const ex = x + d[0] * (w.norm.length - 1), ey = y + d[1] * (w.norm.length - 1);
          if (ex < 0 || ey < 0 || ex >= cfg.size || ey >= cfg.size) continue;
          let fits = true;
          for (let i = 0; i < w.norm.length; i++) {
            const c = grid[y + d[1] * i][x + d[0] * i];
            if (c && c !== w.norm[i]) { fits = false; break; }
          }
          if (!fits) continue;
          const cells = [];
          for (let i = 0; i < w.norm.length; i++) {
            const cx = x + d[0] * i, cy = y + d[1] * i;
            grid[cy][cx] = w.norm[i]; cells.push([cx, cy]);
          }
          placed.push({ display: w.display, norm: w.norm, cells });
          done = true;
        }
        if (!done) { ok = false; break; }
      }
      if (!ok) continue;
      // filler: letters from chosen words (70%) + alphabet (30%) for camouflage
      const letters = chosen.map(w => w.norm).join("");
      const alpha = ALPHABETS[lang] || ALPHABETS.en;
      for (let y = 0; y < cfg.size; y++) for (let x = 0; x < cfg.size; x++) {
        if (!grid[y][x]) {
          grid[y][x] = rnd() < 0.7
            ? letters[Math.floor(rnd() * letters.length)]
            : alpha[Math.floor(rnd() * alpha.length)];
        }
      }
      return { theme, size: cfg.size, grid, words: placed };
    }
    return null;
  }
  function levelSeed(lang, level) { return hashStr("wsv-" + lang + "-level-" + level); }
  function dailySeed(lang, dateStr) { return hashStr("wsv-" + lang + "-daily-" + dateStr); }
  function dailyConfig(dateStr) {
    const h = hashStr("wsv-daily-cfg-" + dateStr);
    return { size: 11, words: 10, dirCount: 6, chapter: h % 6, themeIdx: h % 12 };
  }
  // check a selection (array of [x,y]) against placed words; returns word or null
  function matchSelection(words, cells) {
    if (!cells.length) return null;
    const key = cells.map(c => c[0] + "," + c[1]).join(";");
    const rev = cells.slice().reverse().map(c => c[0] + "," + c[1]).join(";");
    for (const w of words) {
      const wk = w.cells.map(c => c[0] + "," + c[1]).join(";");
      if (wk === key || wk === rev) return w;
    }
    return null;
  }
  // cells on a straight line between a and b (8 directions), or null
  function lineCells(a, b) {
    const dx = b[0] - a[0], dy = b[1] - a[1];
    if (dx === 0 && dy === 0) return [a];
    if (!(dx === 0 || dy === 0 || Math.abs(dx) === Math.abs(dy))) return null;
    const steps = Math.max(Math.abs(dx), Math.abs(dy));
    const sx = Math.sign(dx), sy = Math.sign(dy);
    const out = [];
    for (let i = 0; i <= steps; i++) out.push([a[0] + sx * i, a[1] + sy * i]);
    return out;
  }
  function starsFor(seconds, hints, wordCount) {
    const par = wordCount * 22;
    if (hints === 0 && seconds <= par) return 3;
    if (hints <= 2 && seconds <= par * 2.2) return 2;
    return 1;
  }
  const api = { mulberry, hashStr, normalize, levelConfig, generate, levelSeed,
    dailySeed, dailyConfig, matchSelection, lineCells, starsFor, DIRS_ALL };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  root.WSVCore = api;
})(typeof window !== "undefined" ? window : globalThis);

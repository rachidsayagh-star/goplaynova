// Logic tests: node src/test.js  (banks exported via python -> JSON on stdin? simpler: require data dump)
const fs = require("fs"), path = require("path");
const C = require(path.join(__dirname, "core.js"));
const dump = JSON.parse(fs.readFileSync(path.join(__dirname, "banks.json"), "utf8"));
const BANKS = dump.banks, THEMES = dump.themes;
let pass = 0, fail = 0;
function ok(cond, label) { if (cond) pass++; else { fail++; console.log("FAIL", label); } }

// banks sanity
for (const lang of Object.keys(BANKS)) {
  for (const th of THEMES) {
    const words = BANKS[lang][th];
    ok(words.length === 14, `${lang}/${th} count`);
    const norms = words.map(w => C.normalize(w));
    ok(new Set(norms).size === norms.length, `${lang}/${th} dupes`);
    ok(norms.every(w => w.length >= 3 && w.length <= 12), `${lang}/${th} lengths ${norms}`);
    ok(norms.filter(w => w.length <= 8).length >= 8, `${lang}/${th} short words`);
  }
}
// all 120 levels x 5 langs generate + solvable + cells spell word
for (const lang of Object.keys(BANKS)) {
  for (let lv = 1; lv <= 120; lv++) {
    const cfg = C.levelConfig(lv);
    const p = C.generate(C.levelSeed(lang, lv), lang, BANKS[lang], THEMES, cfg);
    ok(!!p, `${lang} lv${lv} generated`);
    if (!p) continue;
    ok(p.words.length === cfg.words, `${lang} lv${lv} wordcount`);
    ok(p.grid.length === cfg.size && p.grid.every(r => r.length === cfg.size && r.every(c => c)), `${lang} lv${lv} grid full`);
    for (const w of p.words) {
      const spelled = w.cells.map(c => p.grid[c[1]][c[0]]).join("");
      ok(spelled === w.norm, `${lang} lv${lv} spells ${w.norm}`);
      ok(C.matchSelection(p.words, w.cells) === w, `${lang} lv${lv} match ${w.norm}`);
      ok(C.matchSelection(p.words, w.cells.slice().reverse()) === w, `${lang} lv${lv} match-rev ${w.norm}`);
      const cells = C.lineCells(w.cells[0], w.cells[w.cells.length - 1]);
      ok(JSON.stringify(cells) === JSON.stringify(w.cells), `${lang} lv${lv} line ${w.norm}`);
    }
    // determinism
    const p2 = C.generate(C.levelSeed(lang, lv), lang, BANKS[lang], THEMES, cfg);
    ok(JSON.stringify(p2.grid) === JSON.stringify(p.grid), `${lang} lv${lv} deterministic`);
  }
}
// daily: 365 days x 5 langs
for (const lang of Object.keys(BANKS)) {
  for (let i = 0; i < 365; i++) {
    const d = new Date(2026, 0, 1 + i);
    const ds = d.toISOString().slice(0, 10);
    const cfg = C.dailyConfig(ds);
    const p = C.generate(C.dailySeed(lang, ds), lang, BANKS[lang], THEMES, cfg);
    ok(!!p && p.words.length === 10, `${lang} daily ${ds}`);
    if (p) for (const w of p.words)
      ok(w.cells.map(c => p.grid[c[1]][c[0]]).join("") === w.norm, `${lang} daily ${ds} ${w.norm}`);
  }
}
// zen configs random seeds
for (let i = 0; i < 200; i++) {
  const cfg = { size: 10, words: 8, dirCount: 6, chapter: i % 6, themeIdx: i % 12 };
  const lang = ["en","ar","fr","es","pt"][i % 5];
  const p = C.generate(1000 + i * 37, lang, BANKS[lang], THEMES, cfg);
  ok(!!p && p.words.length === 8, `zen ${i}`);
}
// units
ok(C.normalize("Pêche") === "PECHE", "normalize fr");
ok(C.normalize("أسد") === "اسد", "normalize ar hamza");
ok(C.normalize("لؤلؤ") === "لولو", "normalize ar waw hamza");
ok(C.lineCells([0,0],[2,1]) === null, "line invalid");
ok(C.starsFor(60, 0, 8) === 3, "stars 3");
ok(C.starsFor(600, 5, 8) === 1, "stars 1");
ok(C.levelConfig(1).size === 8 && C.levelConfig(120).size === 12, "sizes");
ok(C.levelConfig(120).words === 12, "words max");
console.log(`PASS ${pass} FAIL ${fail}`);
process.exit(fail ? 1 : 0);

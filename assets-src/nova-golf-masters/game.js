/* Nova Golf Masters — game UI (original). Core physics in NG (core.js). */
const NGM = (() => {
"use strict";
const T = window.NGM_T, MEDIA = window.NGM_MEDIA, AUDIO = window.NGM_AUDIO;
const $ = id => document.getElementById(id);
const fmt = (s, o) => s.replace(/\{(\w)\}/g, (m, k) => o[k] != null ? o[k] : m);
const COURSE_STARS = [0, 8, 20, 36, 56, 80];
const BALL_STARS = [0, 10, 25, 45, 70, 100, 140];
const CLUBSET_STARS = [0, 30, 80, 140];
const CLUB_IMGS = ["club-driver", "club-iron", "club-wedge", "club-putter"];
let save;
try { save = JSON.parse(localStorage.getItem("ngmSaveV1")) || null; } catch (e) { save = null; }
if (!save) save = { coins: 120, holes: {}, best: {}, ball: 0, clubSet: 0, daily: {}, streak: 0,
  lastGift: "", chests: 0, sound: true, onboarded: false, stats: { birdies: 0, cups: [], dailyCount: 0, waterFinish: 0, holesDone: 0 } };
function persist(){ try { localStorage.setItem("ngmSaveV1", JSON.stringify(save)); } catch (e) {} }
function totalStars(){ return Object.values(save.holes).reduce((a, b) => a + b, 0); }
function todayStr(d){ d = d || new Date(); return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0"); }

/* ---------- audio ---------- */
const sounds = {}; let musicEl = null;
function snd(name){ if (!save.sound) return;
  if (!sounds[name]){ sounds[name] = new Audio(AUDIO + name + ".mp3"); sounds[name].volume = 0.8; }
  try { sounds[name].currentTime = 0; const p = sounds[name].play(); if (p) p.catch(() => {}); } catch (e) {} }
function music(on){ if (!musicEl){ musicEl = new Audio(AUDIO + "music.mp3"); musicEl.loop = true; musicEl.volume = 0.35; }
  if (on && save.sound){ musicEl.play().catch(() => {}); } else musicEl.pause(); }

/* ---------- images ---------- */
const IMG = {};
const IMG_NAMES = ["mascot","flag","sand","water","tree","pine","rock","windmill","cart","green","trophy","chest","star","coin","slope",
  "icon-play","icon-calendar","icon-medal","icon-target","icon-wind","icon-spin","icon-gift","icon-lock","icon-map"]
  .concat([0,1,2,3,4,5,6].map(i => "ball-" + i)).concat(CLUB_IMGS)
  .concat([0,1,2,3,4,5].map(i => "course-" + i));
IMG_NAMES.forEach(n => { const im = new Image(); im.src = MEDIA + n + (n.startsWith("course-") ? ".webp" : ".png"); IMG[n] = im; });
function img(n, cls){ return '<img class="' + (cls || "") + '" src="' + MEDIA + n + (n.startsWith("course-") ? ".webp" : ".png") + '" alt="">'; }

/* ---------- state ---------- */
let mode = "menu";           // menu | game
let hole = null, ballPos = null, strokes = 0, club = 0, spin = 0;
let aiming = null, anim = null, isDaily = false, shotStart = null, hadWater = false;
let raf = null, lastTs = 0;
const cv = $("cv"), ctx = cv.getContext("2d");

function suggestClub(){
  if (!hole || !ballPos) return 0;
  const d = Math.hypot(hole.hole.x - ballPos.x, hole.hole.y - ballPos.y);
  const surf = NG.surfaceAt(hole, ballPos.x, ballPos.y);
  if (surf === "green" || d < 120) return 3;
  if (surf === "sand" || d < 250) return 2;
  if (d < 440) return 1;
  return 0;
}
function nextHolePos(){
  for (let c = 0; c < 6; c++){ if (totalStars() < COURSE_STARS[c]) break;
    for (let h = 0; h < 10; h++) if (!save.holes[c + "-" + h]) return { c, h }; }
  return { c: 0, h: 0 };
}
function refreshHud(){
  $("capCoins").innerHTML = img("coin") + save.coins;
  $("capStars").innerHTML = img("star") + totalStars() + "/180";
  $("capStreak").innerHTML = img("icon-gift") + save.streak;
  $("btnSound").textContent = save.sound ? "🔊" : "🔇";
  const nx = nextHolePos();
  $("btnContinue").innerHTML = img("icon-play") + (save.stats.holesDone
    ? fmt(T.continueHole, { n: nx.c * 10 + nx.h + 1 }) : T.play);
  $("btnDaily").innerHTML = img("icon-target") + T.daily + (save.daily[todayStr()] ? " ✓" : "");
  $("btnGift").innerHTML = img("icon-gift") + T.gift + (save.lastGift === todayStr() ? " ✓" : "");
  const chestReady = Math.floor(totalStars() / 30) > save.chests;
  $("btnChest").innerHTML = img("chest") + T.chest + (chestReady ? " !" : "");
  $("menuSub").textContent = T.sub;
}
function note(s){ $("hudNote").textContent = s || ""; }

/* ---------- panels ---------- */
function showPanel(html){ $("panelBody").innerHTML = html; $("panel").style.display = "flex"; }
function hidePanel(){ $("panel").style.display = "none"; }
function panelBtn(label, fn, ghost){ return '<button class="big-btn' + (ghost ? " ghost" : "") + '" onclick="NGM.' + fn + '">' + label + "</button>"; }
function confetti(){
  const stage = $("stage"); const names = ["star", "coin", "ball-" + save.ball, "icon-medal"];
  for (let i = 0; i < 26; i++){ const el = document.createElement("img");
    el.src = MEDIA + names[i % names.length] + ".png"; el.className = "confetti";
    el.style.left = (Math.random() * 92) + "%"; el.style.width = (18 + Math.random() * 22) + "px";
    el.style.animationDelay = (Math.random() * 0.7) + "s"; stage.appendChild(el);
    setTimeout(() => el.remove(), 4200); }
}

/* ---------- game flow ---------- */
function startHole(c, h, daily){
  isDaily = !!daily;
  hole = daily ? NG.dailyHole(todayStr()) : NG.makeHole(c, h);
  ballPos = { x: hole.tee.x, y: hole.tee.y };
  strokes = 0; spin = 0; aiming = null; anim = null; hadWater = false;
  club = suggestClub();
  mode = "game";
  $("menu").style.display = "none"; $("gameView").style.display = "flex"; hidePanel();
  buildClubRow(); updateGameHud();
  $("selInfo").textContent = T.aimHint;
  note(T.courseNames[hole.course] + " · " + fmt(T.holeOf, { a: hole.holeIdx + 1, b: 10 }));
  snd("click"); music(true);
  if (!raf){ lastTs = performance.now(); raf = requestAnimationFrame(loop); }
}
function updateGameHud(){
  if (!hole) return;
  $("capHole").textContent = fmt(T.hole, { n: hole.course * 10 + hole.holeIdx + 1 });
  $("capPar").textContent = fmt(T.par, { n: hole.par });
  $("capStrokes").textContent = fmt(T.strokes, { n: strokes }) + "/" + hole.maxStrokes;
  const arrows = ["→","↘","↓","↙","←","↖","↑","↗"];
  const ai = ((Math.round(hole.wind.ang / (Math.PI / 4)) % 8) + 8) % 8;
  $("capWind").innerHTML = img("icon-wind") + (hole.wind.str < 0.4 ? T.calm : arrows[ai] + " " + hole.wind.str.toFixed(1));
}
function buildClubRow(){
  let html = '<button class="spin-btn" onclick="NGM.spinBy(-1)" aria-label="spin left">◀<small>' + T.spin + " " + spin + "</small></button>";
  CLUB_IMGS.forEach((ci, i) => {
    html += '<button class="club-btn' + (i === club ? " sel" : "") + '" onclick="NGM.setClub(' + i + ')">' +
      img(ci) + "<span>" + T.clubs[i] + "</span></button>";
  });
  html += '<button class="spin-btn" onclick="NGM.spinBy(1)" aria-label="spin right">▶<small>' + T.spin + " " + spin + "</small></button>";
  $("clubRow").innerHTML = html;
}
function shoot(angle, power){
  shotStart = { x: ballPos.x, y: ballPos.y };
  strokes++; updateGameHud();
  snd(club === 3 ? "putt" : "swing"); setTimeout(() => snd("hit"), 90);
  const boost = 1 + save.clubSet * 0.02;
  const r = NG.simulateShot(hole, ballPos, angle, Math.min(1, power * boost), club, spin,
    performance.now() / 1000, { path: true });
  anim = { path: r.path, result: r, t: 0, dur: Math.max(0.45, r.path.length / 30 / 1.5) };
  aiming = null; $("powerWrap").style.display = "none";
}
function finishShot(r){
  anim = null;
  if (r.water){
    snd("splash"); hadWater = true; strokes++;
    ballPos = { x: shotStart.x, y: shotStart.y };
    $("selInfo").textContent = T.waterPenalty;
    updateGameHud();
    if (strokes >= hole.maxStrokes) return failHole();
    club = suggestClub(); buildClubRow(); return;
  }
  ballPos = { x: r.x, y: r.y };
  if (r.surface === "sand") snd("sand");
  if (r.holed) return winHole();
  if (strokes >= hole.maxStrokes) return failHole();
  club = suggestClub(); buildClubRow(); updateGameHud();
  $("selInfo").textContent = T.aimHint;
}
function winHole(){
  snd("cup"); setTimeout(() => snd("win"), 350); confetti();
  const diff = strokes - hole.par;
  const name = T.score[NG.scoreName(diff)];
  const stars = NG.starsFor(strokes, hole.par);
  const coins = 20 + stars * 15 + Math.max(0, -diff) * 20;
  save.coins += coins; save.stats.holesDone++;
  if (diff <= -1) save.stats.birdies++;
  if (hadWater) save.stats.waterFinish++;
  let cupHtml = "";
  if (isDaily){
    if (!save.daily[todayStr()]){ save.daily[todayStr()] = strokes; save.stats.dailyCount++; }
  } else {
    const key = hole.course + "-" + hole.holeIdx;
    if (!save.holes[key] || stars > save.holes[key]) save.holes[key] = stars;
    if (!save.best[key] || strokes < save.best[key]) save.best[key] = strokes;
    const courseDone = [0,1,2,3,4,5,6,7,8,9].every(h => save.best[hole.course + "-" + h]);
    if (courseDone && !save.stats.cups.includes(hole.course)){
      save.stats.cups.push(hole.course);
      const score = [0,1,2,3,4,5,6,7,8,9].reduce((a, h) =>
        a + save.best[hole.course + "-" + h] - NG.PAR_PATTERN[h], 0);
      cupHtml = img("trophy", "mascot-sm") + "<h3>" + T.cupWon + "</h3><p class=\"how-p\">" +
        fmt(T.cupSub, { c: T.courseNames[hole.course], n: (score > 0 ? "+" : "") + score }) + "</p>";
      save.coins += 200;
    }
  }
  persist(); refreshHud();
  const starHtml = [1,2,3].map(i => '<span class="' + (i <= stars ? "" : "dim") + '">★</span>').join("");
  const nextFn = isDaily ? "toMenu()" : (hole.holeIdx < 9 ? "startHole(" + hole.course + "," + (hole.holeIdx + 1) + ")"
    : (hole.course < 5 && totalStars() >= COURSE_STARS[hole.course + 1] ? "startHole(" + (hole.course + 1) + ",0)" : "courses()"));
  showPanel(img("mascot", "mascot-sm") + "<h3>" + name + "</h3>" +
    '<div class="win-stars">' + starHtml + "</div>" +
    '<p class="how-p">' + fmt(T.strokes, { n: strokes }) + " · " + fmt(T.par, { n: hole.par }) +
    " · " + fmt(T.coinsEarned, { n: coins }) + "<br>" + (isDaily ? T.dailyDone : T.winSub) + "</p>" + cupHtml +
    panelBtn(img("icon-play") + T.next, nextFn) +
    panelBtn(T.retry, "retryHole()", true) + panelBtn(T.menuBtn, "toMenu()", true));
}
function failHole(){
  snd("lose");
  showPanel(img("mascot", "mascot-sm") + "<h3>" + T.outOfStrokes + "</h3>" +
    '<p class="how-p">' + T.failSub + "</p>" +
    panelBtn(img("icon-play") + T.retry, "retryHole()") + panelBtn(T.menuBtn, "toMenu()", true));
}

/* ---------- rendering ---------- */
function drawSprite(name, x, y, w, h, rot, alpha){
  const im = IMG[name]; if (!im || !im.complete || !im.naturalWidth) return;
  ctx.save(); ctx.translate(x, y); if (rot) ctx.rotate(rot);
  if (alpha != null) ctx.globalAlpha = alpha;
  ctx.drawImage(im, -w / 2, -h / 2, w, h); ctx.restore();
}
function draw(now){
  if (!hole) return;
  const bg = IMG["course-" + hole.course];
  if (bg && bg.complete && bg.naturalWidth) ctx.drawImage(bg, 0, 0, NG.W, NG.H);
  else { ctx.fillStyle = "#2e7d4f"; ctx.fillRect(0, 0, NG.W, NG.H); }
  // green + slopes + hazards
  drawSprite("green", hole.green.x, hole.green.y, hole.green.rx * 2.15, hole.green.ry * 2.15, hole.green.rot);
  for (const s of hole.slopes) if (!s.green)
    drawSprite("slope", s.x, s.y, 110, 84, Math.atan2(s.dy, s.dx) + Math.PI / 4, 0.92);
  for (const hz of hole.hazards){
    if (hz.type === "sand") drawSprite("sand", hz.x, hz.y, hz.rx * 2.1, hz.ry * 2.1, hz.rot);
    else if (hz.type === "water") drawSprite("water", hz.x, hz.y, hz.rx * 2.1, hz.ry * 2.1, hz.rot);
    else if (hz.type === "tree") drawSprite("tree", hz.x, hz.y, hz.r * 2.5, hz.r * 2.5);
    else if (hz.type === "pine") drawSprite("pine", hz.x, hz.y - 14, hz.r * 2.1, hz.r * 2.9);
    else if (hz.type === "rock") drawSprite("rock", hz.x, hz.y, hz.r * 2.5, hz.r * 2.1);
  }
  const t = now / 1000;
  for (const m of hole.movers){
    if (m.type === "cart"){
      const x = m.x + Math.sin(t * m.speed + m.phase) * m.amp;
      const dir = Math.cos(t * m.speed + m.phase) >= 0 ? 1 : -1;
      ctx.save(); ctx.translate(x, m.y); ctx.scale(dir, 1);
      const im = IMG.cart; if (im.complete) ctx.drawImage(im, -62, -44, 124, 88); ctx.restore();
    } else {
      drawSprite("windmill", m.x, m.y, 118, 118, t * m.speed + m.phase);
    }
  }
  // flag (pole base at cup)
  const fim = IMG.flag;
  if (fim && fim.complete) ctx.drawImage(fim, hole.hole.x - 17, hole.hole.y - 86, 74, 92);
  // aim guide: dotted line of mini ball sprites + club pull-back
  let bx = ballPos.x, by = ballPos.y, bh = 0;
  if (anim){
    const p = Math.min(1, anim.t / anim.dur);
    const idx = p * (anim.path.length - 1), i0 = Math.floor(idx), i1 = Math.min(anim.path.length - 1, i0 + 1);
    const f = idx - i0, a = anim.path[i0], b = anim.path[i1];
    bx = a.x + (b.x - a.x) * f; by = a.y + (b.y - a.y) * f; bh = (a.h || 0) + ((b.h || 0) - (a.h || 0)) * f;
  } else if (aiming && aiming.power > 0.04){
    const len = 60 + aiming.power * 210;
    for (let d = 34; d < len; d += 26){
      const gx = bx + Math.cos(aiming.angle) * d, gy = by + Math.sin(aiming.angle) * d;
      drawSprite("ball-" + save.ball, gx, gy, 13, 13, 0, 0.75 - d / len * 0.45);
    }
    // club beside ball, pulled back with power
    const px = -Math.sin(aiming.angle), py = Math.cos(aiming.angle);
    const pull = 16 + aiming.power * 34;
    drawSprite(CLUB_IMGS[club], bx - Math.cos(aiming.angle) * pull + px * 20,
      by - Math.sin(aiming.angle) * pull + py * 20, 74, 74, aiming.angle + Math.PI * 0.78);
  } else if (!anim){
    const ang = Math.atan2(hole.hole.y - by, hole.hole.x - bx);
    const px = -Math.sin(ang), py = Math.cos(ang);
    drawSprite(CLUB_IMGS[club], bx - Math.cos(ang) * 18 + px * 20, by - Math.sin(ang) * 18 + py * 20,
      74, 74, ang + Math.PI * 0.78);
  }
  // ball shadow + ball (grows with height)
  ctx.save(); ctx.globalAlpha = 0.32 - Math.min(0.2, bh / 500);
  ctx.fillStyle = "#000"; ctx.beginPath();
  ctx.ellipse(bx, by + 8, 13, 6, 0, 0, 6.29); ctx.fill(); ctx.restore();
  const bs = 27 + bh * 0.42;
  drawSprite("ball-" + save.ball, bx, by - bh * 0.55, bs, bs, anim ? now / 140 : 0);
}
function loop(ts){
  const dt = Math.min(0.05, (ts - lastTs) / 1000); lastTs = ts;
  if (mode === "game" && hole){
    // fit canvas backing store to element (keep 540x820 logical, stretch-fill)
    draw(ts);
    if (anim){ anim.t += dt; if (anim.t >= anim.dur) finishShot(anim.result); }
  }
  raf = requestAnimationFrame(loop);
}

/* ---------- input ---------- */
function canvasPos(e){
  const r = cv.getBoundingClientRect();
  return { x: (e.clientX - r.left) / r.width * NG.W, y: (e.clientY - r.top) / r.height * NG.H };
}
let dragStart = null;
cv.addEventListener("pointerdown", e => {
  if (mode !== "game" || anim) return;
  dragStart = canvasPos(e); cv.setPointerCapture(e.pointerId);
});
cv.addEventListener("pointermove", e => {
  if (!dragStart || anim) return;
  const p = canvasPos(e);
  const dx = dragStart.x - p.x, dy = dragStart.y - p.y;   // slingshot: aim opposite drag
  const len = Math.hypot(dx, dy);
  if (len < 12){ aiming = null; $("powerWrap").style.display = "none"; return; }
  aiming = { angle: Math.atan2(dy, dx), power: Math.min(1, len / 250) };
  $("powerWrap").style.display = "block";
  $("powerFill").style.height = Math.round(aiming.power * 100) + "%";
  $("selInfo").textContent = T.clubs[club] + " · " + T.power + " " + Math.round(aiming.power * 100) + "%";
});
cv.addEventListener("pointerup", e => {
  if (!dragStart) return;
  const a = aiming; dragStart = null;
  if (a && a.power >= 0.05 && !anim) shoot(a.angle, a.power);
  else { aiming = null; $("powerWrap").style.display = "none"; $("selInfo").textContent = T.aimHint; }
});
cv.addEventListener("pointercancel", () => { dragStart = null; aiming = null; $("powerWrap").style.display = "none"; });

/* ---------- menu panels ---------- */
function courses(){
  snd("click");
  let html = "<h3>" + T.courses + "</h3>";
  for (let c = 0; c < 6; c++){
    const locked = totalStars() < COURSE_STARS[c];
    const stars = [0,1,2,3,4,5,6,7,8,9].reduce((a, h) => a + (save.holes[c + "-" + h] || 0), 0);
    const done = [0,1,2,3,4,5,6,7,8,9].every(h => save.best[c + "-" + h]);
    const score = done ? [0,1,2,3,4,5,6,7,8,9].reduce((a, h) => a + save.best[c + "-" + h] - NG.PAR_PATTERN[h], 0) : null;
    html += '<button class="col-item" style="width:100%;flex-direction:row;gap:10px;text-align:start" ' +
      (locked ? "disabled" : 'onclick="NGM.holeGrid(' + c + ')"') + ">" +
      img("course-" + c, "scene-thumb") + "<div style=\"flex:1\"><span>" + T.courseNames[c] + "</span><br><small>" +
      (locked ? fmt(T.lockedCourse, { n: COURSE_STARS[c] }) :
        "★ " + stars + "/30 · " + T.tournament + (score != null ? " · " + fmt(T.totalScore, { n: (score > 0 ? "+" : "") + score }) : "")) +
      "</small></div>" + (locked ? img("icon-lock") : done ? img("trophy") : "") + "</button>";
  }
  html += panelBtn(T.menuBtn, "hidePanel()", true);
  showPanel(html);
}
function holeGrid(c){
  snd("click");
  let html = "<h3>" + T.courseNames[c] + "</h3><div class=\"lvl-grid\">";
  for (let h = 0; h < 10; h++){
    const st = save.holes[c + "-" + h] || 0, best = save.best[c + "-" + h];
    html += '<button class="lvl" onclick="NGM.startHole(' + c + "," + h + ')">' + img("course-" + c) +
      "<span>" + (h + 1) + "</span><br><small>" + fmt(T.par, { n: NG.PAR_PATTERN[h] }) +
      (best ? " · " + fmt(T.best, { n: best }) : "") + "</small><br><small>" +
      "★".repeat(st) + "☆".repeat(3 - st) + "</small></button>";
  }
  html += "</div>" + panelBtn(T.courses, "courses()", true);
  showPanel(html);
}
function calendar(){
  snd("click");
  const now = new Date(), y = now.getFullYear(), m = now.getMonth();
  const days = new Date(y, m + 1, 0).getDate();
  let html = "<h3>" + T.calendar + "</h3><p class=\"how-p\">" + T.calendarSub + "</p><div class=\"cal-grid\">";
  for (let d = 1; d <= days; d++){
    const ds = y + "-" + String(m + 1).padStart(2, "0") + "-" + String(d).padStart(2, "0");
    const done = save.daily[ds], isToday = d === now.getDate();
    html += '<button class="cal' + (done ? " done" : "") + (isToday ? " today" : "") + '"' +
      (isToday ? ' onclick="NGM.daily()"' : " disabled") + ">" + d + (done ? " ★" : "") + "</button>";
  }
  html += "</div>" + panelBtn(img("icon-target") + T.playDaily, "daily()") + panelBtn(T.menuBtn, "hidePanel()", true);
  showPanel(html);
}
function collection(){
  snd("click");
  let html = "<h3>" + T.collection + "</h3><h4>" + T.ballsH + "</h4><div class=\"col-row\">";
  for (let i = 0; i < 7; i++){
    const locked = totalStars() < BALL_STARS[i];
    html += '<button class="col-item' + (save.ball === i ? " sel" : "") + '"' +
      (locked ? " disabled" : ' onclick="NGM.setBall(' + i + ')"') + ">" + img("ball-" + i) +
      "<span>" + T.ballNames[i] + "</span><small>" +
      (locked ? fmt(T.unlockStars, { n: BALL_STARS[i] }) : save.ball === i ? T.selected : "") + "</small></button>";
  }
  html += "</div><h4>" + T.clubsH + "</h4><div class=\"col-row\">";
  for (let i = 0; i < 4; i++){
    const locked = totalStars() < CLUBSET_STARS[i];
    html += '<button class="col-item' + (save.clubSet === i ? " sel" : "") + '"' +
      (locked ? " disabled" : ' onclick="NGM.setClubSet(' + i + ')"') + ">" + img(CLUB_IMGS[i]) +
      "<span>" + T.clubSets[i] + "</span><small>" +
      (locked ? fmt(T.unlockStars, { n: CLUBSET_STARS[i] }) : save.clubSet === i ? T.selected : "+" + i * 2 + "%") + "</small></button>";
  }
  html += "</div>" + panelBtn(T.menuBtn, "hidePanel()", true);
  showPanel(html);
}
function achievements(){
  snd("click");
  const un = [save.stats.holesDone >= 1, save.stats.birdies >= 5, totalStars() >= COURSE_STARS[1],
    save.stats.cups.length >= 1, save.stats.dailyCount >= 5, totalStars() >= 60,
    save.stats.waterFinish >= 1, save.stats.cups.includes(5)];
  let html = "<h3>" + T.achievements + "</h3>";
  T.ach.forEach((a, i) => {
    html += '<div class="ach' + (un[i] ? " un" : "") + '">' + img("icon-medal") +
      "<div><b>" + a[0] + "</b><small>" + a[1] + "</small></div><span>" + (un[i] ? "★" : "☆") + "</span></div>";
  });
  html += panelBtn(T.menuBtn, "hidePanel()", true);
  showPanel(html);
}
function howto(){
  snd("click");
  let html = img("mascot", "mascot-sm") + "<h3>" + T.howto + "</h3>" +
    T.onb.map(p => '<p class="how-p">' + p + "</p>").join("");
  CLUB_IMGS.forEach((ci, i) => {
    html += '<div class="ach un">' + img(ci) + "<div><b>" + T.clubs[i] + "</b><small>" + T.clubDesc[i] + "</small></div></div>";
  });
  html += panelBtn(T.start, "hidePanel()");
  showPanel(html);
}
function claimGift(){
  const today = todayStr();
  if (save.lastGift === today){ note(T.gift + " ✓"); return; }
  const yest = todayStr(new Date(Date.now() - 864e5));
  save.streak = save.lastGift === yest ? save.streak + 1 : 1;
  save.lastGift = today;
  const coins = 40 + Math.min(6, save.streak - 1) * 20;
  save.coins += coins; persist(); refreshHud(); snd("gift"); confetti();
  showPanel(img("icon-gift", "mascot-sm") + "<h3>" + T.gift + "</h3>" +
    '<p class="how-p">' + T.giftSub + "<br>" + fmt(T.streak, { n: save.streak }) + " · " +
    fmt(T.coinsEarned, { n: coins }) + "</p>" + panelBtn(T.claim, "hidePanel()"));
}
function claimChest(){
  if (Math.floor(totalStars() / 30) <= save.chests){ note(T.chest + " · ★ " + totalStars() + "/30"); return; }
  save.chests++; const coins = 150; save.coins += coins;
  persist(); refreshHud(); snd("chest"); confetti();
  showPanel(img("chest", "mascot-sm") + "<h3>" + T.chest + "</h3>" +
    '<p class="how-p">' + T.chestSub + "<br>" + fmt(T.coinsEarned, { n: coins }) + "</p>" +
    panelBtn(T.claim, "hidePanel()"));
}

/* ---------- public ---------- */
const api = {
  startHole, courses, holeGrid, calendar, collection, achievements, howto, claimGift, claimChest, hidePanel,
  continuePlay(){ const nx = nextHolePos(); fullscreen(); startHole(nx.c, nx.h); },
  daily(){ fullscreen(); startHole(0, 0, true); },
  retryHole(){ startHole(hole.course, hole.holeIdx, isDaily); },
  setClub(i){ club = i; snd("click"); buildClubRow(); $("selInfo").textContent = T.clubs[i] + " — " + T.clubDesc[i]; },
  spinBy(d){ spin = Math.max(-2, Math.min(2, spin + d)); snd("click"); buildClubRow(); },
  setBall(i){ save.ball = i; persist(); snd("coin"); collection(); },
  setClubSet(i){ save.clubSet = i; persist(); snd("coin"); collection(); },
  pauseGame(){ snd("click");
    showPanel("<h3>" + T.courseNames[hole.course] + " · " + fmt(T.hole, { n: hole.course * 10 + hole.holeIdx + 1 }) + "</h3>" +
      panelBtn(img("icon-play") + T.play, "hidePanel()") +
      panelBtn(T.restart, "retryHole()", true) +
      panelBtn(T.howto, "howto()", true) +
      panelBtn(T.quit, "toMenu()", true));
  },
  toMenu(){ mode = "menu"; anim = null; hidePanel();
    $("gameView").style.display = "none"; $("menu").style.display = "flex";
    refreshHud(); note(""); },
  toggleSound(){ save.sound = !save.sound; persist(); refreshHud(); music(save.sound); if (save.sound) snd("click"); },
  fullscreen, startOnboard(){ save.onboarded = true; persist(); $("onboard").style.display = "none"; snd("click"); },
  _state: () => ({ mode, hole, ballPos, strokes, club, spin, save }),
};
function fullscreen(){
  const st = $("stage");
  if (document.fullscreenElement) return;
  if (st.requestFullscreen) st.requestFullscreen().catch(() => {});
}
/* ---------- init ---------- */
refreshHud();
const qa = new URLSearchParams(location.search).get("qa");
setTimeout(() => { $("splash").classList.add("hide");
  if (!save.onboarded && !qa) $("onboard").style.display = "flex"; }, qa ? 60 : 1650);
$("splash").addEventListener("click", () => { $("splash").classList.add("hide");
  if (!save.onboarded && !qa) $("onboard").style.display = "flex"; });
if (qa === "game"){ const c = +(new URLSearchParams(location.search).get("c") || 3);
  const h = +(new URLSearchParams(location.search).get("h") || 4);
  save.onboarded = true; startHole(c, h); }
if (qa === "aim"){ save.onboarded = true; startHole(2, 4);
  setTimeout(() => { aiming = { angle: -Math.PI / 2 + 0.18, power: 0.62 };
    $("powerWrap").style.display = "block"; $("powerFill").style.height = "62%"; }, 900); }
if (qa === "win"){ save.onboarded = true; startHole(0, 0);
  setTimeout(() => { strokes = 2; ballPos = { x: hole.hole.x, y: hole.hole.y }; winHole(); }, 900); }
document.addEventListener("pointerdown", () => music(true), { once: true });
return api;
})();

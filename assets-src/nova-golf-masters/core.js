/* Nova Golf Masters — core physics & hole generation (original, no DOM).
   Shared by the game page and the Node logic/bot test suite. */
const NG = (() => {
"use strict";
const W = 540, H = 820, BALL_R = 11;
function mulberry32(seed){ let a = seed >>> 0; return function(){ a |= 0; a = a + 0x6D2B79F5 | 0;
  let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
  return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
function hashStr(s){ let h = 2166136261; for (let i=0;i<s.length;i++){ h ^= s.charCodeAt(i); h = Math.imul(h,16777619); } return h >>> 0; }

const CLUBS = [
  { id:"driver", maxSpeed:880, loft:0.58, rollKeep:0.62, spinPow:1.0 },
  { id:"iron",   maxSpeed:700, loft:0.46, rollKeep:0.58, spinPow:1.0 },
  { id:"wedge",  maxSpeed:520, loft:0.72, rollKeep:0.34, spinPow:1.25 },
  { id:"putter", maxSpeed:325, loft:0.0,  rollKeep:1.0,  spinPow:0.35 },
];
const PAR_PATTERN = [3,4,4,3,5,4,3,4,5,4];
const COURSE_COUNT = 6, HOLES_PER_COURSE = 10;

function fairwayCenterX(course, y){ return W/2 + 34 * Math.sin(y / H * 2.3 + course * 1.7); }

function makeHole(course, holeIdx, seedOverride){
  const seed = seedOverride != null ? seedOverride : hashStr("ngm-" + course + "-" + holeIdx);
  const rnd = mulberry32(seed);
  const d = course * 10 + holeIdx;               // difficulty 0..59
  const par = PAR_PATTERN[holeIdx % 10];
  const teeY = 700 + rnd() * 34;
  const dist = par === 3 ? 440 + rnd() * 70 : par === 4 ? 545 + rnd() * 65 : 625 + rnd() * 45;
  const holeY = Math.max(122, teeY - dist);
  const tee = { x: fairwayCenterX(course, teeY) + (rnd() - 0.5) * 110, y: teeY };
  const hole = { x: fairwayCenterX(course, holeY) + (rnd() - 0.5) * 120, y: holeY };
  hole.x = Math.max(120, Math.min(W - 120, hole.x));
  tee.x = Math.max(110, Math.min(W - 110, tee.x));
  const green = { x: hole.x, y: hole.y, rx: 94, ry: 68, rot: (rnd() - 0.5) * 0.7 };
  // wind: grows with course; calm on the first holes
  const windStr = d < 3 ? rnd() * 0.6 : Math.min(3.2, 0.5 + course * 0.42 + rnd() * 1.1);
  const windAng = rnd() * Math.PI * 2;
  const wind = { x: Math.cos(windAng) * windStr, y: Math.sin(windAng) * windStr, str: windStr, ang: windAng };
  const hazards = [];
  const placed = [];
  function spot(minY, maxY, edgeBias){
    for (let tries = 0; tries < 40; tries++){
      const y = minY + rnd() * (maxY - minY);
      const off = (rnd() - 0.5) * 2 * (edgeBias ? 95 + rnd() * 70 : 105);
      const x = Math.max(56, Math.min(W - 56, fairwayCenterX(course, y) + off));
      if (Math.hypot(x - tee.x, y - tee.y) < 105) continue;
      if (Math.hypot(x - hole.x, y - hole.y) < 118) continue;
      if (placed.some(p => Math.hypot(x - p.x, y - p.y) < 122)) continue;
      placed.push({x, y}); return {x, y};
    }
    return null;
  }
  const midMin = holeY + 90, midMax = teeY - 110;
  const nSand = 1 + (d >= 8 ? 1 : 0) + (d >= 34 ? 1 : 0);
  for (let i = 0; i < nSand; i++){ const s = spot(midMin, midMax, i > 0);
    if (s) hazards.push({ type:"sand", x:s.x, y:s.y, rx:52 + rnd()*26, ry:36 + rnd()*18, rot:(rnd()-0.5)*1.2 }); }
  // greenside bunker from course 2
  if (course >= 1){ const gx = hole.x + (rnd() < 0.5 ? -1 : 1) * (105 + rnd()*30), gy = hole.y + 55 + rnd()*40;
    hazards.push({ type:"sand", x:Math.max(60,Math.min(W-60,gx)), y:gy, rx:46+rnd()*18, ry:32+rnd()*12, rot:(rnd()-0.5)*1.2 }); }
  const nWater = course === 0 ? (holeIdx >= 7 ? 1 : 0) : 1 + (course >= 4 ? 1 : 0);
  for (let i = 0; i < nWater; i++){ const s = spot(midMin, midMax, true);
    if (s) hazards.push({ type:"water", x:s.x, y:s.y, rx:56 + rnd()*26, ry:38 + rnd()*16, rot:(rnd()-0.5)*1.2 }); }
  const nTrees = 1 + Math.floor(d / 14);
  for (let i = 0; i < nTrees; i++){ const s = spot(midMin, midMax, true);
    if (s) hazards.push({ type: rnd() < 0.5 ? "tree" : "pine", x:s.x, y:s.y, r:30 + rnd()*10 }); }
  if (d >= 16){ const s = spot(midMin, midMax, true);
    if (s) hazards.push({ type:"rock", x:s.x, y:s.y, r:27 + rnd()*9 }); }
  const slopes = [];
  if (d >= 12){ const n = 1 + (d >= 38 ? 1 : 0);
    for (let i = 0; i < n; i++){ const s = spot(midMin, midMax, false);
      if (s){ const a = rnd() * Math.PI * 2;
        slopes.push({ x:s.x, y:s.y, rx:74, ry:54, rot:(rnd()-0.5)*0.8, dx:Math.cos(a), dy:Math.sin(a), pow:78 + course*7 }); } } }
  // slope on the green in later courses (putting break)
  if (course >= 3) slopes.push({ x:hole.x, y:hole.y, rx:94, ry:68, rot:green.rot,
    dx:Math.cos(windAng+1.3), dy:Math.sin(windAng+1.3), pow:34 + course*4, green:true });
  const movers = [];
  if (course >= 3){ const s = spot(holeY + 150, teeY - 170, false);
    if (s) movers.push({ type: course % 2 ? "cart" : "windmill", x:s.x, y:s.y,
      amp: 62 + rnd()*36, speed: 0.55 + course*0.09 + rnd()*0.25, phase: rnd()*6.28, r: 34 }); }
  if (course >= 5){ const s = spot(holeY + 130, teeY - 150, false);
    if (s) movers.push({ type:"windmill", x:s.x, y:s.y, amp:0, speed:1.15 + rnd()*0.4, phase:rnd()*6.28, r:36 }); }
  return { course, holeIdx, seed, par, tee, hole, green, wind, hazards, slopes, movers,
           maxStrokes: par + 4 };
}
function dailyHole(dateStr){
  const seed = hashStr("ngm-daily-" + dateStr);
  const rnd = mulberry32(seed);
  const course = Math.floor(rnd() * COURSE_COUNT);
  const holeIdx = Math.floor(rnd() * HOLES_PER_COURSE);
  const h = makeHole(course, holeIdx, seed);
  h.daily = dateStr;
  return h;
}
function inEllipse(x, y, e){
  const c = Math.cos(-e.rot), s = Math.sin(-e.rot);
  const dx = x - e.x, dy = y - e.y;
  const lx = dx * c - dy * s, ly = dx * s + dy * c;
  return (lx*lx) / (e.rx*e.rx) + (ly*ly) / (e.ry*e.ry) <= 1;
}
function surfaceAt(hole, x, y){
  for (const hz of hole.hazards){
    if (hz.type === "water" && inEllipse(x, y, hz)) return "water";
    if (hz.type === "sand" && inEllipse(x, y, hz)) return "sand";
  }
  if (inEllipse(x, y, hole.green)) return "green";
  if (Math.abs(x - fairwayCenterX(hole.course, y)) < 128) return "fairway";
  return "rough";
}
const FRICTION = { green:118, fairway:185, rough:345, sand:640, water:900 };
function moverCircles(m, t){
  if (m.type === "cart"){
    const x = m.x + Math.sin(t * m.speed + m.phase) * m.amp;
    return [{ x:x - 30, y:m.y, r:24 }, { x:x + 30, y:m.y, r:24 }, { x, y:m.y - 6, r:26 }];
  }
  // windmill: hub + 4 rotating blade tips
  const out = [{ x:m.x, y:m.y, r:17 }];
  for (let i = 0; i < 4; i++){
    const a = t * m.speed + m.phase + i * Math.PI / 2;
    out.push({ x:m.x + Math.cos(a) * 44, y:m.y + Math.sin(a) * 44, r:19 });
    out.push({ x:m.x + Math.cos(a) * 24, y:m.y + Math.sin(a) * 24, r:15 });
  }
  return out;
}
/* Simulate one shot. Returns {x,y,holed,water,surface,path?} — path sampled
   points when opts.path (for aim preview / animation replay in tests). */
function simulateShot(hole, start, angle, power, clubIdx, spin, t0, opts){
  opts = opts || {};
  const club = CLUBS[clubIdx];
  const speed0 = club.maxSpeed * Math.max(0.03, Math.min(1, power));
  let x = start.x, y = start.y;
  let vx = Math.cos(angle) * speed0, vy = Math.sin(angle) * speed0;
  let airT = club.loft * (speed0 / club.maxSpeed) * 1.05;   // seconds airborne
  let airTotal = Math.max(airT, 0.0001), hops = 0;
  const dt = 1 / 120;
  const path = opts.path ? [{x, y, h:0}] : null;
  let t = t0 || 0, elapsed = 0, wasAir = airT > 0.02;
  for (let step = 0; step < 120 * 14; step++){
    const speed = Math.hypot(vx, vy);
    const airborne = airT > 0;
    const height = airborne ? Math.sin(Math.PI * (1 - airT / airTotal)) * club.loft * 90 * (speed0 / club.maxSpeed) : 0;
    if (airborne){
      airT -= dt;
      vx += hole.wind.x * 30 * dt; vy += hole.wind.y * 30 * dt;
      // side spin curves the flight (Magnus)
      const px = -vy / (speed || 1), py = vx / (speed || 1);
      vx += px * spin * 46 * club.spinPow * dt; vy += py * spin * 46 * club.spinPow * dt;
      vx *= (1 - 0.10 * dt); vy *= (1 - 0.10 * dt);      // air drag
      if (airT <= 0){                                       // landing
        const surf = surfaceAt(hole, x, y);
        if (surf === "water") return finish(true);
        let keep = club.rollKeep;
        if (surf === "sand") keep *= 0.32;
        if (surf === "rough") keep *= 0.72;
        if (surf === "green") keep *= 1.05;
        vx *= keep; vy *= keep;
        const sp2 = Math.hypot(vx, vy);
        if (sp2 > 330 && hops < 2 && surf !== "sand"){     // bounce hop
          hops++; airT = airTotal = 0.16 + sp2 / 2600;
        }
      }
    } else {
      const surf = surfaceAt(hole, x, y);
      if (surf === "water") return finish(true);
      // slope acceleration
      let ax = hole.wind.x * 3.5, ay = hole.wind.y * 3.5;
      for (const s of hole.slopes) if (inEllipse(x, y, s)){ ax += s.dx * s.pow; ay += s.dy * s.pow; }
      vx += ax * dt; vy += ay * dt;
      // spin keeps curving briefly on the ground
      if (elapsed < 1.4 && speed > 60){
        const px = -vy / speed, py = vx / speed;
        vx += px * spin * 15 * club.spinPow * dt; vy += py * spin * 15 * club.spinPow * dt;
      }
      const fr = FRICTION[surf] * dt;
      const sp = Math.hypot(vx, vy);
      if (sp <= fr + 4){
        // stop unless a slope can restart the roll
        const slopePush = Math.hypot(ax, ay);
        if (slopePush < FRICTION[surf] * 0.92){ vx = vy = 0; return finish(false); }
      } else { vx -= vx / sp * fr; vy -= vy / sp * fr; }
    }
    x += vx * dt; y += vy * dt; t += dt; elapsed += dt;
    // walls
    if (x < 16 + BALL_R){ x = 16 + BALL_R; vx = Math.abs(vx) * 0.55; }
    if (x > W - 16 - BALL_R){ x = W - 16 - BALL_R; vx = -Math.abs(vx) * 0.55; }
    if (y < 14 + BALL_R){ y = 14 + BALL_R; vy = Math.abs(vy) * 0.55; }
    if (y > H - 14 - BALL_R){ y = H - 14 - BALL_R; vy = -Math.abs(vy) * 0.55; }
    // solid obstacles (only when low)
    const hNow = airT > 0 ? Math.sin(Math.PI * (1 - airT / airTotal)) * club.loft * 90 * (speed0 / club.maxSpeed) : 0;
    if (hNow < 34){
      const solids = [];
      for (const hz of hole.hazards) if (hz.r) solids.push(hz);
      for (const m of hole.movers) for (const c of moverCircles(m, t)) solids.push(c);
      for (const s of solids){
        const dx = x - s.x, dy = y - s.y, rr = s.r * 0.82 + BALL_R;
        const d2 = dx*dx + dy*dy;
        if (d2 < rr*rr && d2 > 0.01){
          const d = Math.sqrt(d2), nx = dx / d, ny = dy / d;
          x = s.x + nx * rr; y = s.y + ny * rr;
          const dot = vx * nx + vy * ny;
          if (dot < 0){ vx -= 1.62 * dot * nx; vy -= 1.62 * dot * ny; vx *= 0.72; vy *= 0.72; }
          if (airT > 0){ airT = 0; }
        }
      }
    }
    // cup capture
    const dc = Math.hypot(x - hole.hole.x, y - hole.hole.y);
    const spNow = Math.hypot(vx, vy);
    if (airT <= 0 && dc < 15 && (spNow < 205 || (dc < 7 && spNow < 310))){
      x = hole.hole.x; y = hole.hole.y;
      if (path) path.push({x, y, h:0});
      return { x, y, holed:true, water:false, surface:"green", path, time:elapsed };
    }
    if (path && step % 4 === 0) path.push({ x, y, h:height });
    if (opts.maxTime && elapsed > opts.maxTime) break;
  }
  return finish(false);
  function finish(water){
    if (path) path.push({x, y, h:0});
    return { x, y, holed:false, water:!!water, surface: surfaceAt(hole, x, y), path, time:elapsed };
  }
}
function starsFor(strokes, par){
  if (strokes <= par - 1) return 3;
  if (strokes <= par) return 2;
  if (strokes <= par + 2) return 1;
  return 1;
}
function scoreName(diff){ // vs par, index offset by +3
  return ["albatross","eagle","birdie","par","bogey","double","triple","quad"][Math.max(0, Math.min(7, diff + 3))];
}
return { W, H, BALL_R, CLUBS, PAR_PATTERN, COURSE_COUNT, HOLES_PER_COURSE,
  mulberry32, hashStr, fairwayCenterX, makeHole, dailyHole, inEllipse,
  surfaceAt, moverCircles, simulateShot, starsFor, scoreName };
})();
if (typeof module !== "undefined" && module.exports) module.exports = NG;

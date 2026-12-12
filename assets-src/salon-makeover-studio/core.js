// Salon Makeover Studio - pure game logic (shared by page + scoring bot)
const SALON_CORE = (() => {
  const HAIR = [
    {id:'slick', tags:['natural','brown','sleek'], cost:0},
    {id:'blonde-waves', tags:['blonde','glam','warm'], cost:0},
    {id:'pink-bob', tags:['pink','cute','cool'], cost:0},
    {id:'brown-bun', tags:['brown','elegant','natural'], cost:0},
    {id:'copper-curls', tags:['red','warm','cute'], cost:60},
    {id:'black-ponytail', tags:['black','glam','sleek'], cost:80},
    {id:'purple-braids', tags:['purple','cute','cool'], cost:100},
    {id:'teal-straight', tags:['teal','cool','bold'], cost:120},
    {id:'silver-waves', tags:['silver','elegant','cool'], cost:150},
  ];
  const MAKEUP = [
    {id:'natural', tags:['natural','cute'], cost:0},
    {id:'glam-red', tags:['glam','red','warm'], cost:0},
    {id:'pink-glow', tags:['pink','cute','cool'], cost:0},
    {id:'freckle-coral', tags:['coral','cute','warm'], cost:60},
    {id:'golden', tags:['gold','glam','warm'], cost:70},
    {id:'blue-pop', tags:['blue','cool','bold'], cost:90},
    {id:'purple-smoky', tags:['purple','glam','cool'], cost:110},
  ];
  const NAILS = [
    {id:'pink', color:'#f06292', hue:0, tags:['pink','cute'], cost:0},
    {id:'red', color:'#d81b3a', hue:-38, tags:['red','glam'], cost:0},
    {id:'coral', color:'#ff7f5c', hue:-22, tags:['coral','warm','cute'], cost:40},
    {id:'mint', color:'#5fd68b', hue:105, tags:['mint','cool','cute'], cost:50},
    {id:'gold', color:'#e6b325', hue:42, tags:['gold','glam','warm'], cost:70},
    {id:'teal', color:'#12a5b4', hue:158, tags:['teal','cool','bold'], cost:80},
    {id:'purple', color:'#8e4ec6', hue:255, tags:['purple','cool','glam'], cost:90},
    {id:'silver', color:'#c9d4e0', hue:190, tags:['silver','elegant','cool'], cost:120},
  ];
  const ACC = [
    {id:'none', tags:['natural'], cost:0},
    {id:'gold-hoops', tags:['gold','glam','elegant'], cost:0},
    {id:'bow', tags:['pink','cute'], cost:50},
    {id:'star-pin', tags:['gold','cute','glam'], cost:70},
    {id:'tiara-pearl', tags:['silver','elegant','glam'], cost:130},
  ];
  const OUTFIT = [
    {id:'rose', tags:['pink','cute'], cost:0},
    {id:'teal', tags:['teal','cool'], cost:0},
    {id:'coral', tags:['coral','warm','cute'], cost:40},
    {id:'mint', tags:['mint','cool','cute'], cost:50},
    {id:'violet', tags:['purple','cool','elegant'], cost:60},
    {id:'gold', tags:['gold','glam','warm'], cost:80},
  ];
  const SALON = [
    {id:'paris', tags:['pink','elegant','cute'], cost:0},
    {id:'beach', tags:['teal','cool','warm'], cost:0},
    {id:'autumn', tags:['warm','coral','natural'], cost:60},
    {id:'winter', tags:['silver','cool','elegant'], cost:90},
    {id:'hollywood', tags:['red','glam','gold'], cost:100},
    {id:'royal', tags:['purple','elegant','gold'], cost:140},
  ];
  const CLIENTS = ['Lina','Sofia','Maya','Emma','Chloe','Ava','Mia','Lily','Nora','Zoe','Ruby','Ivy',
    'Elena','Clara','Anna','Julia','Laura','Sara','Nina','Rosa','Tina','Vera','Olga','Ines',
    'Amber','Bianca','Carmen','Dalia','Elisa','Freya','Gaia','Hana','Iris','Jade','Kira','Luna',
    'Mila','Nadia','Opal','Paloma','Rhea','Selma','Tara','Uma','Valeria','Wren','Yara','Zara'];
  const CHAPTER_SALON = ['paris','beach','hollywood','autumn','winter','royal'];

  function rng(seed){ let s = seed >>> 0; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; }
  function pick(r, arr){ return arr[Math.floor(r() * arr.length)]; }
  const starters = arr => arr.filter(o => o.cost === 0);

  function challengeTarget(n){
    const chapter = Math.floor(n / 8);
    let seed = (13000 + n * 7919) >>> 0; seed ^= seed << 13; seed ^= seed >> 17; seed ^= seed << 5; const r = rng(seed >>> 0);
    const early = n < 6;
    const pool = a => early ? starters(a) : a;
    return {
      hair: pick(r, pool(HAIR)).id,
      makeup: pick(r, pool(MAKEUP)).id,
      nails: pick(r, pool(NAILS)).id,
      acc: pick(r, pool(ACC)).id,
      outfit: pick(r, pool(OUTFIT)).id,
      salon: CHAPTER_SALON[chapter],
    };
  }
  const CHALLENGES = Array.from({length: 48}, (_, n) => ({
    n, chapter: Math.floor(n / 8), client: CLIENTS[n], target: challengeTarget(n),
    hints: n < 16 ? 3 : (n < 32 ? 2 : 1),
  }));

  function dailyTarget(dateStr){
    let seed = 0; for (const ch of dateStr) seed = (seed * 31 + ch.charCodeAt(0)) >>> 0;
    const r = rng(seed * 2654435761 >>> 0);
    return {
      hair: pick(r, HAIR).id, makeup: pick(r, MAKEUP).id, nails: pick(r, NAILS).id,
      acc: pick(r, ACC).id, outfit: pick(r, OUTFIT).id, salon: pick(r, SALON).id,
      client: pick(r, CLIENTS),
    };
  }

  const byId = (arr, id) => arr.find(o => o.id === id);
  function catScore(arr, chosenId, targetId){
    if (chosenId === targetId) return 20;
    const c = byId(arr, chosenId), t = byId(arr, targetId);
    if (c && t && c.tags.some(tag => t.tags.includes(tag))) return 12;
    return 6;
  }
  function scoreLook(look, target){
    const parts = {
      hair: catScore(HAIR, look.hair, target.hair),
      makeup: catScore(MAKEUP, look.makeup, target.makeup),
      nails: catScore(NAILS, look.nails, target.nails),
      style: (catScore(ACC, look.acc, target.acc) + catScore(OUTFIT, look.outfit, target.outfit)) / 2,
      salon: catScore(SALON, look.salon, target.salon),
    };
    const total = Math.round(parts.hair + parts.makeup + parts.nails + parts.style + parts.salon);
    const stars = total >= 85 ? 3 : total >= 60 ? 2 : total >= 35 ? 1 : 0;
    return {parts, total, stars};
  }
  return {HAIR, MAKEUP, NAILS, ACC, OUTFIT, SALON, CLIENTS, CHAPTER_SALON, CHALLENGES, dailyTarget, scoreLook, byId};
})();
if (typeof module !== 'undefined') module.exports = SALON_CORE;

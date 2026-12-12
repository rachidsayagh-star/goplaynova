/* Nova Party Cards — original core logic (pure, testable). */
"use strict";
const NPC_COLORS = ["red", "blue", "green", "yellow"];
function npcRng(seed) {
  let a = (seed >>> 0) || 1;
  return function () {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
function npcHash(str) {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); }
  return h >>> 0;
}
function npcBuildDeck() {
  const deck = []; let id = 0;
  for (const color of NPC_COLORS) {
    deck.push({ id: id++, color, type: "num", value: 0 });
    for (let v = 1; v <= 9; v++) for (let k = 0; k < 2; k++)
      deck.push({ id: id++, color, type: "num", value: v });
    for (const type of ["reverse", "shield", "storm"]) for (let k = 0; k < 2; k++)
      deck.push({ id: id++, color, type, value: 20 });
  }
  for (let k = 0; k < 4; k++) deck.push({ id: id++, color: "wild", type: "wild", value: 50 });
  for (let k = 0; k < 4; k++) deck.push({ id: id++, color: "wild", type: "wildstorm", value: 50 });
  return deck;
}
function npcShuffle(arr, rng) {
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1)); const t = arr[i]; arr[i] = arr[j]; arr[j] = t;
  }
  return arr;
}
function npcCardPoints(card) { return card.type === "num" ? card.value : card.value; }
function npcHandValue(hand) { return hand.reduce((s, c) => s + npcCardPoints(c), 0); }
function npcPlayable(card, top, activeColor, pending) {
  if (pending > 0) return card.type === "storm" || card.type === "wildstorm";
  if (card.color === "wild") return true;
  if (card.color === activeColor) return true;
  if (card.type === "num" && top.type === "num" && card.value === top.value) return true;
  if (card.type !== "num" && card.type === top.type) return true;
  return false;
}
function npcCreateRound(seed, handSize) {
  const rng = npcRng(seed);
  const deck = npcShuffle(npcBuildDeck(), rng);
  const hands = [[], [], [], []];
  const hs = handSize || 7;
  for (let r = 0; r < hs; r++) for (let p = 0; p < 4; p++) hands[p].push(deck.pop());
  // flip a starting number card (deterministic search)
  let startIdx = deck.findIndex(c => c.type === "num");
  const start = deck.splice(startIdx, 1)[0];
  return {
    seed, rngState: null, deck, discard: [start], hands,
    activeColor: start.color, turn: 0, dir: 1, pending: 0,
    drewCardId: null, winner: -1, turns: 0, lastAction: null, finished: false
  };
}
function npcNext(state, from, steps) {
  return ((from + state.dir * (steps || 1)) % 4 + 4) % 4;
}
function npcEnsureDeck(state, rng) {
  if (state.deck.length > 0) return true;
  if (state.discard.length <= 1) return false;
  const top = state.discard.pop();
  state.deck = npcShuffle(state.discard, rng);
  state.discard = [top];
  return true;
}
function npcDrawCards(state, player, n, rng) {
  const drawn = [];
  for (let i = 0; i < n; i++) {
    if (!npcEnsureDeck(state, rng)) break;
    const c = state.deck.pop();
    state.hands[player].push(c); drawn.push(c);
  }
  return drawn;
}
/* Play a card. Returns {ok, events:[...]} ; chosenColor required for wilds. */
function npcPlay(state, player, cardId, chosenColor, rng) {
  const events = [];
  if (state.finished || state.turn !== player) return { ok: false, events };
  const hand = state.hands[player];
  const idx = hand.findIndex(c => c.id === cardId);
  if (idx < 0) return { ok: false, events };
  const card = hand[idx];
  const top = state.discard[state.discard.length - 1];
  if (!npcPlayable(card, top, state.activeColor, state.pending)) return { ok: false, events };
  if (state.drewCardId !== null && state.drewCardId !== cardId) return { ok: false, events };
  hand.splice(idx, 1);
  state.discard.push(card);
  state.drewCardId = null;
  state.turns++;
  state.activeColor = card.color === "wild" ? (NPC_COLORS.includes(chosenColor) ? chosenColor : "red") : card.color;
  state.lastAction = { player, card, color: state.activeColor };
  events.push({ type: "play", player, card });
  if (hand.length === 0) {
    state.winner = player; state.finished = true;
    events.push({ type: "roundEnd", winner: player });
    return { ok: true, events };
  }
  if (hand.length === 1) events.push({ type: "nova", player });
  let steps = 1;
  if (card.type === "reverse") { state.dir *= -1; events.push({ type: "reverse" }); }
  else if (card.type === "shield") { steps = 2; events.push({ type: "shield", target: npcNext(state, player, 1) }); }
  else if (card.type === "storm") { state.pending += 2; events.push({ type: "storm", pending: state.pending }); }
  else if (card.type === "wildstorm") { state.pending += 4; events.push({ type: "storm", pending: state.pending }); }
  state.turn = npcNext(state, player, steps);
  if (state.turns > 900) { // anti soft-lock: lowest hand value wins
    let best = 0;
    for (let p = 1; p < 4; p++) if (npcHandValue(state.hands[p]) < npcHandValue(state.hands[best])) best = p;
    state.winner = best; state.finished = true;
    events.push({ type: "roundEnd", winner: best, capped: true });
  }
  return { ok: true, events };
}
/* Draw action: pending penalty, or single draw (then may play it or pass). */
function npcDraw(state, player, rng) {
  const events = [];
  if (state.finished || state.turn !== player) return { ok: false, events };
  if (state.drewCardId !== null) return { ok: false, events };
  state.turns++;
  if (state.pending > 0) {
    const n = state.pending; state.pending = 0;
    const drawn = npcDrawCards(state, player, n, rng);
    events.push({ type: "penaltyDraw", player, count: drawn.length });
    state.turn = npcNext(state, player, 1);
    return { ok: true, events };
  }
  const drawn = npcDrawCards(state, player, 1, rng);
  if (!drawn.length) { state.turn = npcNext(state, player, 1); return { ok: true, events }; }
  const card = drawn[0];
  const top = state.discard[state.discard.length - 1];
  events.push({ type: "draw", player, card });
  if (npcPlayable(card, top, state.activeColor, 0)) state.drewCardId = card.id;
  else state.turn = npcNext(state, player, 1);
  return { ok: true, events };
}
function npcPass(state, player) {
  if (state.finished || state.turn !== player || state.drewCardId === null) return { ok: false, events: [] };
  state.drewCardId = null;
  state.turn = npcNext(state, player, 1);
  return { ok: true, events: [{ type: "pass", player }] };
}
function npcRoundScores(state) {
  const scores = [0, 0, 0, 0];
  if (state.winner < 0) return scores;
  let total = 0;
  for (let p = 0; p < 4; p++) if (p !== state.winner) total += npcHandValue(state.hands[p]);
  scores[state.winner] = total;
  return scores;
}
const NPC_PERSONALITIES = {
  panda:   { mistake: 0.35, aggression: 0.2, wildSave: 0.2, colorSense: 0.2 },
  frog:    { mistake: 0.22, aggression: 0.5, wildSave: 0.1, colorSense: 0.3 },
  fox:     { mistake: 0.14, aggression: 0.9, wildSave: 0.5, colorSense: 0.6 },
  penguin: { mistake: 0.10, aggression: 0.4, wildSave: 0.6, colorSense: 0.7 },
  owl:     { mistake: 0.05, aggression: 0.6, wildSave: 0.85, colorSense: 1.0 },
  robot:   { mistake: 0.0,  aggression: 1.0, wildSave: 0.9, colorSense: 1.0 }
};
function npcBestColor(hand, excludeId) {
  const counts = { red: 0, blue: 0, green: 0, yellow: 0 };
  for (const c of hand) if (c.color !== "wild" && c.id !== excludeId) counts[c.color] += (c.type === "num" ? 1 : 1.6);
  return NPC_COLORS.reduce((a, b) => counts[b] > counts[a] ? b : a, "red");
}
function npcScoreChoice(state, player, card, pers) {
  const hand = state.hands[player];
  const nextP = npcNext(state, player, 1);
  const nextCount = state.hands[nextP].length;
  let s = npcCardPoints(card); // shed points
  const colorCount = hand.filter(c => c.color === card.color).length;
  s += colorCount * 9 * pers.colorSense;
  if (card.type !== 'num' && card.color !== 'wild' && nextCount > 3 && hand.length > 3) s -= 26 * pers.aggression;
  if (card.type === "storm" || card.type === "wildstorm") s += (nextCount <= 2 ? 60 : 12) * pers.aggression;
  if (card.type === "shield" || card.type === "reverse") s += (nextCount <= 2 ? 45 : 8) * pers.aggression;
  if (card.color === "wild") {
    s -= 55 * pers.wildSave;
    if (hand.length <= 2) s += 80; // finish with it
    if (state.pending > 0) s += 70; // must stack
  }
  if (hand.length === 2 && card.type !== "num") s += 10;
  return s;
}
/* Returns {action:'play',cardId,color} | {action:'draw'} | {action:'pass'} */
function npcAiChoose(state, player, personality, rng) {
  const pers = NPC_PERSONALITIES[personality] || NPC_PERSONALITIES.panda;
  const hand = state.hands[player];
  const top = state.discard[state.discard.length - 1];
  let options = hand.filter(c => npcPlayable(c, top, state.activeColor, state.pending));
  if (state.drewCardId !== null) options = options.filter(c => c.id === state.drewCardId);
  if (!options.length) return state.drewCardId !== null ? { action: "pass" } : { action: "draw" };
  let card;
  if (rng() < pers.mistake) card = options[Math.floor(rng() * options.length)];
  else card = options.reduce((a, b) => npcScoreChoice(state, player, b, pers) > npcScoreChoice(state, player, a, pers) ? b : a, options[0]);
  // after drawing a playable card, sometimes keep it (only non-wild, low value)
  if (state.drewCardId !== null && card.color !== "wild" && card.type === "num" && rng() < pers.mistake * 0.5)
    return { action: "pass" };
  return { action: "play", cardId: card.id, color: card.color === "wild" ? npcBestColor(hand, card.id) : card.color };
}
function npcHint(state, player) {
  const hand = state.hands[player];
  const top = state.discard[state.discard.length - 1];
  const options = hand.filter(c => npcPlayable(c, top, state.activeColor, state.pending));
  if (!options.length) return null;
  const pers = NPC_PERSONALITIES.owl;
  return options.reduce((a, b) => npcScoreChoice(state, player, b, pers) > npcScoreChoice(state, player, a, pers) ? b : a, options[0]).id;
}
const NPC_TABLES = [
  { roster: ["panda", "frog", "panda"], target: 150, reward: 60 },
  { roster: ["panda", "frog", "fox"], target: 175, reward: 70 },
  { roster: ["frog", "fox", "penguin"], target: 200, reward: 80 },
  { roster: ["fox", "penguin", "frog"], target: 200, reward: 90 },
  { roster: ["penguin", "fox", "owl"], target: 225, reward: 100 },
  { roster: ["fox", "owl", "penguin"], target: 250, reward: 120 },
  { roster: ["owl", "fox", "frog"], target: 250, reward: 140 },
  { roster: ["owl", "penguin", "fox"], target: 275, reward: 160 },
  { roster: ["robot", "owl", "fox"], target: 300, reward: 190 },
  { roster: ["owl", "robot", "penguin"], target: 300, reward: 220 },
  { roster: ["robot", "owl", "fox"], target: 325, reward: 260 },
  { roster: ["robot", "owl", "robot"], target: 350, reward: 400 }
];
if (typeof module !== "undefined" && module.exports) {
  module.exports = { NPC_COLORS, NPC_PERSONALITIES, NPC_TABLES, npcRng, npcHash, npcBuildDeck, npcShuffle,
    npcPlayable, npcCreateRound, npcPlay, npcDraw, npcPass, npcRoundScores, npcHandValue,
    npcAiChoose, npcHint, npcBestColor, npcNext };
}

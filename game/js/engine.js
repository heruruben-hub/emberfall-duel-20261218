// Emberfall Duel — pure rules engine (no DOM), shared by the page and node playtests.
import { CARDS, DECK_RECIPE } from "./cards.js";

export const MAX_HP = 30;
export const HAND_LIMIT = 7;

export function makeRng(seed) {
  let s = (seed >>> 0) || 1;
  return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
}

function shuffledDeck(rng) {
  const deck = [...DECK_RECIPE];
  for (let i = deck.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [deck[i], deck[j]] = [deck[j], deck[i]];
  }
  return deck;
}

function makeDuelist(name, title, rng) {
  return {
    name, title, hp: MAX_HP, maxHp: MAX_HP, shield: 0,
    burn: 0, venom: 0, thorns: 0, weakened: 0,
    energy: 3, maxEnergy: 3, deck: shuffledDeck(rng), hand: [], discard: [],
    playedSuits: [], prismUsed: false, cardsPlayed: 0, damageDealt: 0,
  };
}

export function createGame(seed = Date.now()) {
  const rng = makeRng(seed);
  const state = {
    rng, seed, round: 1, turn: "player", over: false, winner: null,
    player: makeDuelist("You", "Emberfall Challenger", rng),
    foe: makeDuelist("Vexalia", "the Ash Oracle", rng),
    log: [], intent: null, lastEvents: [],
  };
  drawCards(state, state.player, 5);
  drawCards(state, state.foe, 5);
  log(state, "The duel begins. Vexalia's intent is shown — counter it.");
  planIntent(state);
  return state;
}

export function log(state, text, kind = "") {
  state.log.push({ text, kind });
  if (state.log.length > 40) state.log.shift();
}

export function drawCards(state, who, n) {
  const drawn = [];
  for (let i = 0; i < n; i++) {
    if (who.hand.length >= HAND_LIMIT) break;
    if (who.deck.length === 0) {
      who.deck = shuffledDeck(state.rng);
      who.discard = [];
      log(state, `${who.name} reshuffles the discard pile.`);
    }
    const id = who.deck.pop();
    who.hand.push(id);
    drawn.push(id);
  }
  return drawn;
}

function dealDamage(state, attacker, defender, amount, events, pierce = false) {
  if (amount <= 0 || state.over) return 0;
  let left = amount;
  if (!pierce && defender.shield > 0) {
    const soaked = Math.min(defender.shield, left);
    defender.shield -= soaked;
    left -= soaked;
    if (soaked) events.push({ type: "soak", side: defender === state.player ? "player" : "foe", amount: soaked });
  }
  if (left > 0) {
    defender.hp = Math.max(0, defender.hp - left);
    if (attacker) attacker.damageDealt += left;
    events.push({ type: "hurt", side: defender === state.player ? "player" : "foe", amount: left });
  }
  if (defender.hp <= 0) finish(state, defender === state.player ? "foe" : "player", events);
  return left;
}

function finish(state, winner, events) {
  if (state.over) return;
  state.over = true;
  state.winner = winner;
  events.push({ type: "finish", winner });
  log(state, winner === "player" ? "Vexalia's ash scatters — you win the duel!" : "Your ember fades. Vexalia wins this duel.", "big");
}

// Play hand[index] for `side` ("player" | "foe"). Returns event list for animation/sound.
export function playCard(state, side, index) {
  const events = [];
  if (state.over || state.turn !== side) return events;
  const me = state[side];
  const foe = side === "player" ? state.foe : state.player;
  const id = me.hand[index];
  if (!id) return events;
  const card = CARDS[id];
  if (card.cost > me.energy) return events;
  me.hand.splice(index, 1);
  me.discard.push(id);
  me.energy -= card.cost;
  me.cardsPlayed++;
  const fx = card.fx;
  const who = side === "player" ? "You play" : "Vexalia plays";
  log(state, `${who} ${card.name} (${card.cost}⚡).`, side);
  events.push({ type: "play", side, card: id });

  // Resonance: second card of a suit already played this turn grants a suit bonus.
  const resonance = me.playedSuits.includes(card.suit);
  // Prism: third distinct suit this turn draws a card.
  const distinct = new Set([...me.playedSuits, card.suit]);
  me.playedSuits.push(card.suit);

  let dmg = fx.dmg || 0;
  if (fx.bonusBurning && foe.burn > 0) dmg += fx.bonusBurning;
  if (dmg > 0 && me.weakened > 0) dmg = Math.max(0, dmg - 2);
  if (resonance && card.suit === "ember") { dmg += 2; foe.burn += 1; }
  if (dmg > 0) {
    const hpBefore = foe.hp;
    dealDamage(state, me, foe, dmg, events);
    if (foe.thorns > 0 && foe.hp > 0 || (foe.thorns > 0 && hpBefore > 0)) {
      if (!state.over) dealDamage(state, foe, me, foe.thorns, events, true);
      log(state, `${foe.name}'s thorns bite back for ${foe.thorns}.`);
    }
  }
  if (fx.burn) foe.burn += fx.burn;
  if (fx.venom) foe.venom += fx.venom;
  if (fx.weaken) foe.weakened += fx.weaken;
  if (fx.shield) me.shield += fx.shield;
  if (fx.thorns) me.thorns += fx.thorns;
  if (fx.heal) me.hp = Math.min(me.maxHp, me.hp + fx.heal);
  if (fx.cleanse) { me.burn = 0; me.venom = 0; }
  if (fx.energy) me.energy += fx.energy;
  if (fx.draw) drawCards(state, me, fx.draw);

  if (resonance) {
    events.push({ type: "resonance", side, suit: card.suit });
    if (card.suit === "tide") me.shield += 3;
    if (card.suit === "gale") drawCards(state, me, 1);
    if (card.suit === "grove") me.thorns += 2;
    log(state, `Resonance! ${card.suit} echoes with a bonus.`, "combo");
  }
  if (!me.prismUsed && distinct.size >= 3) {
    me.prismUsed = true;
    drawCards(state, me, 1);
    events.push({ type: "prism", side });
    log(state, "Prism! Three suits in one turn — draw 1.", "combo");
  }
  state.lastEvents = events;
  return events;
}

// Start-of-turn upkeep: status ticks, shield halves, energy refills, draw 2.
export function startTurn(state, side) {
  const events = [];
  const me = state[side];
  const foe = side === "player" ? state.foe : state.player;
  state.turn = side;
  me.playedSuits = [];
  me.prismUsed = false;
  me.shield = Math.floor(me.shield / 2);
  if (me.burn > 0) {
    log(state, `${me.name} burns for ${me.burn}.`);
    dealDamage(state, foe, me, me.burn, events);
    me.burn = Math.max(0, me.burn - 1);
  }
  if (!state.over && me.venom > 0) {
    log(state, `Venom seeps through ${me.name}'s shield for ${me.venom}.`);
    dealDamage(state, foe, me, me.venom, events, true);
    me.venom = Math.max(0, me.venom - 1);
  }
  if (me.thorns > 0) me.thorns = Math.max(0, me.thorns - 1);
  me.maxEnergy = Math.min(6, 3 + Math.floor((state.round - 1) / 2));
  me.energy = me.maxEnergy;
  if (!state.over) drawCards(state, me, 2);
  state.lastEvents = events;
  return events;
}

export function endPlayerTurn(state) {
  if (state.over || state.turn !== "player") return [];
  if (state.player.weakened > 0) state.player.weakened--;
  state.intentPlayed = false;
  log(state, "— Vexalia's turn —", "turn");
  return startTurn(state, "foe");
}

export function endFoeTurn(state) {
  if (state.over) return [];
  if (state.foe.weakened > 0) state.foe.weakened--;
  state.round++;
  log(state, `— Round ${state.round}: your turn —`, "turn");
  const events = startTurn(state, "player");
  if (!state.over) planIntent(state);
  return events;
}

// Greedy card scoring used by Vexalia (and by the node playtest hero).
export function scoreCard(state, side, card) {
  const me = state[side];
  const foe = side === "player" ? state.foe : state.player;
  const fx = card.fx;
  let dmg = fx.dmg || 0;
  if (fx.bonusBurning && foe.burn > 0) dmg += fx.bonusBurning;
  if (dmg > 0 && me.weakened > 0) dmg = Math.max(0, dmg - 2);
  const throughShield = Math.max(0, dmg - foe.shield);
  if (throughShield >= foe.hp && dmg > 0) return 1000 + dmg; // finishing blow
  let score = dmg * 2.2 + (fx.burn || 0) * 1.6 + (fx.venom || 0) * 2.0;
  score += (fx.shield || 0) * (me.hp <= 12 ? 1.1 : 0.7);
  score += (fx.thorns || 0) * 1.2 + (fx.weaken || 0) * 1.8;
  score += (fx.draw || 0) * 1.7 + (fx.energy || 0) * 1.4;
  if (fx.heal) score += Math.min(fx.heal, me.maxHp - me.hp) * (me.hp <= 12 ? 2.4 : 1.0);
  if (fx.cleanse && (me.burn + me.venom) >= 3) score += 3;
  if (me.playedSuits.includes(card.suit)) score += 2.5; // chase Resonance
  score -= card.cost * 0.55;
  return score;
}

function bestPlayableIndex(state, side) {
  const me = state[side];
  let best = -1, bestScore = 0.4;
  me.hand.forEach((id, i) => {
    const card = CARDS[id];
    if (card.cost > me.energy) return;
    const s = scoreCard(state, side, card);
    if (s > bestScore) { bestScore = s; best = i; }
  });
  return best;
}

// Vexalia telegraphs her strongest planned card so the player can counter it.
export function planIntent(state) {
  const foe = state.foe;
  const nextEnergy = Math.min(6, 3 + Math.floor((state.round - 1) / 2));
  let best = null, bestScore = -Infinity;
  for (const id of foe.hand) {
    const card = CARDS[id];
    if (card.cost > nextEnergy) continue;
    const s = scoreCard(state, "foe", card);
    if (s > bestScore) { bestScore = s; best = card; }
  }
  state.intent = best
    ? { cardId: best.id, name: best.name, suit: best.suit, cost: best.cost, text: best.text }
    : { cardId: null, name: "Gathering ash…", suit: "ember", cost: 0, text: "No strong play planned." };
  return state.intent;
}

// One AI step: play a single card (intent first), or return null when done.
export function aiStep(state) {
  if (state.over || state.turn !== "foe") return null;
  let index = -1;
  if (state.intent && state.intent.cardId) {
    const i = state.foe.hand.indexOf(state.intent.cardId);
    if (i >= 0 && CARDS[state.foe.hand[i]].cost <= state.foe.energy && state.foe.cardsPlayed >= 0 && !state.intentPlayed) {
      index = i;
      state.intentPlayed = true;
    }
  }
  if (index < 0) index = bestPlayableIndex(state, "foe");
  if (index < 0) return null;
  return playCard(state, "foe", index);
}

export function resetIntentFlag(state) { state.intentPlayed = false; }

// Greedy hero step for balance simulation.
export function heroStep(state) {
  if (state.over || state.turn !== "player") return null;
  const index = bestPlayableIndex(state, "player");
  if (index < 0) return null;
  return playCard(state, "player", index);
}

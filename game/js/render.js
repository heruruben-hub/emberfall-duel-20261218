// Emberfall Duel — DOM rendering: duelists, intent, combo tracker, log, hand, overlays.
import { CARDS, SUITS } from "./cards.js";

const $ = (id) => document.getElementById(id);

function chipsFor(duelist) {
  const chips = [];
  if (duelist.shield > 0) chips.push(`<span class="chip shield">◐ Shield ${duelist.shield}</span>`);
  if (duelist.burn > 0) chips.push(`<span class="chip burn">♨ Burn ${duelist.burn}</span>`);
  if (duelist.venom > 0) chips.push(`<span class="chip venom">✿ Venom ${duelist.venom}</span>`);
  if (duelist.thorns > 0) chips.push(`<span class="chip thorns">❧ Thorns ${duelist.thorns}</span>`);
  if (duelist.weakened > 0) chips.push(`<span class="chip weak">↓ Weakened ${duelist.weakened}</span>`);
  return chips.join("") || `<span class="chip" style="color:#a894c4;border-color:#ffffff2a">no status</span>`;
}

function renderDuelist(prefix, duelist) {
  $(`${prefix}-hp-fill`).style.width = `${Math.max(0, (duelist.hp / duelist.maxHp) * 100)}%`;
  $(`${prefix}-hp-text`).textContent = `${duelist.hp} / ${duelist.maxHp} HP`;
  $(`${prefix}-chips`).innerHTML = chipsFor(duelist);
  $(`${prefix}-deck`).textContent = `Deck ${duelist.deck.length} · Discard ${duelist.discard.length}`;
}

export function cardHtml(card, index, playable) {
  const suit = SUITS[card.suit];
  return `<button class="card ${card.suit}${playable ? "" : " unplayable"}" data-index="${index}"
      style="animation-delay:${index * 70}ms" title="${card.name} — ${card.text}">
    <span class="cost">${card.cost}</span><span class="key-hint">${index + 1}</span>
    <span class="card-name">${card.name}</span>
    <span class="card-art">${card.icon}</span>
    <span class="card-suit">${suit.glyph} ${suit.name}</span>
    <span class="card-text">${card.text}</span>
  </button>`;
}

export function render(state, ui) {
  renderDuelist("foe", state.foe);
  renderDuelist("player", state.player);
  $("round-label").textContent = state.over
    ? `Round ${state.round} · Duel over`
    : `Round ${state.round} · ${state.turn === "player" ? "Your turn" : "Vexalia's turn"}`;

  const intent = state.intent;
  if (intent) {
    const suit = SUITS[intent.suit];
    $("intent").innerHTML = `<span class="intent-label">⚠ VEXALIA INTENDS</span>
      <b style="color:${suit.color}">${suit.glyph} ${intent.name}</b> · ${intent.cost}⚡ — ${intent.text}
      <span style="color:#cdbce0">Shield up, weaken her, or race her.</span>`;
  }

  $("foe-hand").innerHTML = state.foe.hand
    .map((_, i) => `<div class="card-back" style="animation-delay:${i * 60}ms">☾</div>`).join("");

  const pips = Array.from({ length: state.player.maxEnergy }, (_, i) =>
    `<span class="energy-pip${i < state.player.energy ? " full" : ""}"></span>`).join("");
  $("energy-row").innerHTML = `${pips} <b>${state.player.energy} / ${state.player.maxEnergy} energy</b>
    <span style="color:#cdbce0">· draw 2 each turn · shield halves at your turn start</span>`;

  const played = new Set(state.player.playedSuits);
  const suitBoxes = Object.entries(SUITS).map(([key, suit]) =>
    `<div class="combo-suit${played.has(key) ? " on" : ""}" style="color:${suit.color};border-color:${played.has(key) ? suit.color : ""}"
       title="${suit.name}: ${suit.role}">${suit.glyph}</div>`).join("");
  const distinct = played.size;
  $("combo-tracker").innerHTML = `<h3>COMBOS THIS TURN</h3>
    <div class="combo-suits">${suitBoxes}</div>
    <div>Resonance: 2nd card of a suit = bonus.</div>
    <div>Prism: 3 suits (${distinct}/3) = draw 1${state.player.prismUsed ? " ✓" : ""}.</div>`;

  const lines = state.log.slice(-5);
  $("log").innerHTML = lines.map((entry, i) =>
    `<div class="${entry.kind}${i < lines.length - 2 ? " old" : ""}">${entry.text}</div>`).join("");

  if (ui.lastPlayed) {
    const card = CARDS[ui.lastPlayed.cardId];
    const suit = SUITS[card.suit];
    $("played-card").innerHTML = `<div class="played-mini" style="border-color:${suit.color}">
      <div style="color:#cdbce0;font-size:13px;letter-spacing:1px">${ui.lastPlayed.side === "player" ? "YOU PLAYED" : "VEXALIA PLAYED"}</div>
      <div class="pm-name" style="color:${suit.color}">${suit.glyph} ${card.name}</div>
      <div>${card.text}</div></div>`;
  } else {
    $("played-card").innerHTML = `<div class="played-mini" style="border-color:#ffffff2a;color:#cdbce0">
      Played cards land here.<br>Watch her intent first!</div>`;
  }

  const myTurn = state.turn === "player" && !state.over && !ui.busy && !ui.overlay;
  $("hand").innerHTML = state.player.hand.map((id, i) => {
    const card = CARDS[id];
    return cardHtml(card, i, myTurn && card.cost <= state.player.energy);
  }).join("");
  $("btn-end").disabled = !myTurn;
}

export function floater(side, text, color) {
  const portrait = $(side === "player" ? "player-portrait" : "foe-portrait");
  const rect = portrait.getBoundingClientRect();
  const el = document.createElement("div");
  el.className = "floater";
  el.textContent = text;
  el.style.color = color;
  el.style.left = `${rect.left + rect.width / 2 - 24}px`;
  el.style.top = `${rect.top - 6}px`;
  $("floaters").appendChild(el);
  setTimeout(() => el.remove(), 1200);
}

export function shake(side) {
  const portrait = $(side === "player" ? "player-portrait" : "foe-portrait");
  portrait.classList.remove("shake");
  void portrait.offsetWidth;
  portrait.classList.add("shake");
}

export function showOverlay(html) {
  $("overlay-card").innerHTML = html;
  $("overlay").classList.remove("hidden");
}
export function hideOverlay() { $("overlay").classList.add("hidden"); }

export function titleHtml() {
  const legend = Object.values(SUITS).map((suit) =>
    `<div style="color:${suit.color};border-color:${suit.color}">${suit.glyph} ${suit.name}<br>
     <span style="font-weight:normal;font-size:13px;color:#f3e9d2">${suit.role}</span></div>`).join("");
  return `<h1>▲ EMBERFALL DUEL</h1>
    <div class="sub">A turn-based card duel against Vexalia, the Ash Oracle</div>
    <p>Both duelists start at <b>30 HP</b> with a 24-card deck. Energy grows 3 → 6, you draw 2 each turn,
    and Vexalia <b>always shows her intent</b> — shield, weaken, or race her before it lands.</p>
    <div class="suit-legend">${legend}</div>
    <p><b>Resonance:</b> 2nd card of a suit in a turn gains a bonus. <b>Prism:</b> 3 suits in a turn draws 1.
    Shield soaks damage, then halves. Burn ticks, venom pierces, thorns bite back.</p>
    <button class="big-btn" id="btn-start">⚔ Begin the Duel (Enter)</button>
    <p style="color:#a894c4;font-size:14px">Mouse or keys 1–7 to play · Enter ends turn · H help · M mute</p>`;
}

export function endHtml(state) {
  const won = state.winner === "player";
  const stats = [
    [`${state.round}`, "ROUNDS"],
    [`${state.player.cardsPlayed}`, "CARDS PLAYED"],
    [`${state.player.damageDealt}`, "DAMAGE DEALT"],
    [`${state.player.hp} HP`, "YOUR LIFE LEFT"],
  ].map(([v, k]) => `<div class="stat"><div class="v">${v}</div><div class="k">${k}</div></div>`).join("");
  return `<h2>${won ? "🏆 VICTORY — Ashes to Ashes" : "☾ DEFEAT — The Oracle Prevails"}</h2>
    <div class="sub">${won
      ? "Vexalia's ash scatters on the gale. The Emberfall is yours."
      : "Your ember fades, but every duel teaches the next hand."}</div>
    <div class="stats-row">${stats}</div>
    <button class="big-btn" id="btn-rematch">↻ Rematch (Enter)</button>`;
}

export function helpHtml() {
  return `<h2>How to Duel</h2>
    <div class="help-grid">
      <p><b>Goal:</b> drop Vexalia from 30 HP to 0 before she does the same to you.</p>
      <p><b>Turn:</b> energy refills (3, growing to 6), draw 2, play any cards you can afford, then End Turn.
      Shield soaks damage first and halves at the start of your next turn.</p>
      <p><b>Intent:</b> the banner under Vexalia names her strongest planned card, its suit and cost.
      Counter a big Ember hit with Tide shield or Grove Rootbind (weaken = −2 damage).</p>
      <p><b>Status:</b> ♨ Burn ticks at turn start (shield soaks it) · ✿ Venom pierces shield ·
      ❧ Thorns reflect damage · ↓ Weakened deals 2 less. Mending Rain cleanses burn &amp; venom.</p>
      <p><b>Combos:</b> Resonance — a 2nd card of the same suit in one turn gains a suit bonus.
      Prism — playing 3 different suits in one turn draws a card.</p>
      <p><b>Keys:</b> 1–7 play a card · Enter end turn / start / rematch · H help · M mute.</p>
    </div>
    <button class="big-btn" id="btn-close-help">Back to the Duel (H)</button>`;
}

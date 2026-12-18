// Emberfall Duel — game flow: title, player turns, Vexalia's animated turn, rematch, screenshot staging.
import { CARDS } from "./cards.js";
import { createGame, playCard, endPlayerTurn, endFoeTurn, aiStep, log } from "./engine.js";
import { render, floater, shake, showOverlay, hideOverlay, titleHtml, endHtml, helpHtml } from "./render.js";
import { sfx, toggleMute, isMuted } from "./audio.js";

let state = createGame();
const ui = { busy: false, overlay: "title", lastPlayed: null };
const $ = (id) => document.getElementById(id);
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

function draw() { render(state, ui); }

function reactToEvents(events, side) {
  for (const event of events) {
    if (event.type === "hurt") {
      floater(event.side, `−${event.amount} HP`, event.side === "player" ? "#ff8a8a" : "#ffd166");
      shake(event.side);
      sfx.hurt();
    }
    if (event.type === "soak") floater(event.side, `◐ −${event.amount}`, "#9be7f5");
    if (event.type === "resonance" || event.type === "prism") {
      floater(side, event.type === "prism" ? "PRISM! Draw 1" : "RESONANCE!", "#ffd166");
      sfx.combo();
    }
    if (event.type === "finish") sfx[event.winner === "player" ? "win" : "lose"]();
  }
}

function showEnd() {
  ui.overlay = "end";
  showOverlay(endHtml(state));
  $("btn-rematch").addEventListener("click", startDuel);
  draw();
}

function startDuel() {
  state = createGame();
  ui.busy = false;
  ui.overlay = null;
  ui.lastPlayed = null;
  hideOverlay();
  sfx.deal();
  draw();
}

function showTitle() {
  ui.overlay = "title";
  showOverlay(titleHtml());
  $("btn-start").addEventListener("click", startDuel);
  draw();
}

function toggleHelp() {
  if (ui.overlay === "help") {
    ui.overlay = null;
    hideOverlay();
  } else if (!ui.overlay) {
    ui.overlay = "help";
    showOverlay(helpHtml());
    $("btn-close-help").addEventListener("click", toggleHelp);
  }
  draw();
}

async function playerPlay(index) {
  if (ui.busy || ui.overlay || state.over || state.turn !== "player") return;
  const id = state.player.hand[index];
  if (!id) return;
  if (CARDS[id].cost > state.player.energy) { sfx.denied(); return; }
  const events = playCard(state, "player", index);
  ui.lastPlayed = { side: "player", cardId: id };
  sfx.play(CARDS[id].suit);
  if (CARDS[id].fx.shield) sfx.shield();
  if (CARDS[id].fx.heal) sfx.heal();
  reactToEvents(events, "player");
  draw();
  if (state.over) { await sleep(900); showEnd(); }
}

async function playerEndTurn() {
  if (ui.busy || ui.overlay || state.over || state.turn !== "player") return;
  ui.busy = true;
  sfx.turn();
  reactToEvents(endPlayerTurn(state), "foe");
  draw();
  await sleep(650);
  // Vexalia plays one card at a time so her intent and combos are readable.
  while (!state.over) {
    const before = [...state.foe.hand];
    const events = aiStep(state);
    if (!events) break;
    const playedId = before.find((id) => state.foe.hand.filter((h) => h === id).length < before.filter((h) => h === id).length);
    if (playedId) {
      ui.lastPlayed = { side: "foe", cardId: playedId };
      sfx.play(CARDS[playedId].suit);
    }
    reactToEvents(events, "foe");
    draw();
    await sleep(780);
  }
  if (state.over) { ui.busy = false; await sleep(700); showEnd(); return; }
  reactToEvents(endFoeTurn(state), "player");
  ui.busy = false;
  sfx.deal();
  draw();
  if (state.over) { await sleep(700); showEnd(); }
}

$("hand").addEventListener("click", (event) => {
  const button = event.target.closest(".card");
  if (button) playerPlay(Number(button.dataset.index));
});
$("btn-end").addEventListener("click", playerEndTurn);
$("btn-help").addEventListener("click", toggleHelp);
$("btn-restart").addEventListener("click", () => { if (ui.overlay !== "title") startDuel(); });
$("btn-mute").addEventListener("click", () => {
  $("btn-mute").textContent = toggleMute() ? "♪ Muted" : "♪ Sound on";
});

document.addEventListener("keydown", (event) => {
  const key = event.key.toLowerCase();
  if (key === "m") { $("btn-mute").textContent = toggleMute() ? "♪ Muted" : "♪ Sound on"; return; }
  if (key === "h") { toggleHelp(); return; }
  if (event.key === "Enter") {
    if (ui.overlay === "title" || ui.overlay === "end") startDuel();
    else if (!ui.overlay) playerEndTurn();
    return;
  }
  const n = Number(event.key);
  if (n >= 1 && n <= 7) playerPlay(n - 1);
});

// Deterministic staging for screenshots: ?shot=cover|title|win|loss
function stageShot(kind) {
  document.body.classList.add("shot");
  state = createGame(20261218);
  ui.lastPlayed = null;
  if (kind === "title") { showTitle(); return; }
  ui.overlay = null;
  hideOverlay();
  // A rich mid-duel: round 4, statuses up, intent telegraphed, combo half-built, 5 readable cards.
  state.round = 4;
  Object.assign(state.player, {
    hp: 21, shield: 6, thorns: 2, energy: 3, maxEnergy: 4,
    hand: ["meteor", "aegis", "cyclone", "venom", "mend"],
    playedSuits: ["ember", "tide"], cardsPlayed: 9, damageDealt: 17,
  });
  Object.assign(state.foe, {
    hp: 17, shield: 4, burn: 2, weakened: 1,
    hand: ["lance", "bulwark", "gust", "briar", "spark", "tailwind"],
    cardsPlayed: 8, damageDealt: 13,
  });
  state.player.deck = state.player.deck.slice(0, 9);
  state.foe.deck = state.foe.deck.slice(0, 10);
  state.player.discard = ["spark", "gust", "aegis", "pyre", "rootbind", "tailwind", "briar", "undertow", "lance"];
  state.foe.discard = ["spark", "aegis", "gust", "venom", "mend", "pyre", "updraft", "thornlash"];
  state.intent = { cardId: "lance", name: "Ashen Lance", suit: "ember", cost: 2, text: "Deal 5 damage." };
  state.log = [
    { text: "— Round 4: your turn —", kind: "turn" },
    { text: "Vexalia burns for 2.", kind: "foe" },
    { text: "You play Kindled Pyre (2⚡).", kind: "player" },
    { text: "Resonance! ember echoes with a bonus.", kind: "combo" },
    { text: "You play Tide Aegis (1⚡). Shield 6.", kind: "player" },
  ];
  ui.lastPlayed = { side: "player", cardId: "aegis" };
  if (kind === "win" || kind === "loss") {
    state.over = true;
    state.winner = kind === "win" ? "player" : "foe";
    state.round = 7;
    state.player.hp = kind === "win" ? 12 : 0;
    state.foe.hp = kind === "win" ? 0 : 9;
    state.player.cardsPlayed = 16;
    state.player.damageDealt = kind === "win" ? 38 : 27;
    log(state, kind === "win" ? "Vexalia's ash scatters — you win the duel!" : "Your ember fades. Vexalia wins this duel.", "big");
    ui.overlay = "end";
    showOverlay(endHtml(state));
    $("btn-rematch").addEventListener("click", startDuel);
  }
  draw();
}

const shot = new URLSearchParams(location.search).get("shot");
if (shot) stageShot(shot);
else showTitle();

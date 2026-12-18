// Emberfall Duel — card catalogue: four suits, twenty named cards, one 24-card deck.
export const SUITS = {
  ember: { name: "Ember", glyph: "▲", color: "#ff7a3c", dark: "#7a2a12", role: "Damage & burn" },
  tide:  { name: "Tide",  glyph: "●", color: "#39c2d7", dark: "#0f4a5c", role: "Shield & heal" },
  gale:  { name: "Gale",  glyph: "◆", color: "#ffd166", dark: "#7a5a10", role: "Draw & energy" },
  grove: { name: "Grove", glyph: "✿", color: "#7bd88a", dark: "#245c2e", role: "Thorns & venom" },
};

// Effect fields: dmg, burn, shield, heal, draw, energy, thorns, venom, weaken, pierce.
export const CARDS = {
  spark:      { id: "spark",      name: "Cinder Spark",    suit: "ember", cost: 1, icon: "✦", text: "Deal 3 damage.", fx: { dmg: 3 } },
  lance:      { id: "lance",      name: "Ashen Lance",     suit: "ember", cost: 2, icon: "➤", text: "Deal 5 damage.", fx: { dmg: 5 } },
  pyre:       { id: "pyre",       name: "Kindled Pyre",    suit: "ember", cost: 2, icon: "♨", text: "Deal 2 damage. Burn 3.", fx: { dmg: 2, burn: 3 } },
  meteor:     { id: "meteor",     name: "Emberfall",       suit: "ember", cost: 4, icon: "☄", text: "Deal 9 damage. Burn 2.", fx: { dmg: 9, burn: 2 } },
  backdraft:  { id: "backdraft",  name: "Backdraft",       suit: "ember", cost: 3, icon: "≋", text: "Deal 4 damage, +3 if foe burns.", fx: { dmg: 4, bonusBurning: 3 } },
  aegis:      { id: "aegis",      name: "Tide Aegis",      suit: "tide",  cost: 1, icon: "◐", text: "Gain 5 shield.", fx: { shield: 5 } },
  bulwark:    { id: "bulwark",    name: "Deep Bulwark",    suit: "tide",  cost: 3, icon: "⬢", text: "Gain 10 shield.", fx: { shield: 10 } },
  mend:       { id: "mend",       name: "Mending Rain",    suit: "tide",  cost: 2, icon: "☂", text: "Heal 5. Cleanse burn & venom.", fx: { heal: 5, cleanse: 1 } },
  undertow:   { id: "undertow",   name: "Undertow",        suit: "tide",  cost: 2, icon: "∿", text: "Deal 3 damage. Weaken foe 1.", fx: { dmg: 3, weaken: 1 } },
  moonwell:   { id: "moonwell",   name: "Moonwell",        suit: "tide",  cost: 3, icon: "☾", text: "Heal 4. Gain 6 shield.", fx: { heal: 4, shield: 6 } },
  gust:       { id: "gust",       name: "Quick Gust",      suit: "gale",  cost: 1, icon: "➶", text: "Deal 2 damage. Draw 1.", fx: { dmg: 2, draw: 1 } },
  updraft:    { id: "updraft",    name: "Updraft",         suit: "gale",  cost: 1, icon: "↟", text: "Gain 2 energy. Draw 1.", fx: { energy: 2, draw: 1 } },
  cyclone:    { id: "cyclone",    name: "Cyclone Cut",     suit: "gale",  cost: 3, icon: "◎", text: "Deal 6 damage. Draw 1.", fx: { dmg: 6, draw: 1 } },
  foresight:  { id: "foresight",  name: "Storm Foresight", suit: "gale",  cost: 2, icon: "◉", text: "Draw 3 cards.", fx: { draw: 3 } },
  tailwind:   { id: "tailwind",   name: "Tailwind",        suit: "gale",  cost: 0, icon: "»", text: "Gain 1 energy.", fx: { energy: 1 } },
  briar:      { id: "briar",      name: "Briar Ward",      suit: "grove", cost: 2, icon: "❧", text: "Gain 3 thorns, 3 shield.", fx: { thorns: 3, shield: 3 } },
  venom:      { id: "venom",      name: "Venom Bloom",     suit: "grove", cost: 2, icon: "✿", text: "Venom 3 (pierces shield).", fx: { venom: 3 } },
  thornlash:  { id: "thornlash",  name: "Thornlash",       suit: "grove", cost: 2, icon: "⌇", text: "Deal 4 damage. Gain 2 thorns.", fx: { dmg: 4, thorns: 2 } },
  rootbind:   { id: "rootbind",   name: "Rootbind",        suit: "grove", cost: 1, icon: "⚘", text: "Weaken foe 2. Gain 3 shield.", fx: { weaken: 2, shield: 3 } },
  worldroot:  { id: "worldroot",  name: "Worldroot Heart", suit: "grove", cost: 4, icon: "♣", text: "Heal 6. Gain 4 thorns.", fx: { heal: 6, thorns: 4 } },
};

// The shared 24-card deck recipe both duelists draw from (their own copy each).
export const DECK_RECIPE = [
  "spark", "spark", "lance", "pyre", "backdraft", "meteor",
  "aegis", "aegis", "bulwark", "mend", "undertow", "moonwell",
  "gust", "gust", "updraft", "cyclone", "foresight", "tailwind",
  "briar", "venom", "thornlash", "rootbind", "worldroot", "venom",
];

export function cardById(id) { return CARDS[id]; }
export function suitOf(card) { return SUITS[card.suit]; }

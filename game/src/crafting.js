// Emberfall Vale — crafting and building. Four recipes, each spending one
// resource to save another: a campfire buys warmth and safety at night, a
// lean-to buys slow healing, a torch buys portable light, and a spear buys the
// right to fight back. Buildings go down where the keeper stands.

import { CONFIG } from './config.js';
import { addFloater } from './world.js';

export const RECIPE_ORDER = ['campfire', 'shelter', 'torch', 'spear', 'beacon'];

export function canAfford(player, recipeKey) {
  const recipe = CONFIG.RECIPES[recipeKey];
  const inv = player.inventory;
  for (const [res, cost] of Object.entries(recipe)) {
    if (res === 'label' || res === 'key') continue;
    if ((inv[res] || 0) < cost) return false;
  }
  return true;
}

export function missingFor(player, recipeKey) {
  const recipe = CONFIG.RECIPES[recipeKey];
  const inv = player.inventory;
  const missing = [];
  for (const [res, cost] of Object.entries(recipe)) {
    if (res === 'label' || res === 'key') continue;
    if ((inv[res] || 0) < cost) missing.push(`${cost - (inv[res] || 0)} ${res}`);
  }
  return missing;
}

export function craft(player, world, recipeKey, audio) {
  if (!canAfford(player, recipeKey)) return false;
  const recipe = CONFIG.RECIPES[recipeKey];
  const inv = player.inventory;
  for (const [res, cost] of Object.entries(recipe)) {
    if (res === 'label' || res === 'key') continue;
    inv[res] -= cost;
  }
  if (recipeKey === 'campfire') {
    world.campfires.push({ x: player.x + 44 * player.facing, y: player.y + 30, lit: true, flicker: Math.random() * 10 });
    addFloater(world, player.x, player.y - 30, 'Campfire built!', '#ffb347');
    audio.fire();
  } else if (recipeKey === 'shelter') {
    world.shelters.push({ x: player.x + 52 * player.facing, y: player.y + 26 });
    addFloater(world, player.x, player.y - 30, 'Lean-to built!', '#b8e986');
  } else if (recipeKey === 'torch') {
    player.torchLit = true;
    inv.torch += 1;
    addFloater(world, player.x, player.y - 30, 'Torch lit!', '#ffd27a');
    audio.fire();
  } else if (recipeKey === 'spear') {
    player.spear = true;
    inv.spear += 1;
    addFloater(world, player.x, player.y - 30, 'Spear crafted!', '#cfd6de');
  } else if (recipeKey === 'beacon') {
    world.beacons.push({ x: player.x + 56 * player.facing, y: player.y + 34, lit: false, flicker: Math.random() * 10 });
    addFloater(world, player.x, player.y - 30, 'Beacon raised! Press K beside it to kindle.', '#ffd27a');
    audio.fire();
  }
  audio.craft();
  return true;
}

// Cooking: 3 raw berries become 2 cooked berries, but only beside a lit
// campfire — the fire is the second step of the food chain.
export function canCook(player, world) {
  return player.inventory.berries >= CONFIG.COOK_BERRIES_IN
    && nearCampfire(world, player.x, player.y);
}

export function cookBerries(player, world, audio) {
  if (!canCook(player, world)) return false;
  player.inventory.berries -= CONFIG.COOK_BERRIES_IN;
  player.inventory.cooked += CONFIG.COOK_BERRIES_OUT;
  addFloater(world, player.x, player.y - 30, `Cooked ${CONFIG.COOK_BERRIES_OUT} berries!`, '#ff9d5c');
  audio.fire();
  return true;
}

// The nearest unlit Beacon within kindling reach, or null.
export function nearBeacon(world, x, y) {
  for (const b of world.beacons) {
    if (!b.lit && Math.hypot(b.x - x, b.y - y) < 110) return b;
  }
  return null;
}

export function nearCampfire(world, x, y, radius) {
  for (const f of world.campfires) {
    if (Math.hypot(f.x - x, f.y - y) < (radius || CONFIG.CAMPFIRE_WARM_RADIUS)) return true;
  }
  return false;
}

export function nearShelter(world, x, y) {
  for (const s of world.shelters) {
    if (Math.hypot(s.x - x, s.y - y) < CONFIG.SHELTER_REGEN_RADIUS) return true;
  }
  return false;
}

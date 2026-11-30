// Emberfall Vale — crafting and building. Four recipes, each spending one
// resource to save another: a campfire buys warmth and safety at night, a
// lean-to buys slow healing, a torch buys portable light, and a spear buys the
// right to fight back. Buildings go down where the keeper stands.

import { CONFIG } from './config.js';
import { addFloater } from './world.js';

export const RECIPE_ORDER = ['campfire', 'shelter', 'torch', 'spear'];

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
  }
  audio.craft();
  return true;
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

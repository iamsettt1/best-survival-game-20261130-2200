// Emberfall Vale — the player: Asha, the lone keeper. Movement, the three
// survival meters (health, hunger, warmth), the inventory, and the slow
// trade-offs between them: hunger drains faster at night, cold drains health
// unless firelight is near, and a lean-to heals you while you rest by it.

import { CONFIG } from './config.js';

export function createPlayer(x, y) {
  return {
    x, y,
    vx: 0, vy: 0,
    radius: CONFIG.PLAYER_RADIUS,
    health: CONFIG.PLAYER_MAX_HEALTH,
    hunger: CONFIG.PLAYER_MAX_HUNGER,
    warmth: CONFIG.PLAYER_MAX_WARMTH,
    facing: 1, // -1 left, 1 right
    aimAngle: -Math.PI / 2,
    walkCycle: 0,
    moving: false,
    stepTimer: 0,
    swingTimer: 0,
    swingCooldown: 0,
    hurtFlash: 0,
    dead: false,
    torchLit: false,
    spear: false,
    inventory: { wood: 0, stone: 0, fiber: 0, berries: 0, cooked: 0, shards: 0, torch: 0, spear: 0 },
  };
}

export function movePlayer(player, input, dt) {
  const m = input.moving();
  const len = Math.hypot(m.x, m.y) || 1;
  const speed = CONFIG.PLAYER_SPEED;
  player.vx = (m.x / len) * speed;
  player.vy = (m.y / len) * speed;
  player.moving = m.x !== 0 || m.y !== 0;
  if (player.moving) {
    player.x += player.vx * dt;
    player.y += player.vy * dt;
    player.walkCycle += dt * 11;
    if (m.x !== 0) player.facing = m.x > 0 ? 1 : -1;
    player.stepTimer -= dt;
  }
  player.x = Math.max(24, Math.min(CONFIG.WORLD_W - 24, player.x));
  player.y = Math.max(24, Math.min(CONFIG.WORLD_H - 24, player.y));
  player.swingTimer = Math.max(0, player.swingTimer - dt);
  player.swingCooldown = Math.max(0, player.swingCooldown - dt);
  player.hurtFlash = Math.max(0, player.hurtFlash - dt);
}

export function updateSurvival(player, world, night, nearFire, nearShelter, dt) {
  if (player.dead) return;
  const hungerRate = night ? CONFIG.HUNGER_NIGHT : CONFIG.HUNGER_DAY;
  player.hunger = Math.max(0, player.hunger - hungerRate * dt);

  if (night) {
    if (nearFire || player.torchLit) {
      player.warmth = Math.min(CONFIG.PLAYER_MAX_WARMTH, player.warmth + CONFIG.WARMTH_DAY_REGEN * dt);
    } else {
      player.warmth = Math.max(0, player.warmth - CONFIG.WARMTH_NIGHT_DRAIN * dt);
    }
  } else {
    player.warmth = Math.min(CONFIG.PLAYER_MAX_WARMTH, player.warmth + CONFIG.WARMTH_DAY_REGEN * dt);
  }

  // Cold bites health once warmth is gone; starvation bites once hunger is gone.
  if (player.warmth <= 0) player.health -= CONFIG.COLD_HEALTH_DRAIN * dt;
  if (player.hunger <= 0) player.health -= CONFIG.STARVE_HEALTH_DRAIN * dt;
  // Resting by a lean-to slowly mends the keeper.
  if (nearShelter && player.health > 0) {
    player.health = Math.min(CONFIG.PLAYER_MAX_HEALTH, player.health + CONFIG.SHELTER_REGEN * dt);
  }
  if (player.health <= 0) {
    player.health = 0;
    player.dead = true;
  }
}

// Eat the best food on hand: a cooked berry first (worth far more than raw),
// otherwise a raw berry. Returns 'cooked', 'raw', or false.
export function eatBerry(player) {
  if (player.dead) return false;
  if (player.inventory.cooked > 0) {
    player.inventory.cooked -= 1;
    player.hunger = Math.min(CONFIG.PLAYER_MAX_HUNGER, player.hunger + CONFIG.COOKED_BERRY_HUNGER);
    player.health = Math.min(CONFIG.PLAYER_MAX_HEALTH, player.health + CONFIG.COOKED_BERRY_HEALTH);
    return 'cooked';
  }
  if (player.inventory.berries <= 0) return false;
  player.inventory.berries -= 1;
  player.hunger = Math.min(CONFIG.PLAYER_MAX_HUNGER, player.hunger + CONFIG.BERRY_HUNGER);
  player.health = Math.min(CONFIG.PLAYER_MAX_HEALTH, player.health + CONFIG.BERRY_HEALTH);
  return 'raw';
}

export function hurtPlayer(player, amount) {
  if (player.dead) return;
  player.health = Math.max(0, player.health - amount);
  player.hurtFlash = 0.35;
  if (player.health <= 0) player.dead = true;
}

export function inventoryCount(player) {
  const inv = player.inventory;
  return inv.wood + inv.stone + inv.fiber + inv.berries + inv.cooked + inv.shards;
}

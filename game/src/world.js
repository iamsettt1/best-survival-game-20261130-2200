// Emberfall Vale — vale generation and the day/night + weather clock. The world
// is a scatter of pines, stones, berry bushes and grass tufts around two ponds,
// laid out from a seed so a staged screenshot always shows the same vale.

import { CONFIG } from './config.js';
import { makeRng, pickInRange } from './random.js';

export function createWorld(seed) {
  const rng = makeRng(seed);
  const world = {
    seed,
    trees: [],
    stones: [],
    bushes: [],
    grass: [],
    ponds: [],
    campfires: [],
    shelters: [],
    floaters: [], // floating "+1 Wood" pickup text
    time: CONFIG.DAY_START, // fraction of the day, 0 = dawn
    rain: 0, // 0..1 rain strength
    rainTimer: pickInRange(rng, 12, 30),
    rainTarget: 0,
    day: 1,
  };

  const margin = 90;
  const scatter = (list, count, minR, maxR) => {
    for (let i = 0; i < count; i++) {
      list.push({
        x: pickInRange(rng, margin, CONFIG.WORLD_W - margin),
        y: pickInRange(rng, margin, CONFIG.WORLD_H - margin),
        r: pickInRange(rng, minR, maxR),
        hp: 0,
        maxHp: 0,
        sway: rng() * Math.PI * 2,
        tint: rng(),
      });
    }
  };
  scatter(world.trees, 90, 15, 24);
  scatter(world.stones, 42, 12, 22);
  scatter(world.bushes, 34, 13, 19);
  scatter(world.grass, 130, 6, 11);
  world.trees.forEach((t) => { t.hp = t.maxHp = CONFIG.TREE_HITS; });
  world.stones.forEach((s) => { s.hp = s.maxHp = CONFIG.STONE_HITS; });
  world.bushes.forEach((b) => { b.hp = b.maxHp = CONFIG.BUSH_HITS; b.berries = CONFIG.BUSH_BERRIES; });
  world.grass.forEach((g) => { g.hp = g.maxHp = CONFIG.GRASS_HITS; });
  world.ponds.push(
    { x: 420, y: 340, r: 130 },
    { x: 1980, y: 1420, r: 160 },
    { x: 1500, y: 380, r: 95 },
  );
  // Keep the keeper's spawn clearing open so no pine grows on top of them.
  const spawnX = CONFIG.WORLD_W / 2;
  const spawnY = CONFIG.WORLD_H / 2 + 40;
  const clearSpawn = (list) => list.filter((n) => Math.hypot(n.x - spawnX, n.y - spawnY) > 110);
  world.trees = clearSpawn(world.trees);
  world.stones = clearSpawn(world.stones);
  world.bushes = clearSpawn(world.bushes);
  world.grass = clearSpawn(world.grass);
  return world;
}

export function isNight(world) {
  return world.time >= CONFIG.NIGHT_START && world.time < CONFIG.NIGHT_END;
}

export function isDusk(world) {
  return world.time >= CONFIG.NIGHT_START - 0.05 && world.time < CONFIG.NIGHT_START + 0.06;
}

export function daylight(world) {
  // 1 at noon, 0 in deep night; smooth ramps at dawn and dusk.
  const t = world.time;
  if (t < 0.05) return 0.25 + t * 12; // dawn ramp
  if (t < CONFIG.NIGHT_START - 0.05) return 1;
  if (t < CONFIG.NIGHT_START + 0.06) return 1 - (t - (CONFIG.NIGHT_START - 0.05)) / 0.11;
  if (t < CONFIG.NIGHT_END) return 0;
  if (t < 1) return (t - CONFIG.NIGHT_END) / (1 - CONFIG.NIGHT_END) * 0.25;
  return 0.25;
}

export function clockLabel(world) {
  const hours = 6 + world.time * 24; // day runs 06:00 to 06:00
  const h = Math.floor(hours) % 24;
  const m = Math.floor((hours % 1) * 60);
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

export function updateWorldClock(world, dt, rng) {
  world.time += dt / CONFIG.DAY_LENGTH;
  if (world.time >= 1) {
    world.time -= 1;
    world.day += 1;
  }
  // Rain bands: pick a new target every so often, ease towards it.
  world.rainTimer -= dt;
  if (world.rainTimer <= 0) {
    world.rainTarget = rng() < CONFIG.RAIN_CHANCE ? pickInRange(rng, 0.4, 1) : 0;
    world.rainTimer = pickInRange(rng, CONFIG.RAIN_MIN, CONFIG.RAIN_MAX);
  }
  const speed = world.rainTarget > world.rain ? 0.25 : 0.12;
  world.rain += Math.sign(world.rainTarget - world.rain) * Math.min(Math.abs(world.rainTarget - world.rain), speed * dt);
  if (world.rain < 0.02) world.rain = 0;
}

export function addFloater(world, x, y, text, color) {
  world.floaters.push({ x, y, text, color: color || '#ffe9a8', life: 1.1, max: 1.1 });
}

export function updateFloaters(world, dt) {
  for (const f of world.floaters) {
    f.life -= dt;
    f.y -= 34 * dt;
  }
  world.floaters = world.floaters.filter((f) => f.life > 0);
}

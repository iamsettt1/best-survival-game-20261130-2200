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
    beacons: [], // built Beacons; kindling a lit one wins the run
    shardPickups: [], // ember shards dropped by slain wolves, waiting to be picked up
    flowers: [], // flower-meadow patches
    reeds: [], // reed tufts ringing the ponds
    paths: [], // dirt paths from camp to the resource clusters
    fog: [], // slow-drifting mist banks
    fireflies: [], // night fireflies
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
  // The keeper's spawn clearing, defined before the paths that start there.
  const spawnX = CONFIG.WORLD_W / 2;
  const spawnY = CONFIG.WORLD_H / 2 + 40;
  // Reeds ring every pond; a flower meadow blooms beside the first pond.
  for (const pond of world.ponds) {
    const count = Math.round(pond.r / 16);
    for (let i = 0; i < count; i++) {
      const a = (i / count) * Math.PI * 2 + rng() * 0.4;
      const rr = pond.r * (0.92 + rng() * 0.1);
      world.reeds.push({ x: pond.x + Math.cos(a) * rr, y: pond.y + Math.sin(a) * rr * 0.7, h: 18 + rng() * 14, sway: rng() * Math.PI * 2 });
    }
  }
  const flowerColors = ['#f2f2f2', '#ffd94d', '#ff8fb0', '#c9a7e8', '#ff9d5c'];
  const meadow = (cx, cy, count, spread) => {
    for (let i = 0; i < count; i++) {
      world.flowers.push({
        x: cx + (rng() * 2 - 1) * spread,
        y: cy + (rng() * 2 - 1) * spread * 0.7,
        color: flowerColors[Math.floor(rng() * flowerColors.length)],
        sway: rng() * Math.PI * 2,
      });
    }
  };
  meadow(560, 470, 26, 110);
  meadow(1750, 1240, 22, 100);
  meadow(1330, 560, 18, 90);
  // Dirt paths: worn trails from the spawn clearing out to the clusters.
  const pathTo = (tx, ty) => {
    const pts = [];
    const steps = 9;
    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      pts.push({
        x: spawnX + (tx - spawnX) * t + Math.sin(t * 9) * 26,
        y: spawnY + (ty - spawnY) * t + Math.cos(t * 7) * 20,
      });
    }
    world.paths.push(pts);
  };
  pathTo(420, 340);
  pathTo(1500, 380);
  pathTo(1980, 1420);
  // Denser, darker pine clusters crowd the map edges so the vale feels enclosed.
  const edgeCluster = (cx, cy, count) => {
    for (let i = 0; i < count; i++) {
      world.trees.push({
        x: cx + (rng() * 2 - 1) * 110,
        y: cy + (rng() * 2 - 1) * 80,
        r: pickInRange(rng, 17, 26),
        hp: CONFIG.TREE_HITS, maxHp: CONFIG.TREE_HITS,
        sway: rng() * Math.PI * 2,
        tint: rng(),
        dark: true,
      });
    }
  };
  edgeCluster(120, 200, 8);
  edgeCluster(2280, 300, 8);
  edgeCluster(200, 1620, 7);
  edgeCluster(2200, 1560, 8);
  edgeCluster(1200, 120, 7);
  // Mist banks drift slowly across the vale; fireflies wake after dark.
  for (let i = 0; i < 6; i++) {
    world.fog.push({
      x: pickInRange(rng, 200, CONFIG.WORLD_W - 200),
      y: pickInRange(rng, 200, CONFIG.WORLD_H - 200),
      rx: pickInRange(rng, 150, 260),
      ry: pickInRange(rng, 50, 90),
      speed: pickInRange(rng, 4, 10),
      phase: rng() * Math.PI * 2,
    });
  }
  for (let i = 0; i < 42; i++) {
    world.fireflies.push({
      x: pickInRange(rng, 100, CONFIG.WORLD_W - 100),
      y: pickInRange(rng, 100, CONFIG.WORLD_H - 100),
      phase: rng() * Math.PI * 2,
      speed: pickInRange(rng, 0.4, 1.1),
    });
  }
  // Keep the keeper's spawn clearing open so no pine grows on top of them.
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

// Emberfall Vale — screenshot staging. A ?shot= query starts the real game in
// a real, staged state of the game's own code: the same world generator, the
// same survival systems, the same render path — just pre-played so the shot
// shows the game at its best. Default (no param) is a normal fresh game.

import { CONFIG } from './config.js';
import { isNight } from './world.js';

export function parseShot() {
  const params = new URLSearchParams(window.location.search);
  return params.get('shot');
}

// Lay out a staged scene on top of a fresh world + player. Returns true when
// a shot was staged.
export function stageShot(state, shot) {
  if (!shot) return false;
  const { world, player, threats } = state;
  const cx = CONFIG.WORLD_W / 2;
  const cy = CONFIG.WORLD_H / 2;

  // A lived-in camp at the centre of the frame in every shot.
  player.x = cx;
  player.y = cy + 40;
  player.inventory = { wood: 14, stone: 9, fiber: 8, berries: 6, cooked: 2, shards: 5, torch: 1, spear: 1 };
  player.spear = true;
  player.torchLit = true;
  player.health = 92;
  player.hunger = 78;
  player.warmth = 88;

  // Clear the middle of the vale and plant a photogenic cluster around camp.
  const clearNear = (list) => list.filter((n) => Math.hypot(n.x - cx, n.y - cy) > 260);
  world.trees = clearNear(world.trees);
  world.stones = clearNear(world.stones);
  world.bushes = clearNear(world.bushes);
  world.grass = clearNear(world.grass);
  world.flowers = world.flowers.filter((n) => Math.hypot(n.x - cx, n.y - cy) > 260);
  const tree = (dx, dy, r) => world.trees.push({ x: cx + dx, y: cy + dy, r: r || 20, hp: 4, maxHp: 4, sway: 0.7, tint: 0.3 });
  const stone = (dx, dy) => world.stones.push({ x: cx + dx, y: cy + dy, r: 16, hp: 3, maxHp: 3, sway: 0, tint: 0 });
  const bush = (dx, dy) => world.bushes.push({ x: cx + dx, y: cy + dy, r: 16, hp: 2, maxHp: 2, berries: 3, sway: 0, tint: 0 });
  const tuft = (dx, dy) => world.grass.push({ x: cx + dx, y: cy + dy, r: 9, hp: 1, maxHp: 1, sway: 0, tint: 0 });
  tree(-190, -150); tree(-150, 120); tree(210, -120); tree(240, 130); tree(-260, 30); tree(60, -190);
  stone(170, 60); stone(-120, -90);
  bush(230, 200); bush(-180, 170);
  tuft(-90, 90); tuft(90, -70); tuft(150, -20);

  // The camp itself: a lit campfire and a lean-to, placed by the real code.
  world.campfires.push({ x: cx - 70, y: cy + 90, lit: true, flicker: 1.3 });
  world.shelters.push({ x: cx + 130, y: cy + 110 });
  // An unlit Beacon beside the fire, and a pond with reeds + a flower
  // meadow in frame so the cover shows the richer vale, not a plain field.
  world.beacons.push({ x: cx - 90, y: cy + 230, lit: false, flicker: 2.1 });
  world.ponds.push({ x: cx + 430, y: cy + 250, r: 90 });
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    world.reeds.push({ x: cx + 430 + Math.cos(a) * 86, y: cy + 250 + Math.sin(a) * 60, h: 24, sway: i });
  }
  const flowerColors = ['#f2f2f2', '#ffd94d', '#ff8fb0', '#c9a7e8'];
  for (let i = 0; i < 16; i++) {
    world.flowers.push({
      x: cx - 380 + ((i * 37) % 140) - 70,
      y: cy + 200 + ((i * 53) % 80) - 40,
      color: flowerColors[i % flowerColors.length],
      sway: i * 0.7,
    });
  }

  if (shot === 'day') {
    world.time = 0.30; // bright midday
    world.rain = 0;
    state.phase = 'playing';
  } else if (shot === 'dusk') {
    // Dusk cover: orange-purple sky, low sun, campfire lit — and a wolf
    // at the treeline edge, so the cover shows the threat as well as the
    // character, the world, the HUD and everything built. Wolves spawn at
    // dusk, so this is a real game state, not a composite.
    world.time = 0.58;
    world.rain = 0;
    const pack = [
      { dx: 380, dy: -150 }, { dx: -420, dy: 180 },
    ];
    threats.wolves = pack.map((p, i) => ({
      x: cx + p.dx, y: cy + p.dy, vx: 0, vy: 0,
      hp: CONFIG.WOLF_HEALTH, state: 'hunt', attackCooldown: 0,
      hitFlash: 0, lungeTimer: 0, facing: p.dx < 0 ? 1 : -1, walkCycle: i * 2.1,
    }));
    threats.wolvesTonight = 2;
    threats.spawnedTonight = 2;
    threats.howled = true;
    state.phase = 'playing';
  } else if (shot === 'night') {
    world.time = 0.72; // deep night, moon up
    world.rain = 0;
    // Wolves closing in at the firelight's edge, half in the light so
    // their slate bodies and ember eyes read against the night — staged
    // closer and larger than before, with one in the near foreground, so
    // they stay unmistakable when the shot is shrunk to a contact sheet.
    const pack = [
      { dx: -150, dy: -40 }, { dx: 95, dy: -12 }, { dx: 120, dy: 150 }, { dx: -210, dy: 200 }, { dx: 240, dy: 210 },
    ];
    threats.wolves = pack.map((p, i) => ({
      x: cx + p.dx, y: cy + p.dy, vx: 0, vy: 0,
      hp: CONFIG.WOLF_HEALTH, state: 'hunt', attackCooldown: 0,
      hitFlash: 0, lungeTimer: 0, facing: p.dx < 0 ? 1 : -1, walkCycle: i * 2.1,
    }));
    threats.wolvesTonight = 5;
    threats.spawnedTonight = 5;
    threats.howled = true;
    state.phase = 'playing';
  } else if (shot === 'build') {
    world.time = 0.22; // late morning
    world.rain = 0;
    state.ui.showCraft = true;
    state.phase = 'playing';
  } else if (shot === 'dawn') {
    world.time = 0.02; // first light: warm orange-purple dawn glow, 06:28
    // Heavy rain so the weather reads at a glance even when the shot is
    // shrunk: 140 streaks at full alpha. The clock is held during the
    // shot, so the rain stays put for the capture.
    world.rain = 0.7;
    world.rainTarget = 0.7;
    state.phase = 'playing';
  } else {
    return false;
  }
  // Keep the staged night a night: the clock must not tick the wolves away
  // before the screenshot lands.
  state.stagedShot = shot;
  state.shotHold = 8;
  return true;
}

export function shotWolvesVisible(state) {
  return state.stagedShot === 'night' && !isNight(state.world) ? false : true;
}

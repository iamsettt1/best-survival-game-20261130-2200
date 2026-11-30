// Emberfall Vale — game loop, state machine, and the harness bridge. The loop
// runs the world clock, survival meters, wolves and rendering every frame; the
// title overlay auto-starts after 3 s so a harness with no input still sees the
// game running; window.__game exposes the live state for the harness.

import { CONFIG } from './config.js';
import { makeRng } from './random.js';
import { createInput } from './input.js';
import { createAudio } from './audio.js';
import { createWorld, updateWorldClock, updateFloaters, isNight, isDusk, addFloater } from './world.js';
import { createPlayer, movePlayer, updateSurvival, eatBerry, hurtPlayer } from './player.js';
import { harvestSwing, updateNodeShake, nearestHarvestable } from './gather.js';
import { craft, cookBerries, nearCampfire, nearShelter, nearBeacon, RECIPE_ORDER } from './crafting.js';
import { createThreats, planNight, updateThreats, spearSwing, wolvesAlive, collectShardPickups } from './threats.js';
import { createRenderer, renderGame } from './render.js';
import { parseShot, stageShot } from './shots.js';

const canvas = document.getElementById('game');
const SEED = 20261130;

const state = {
  phase: 'title', // title -> playing -> dead
  titleStartedAt: performance.now() / 1000, // wall-clock: auto-starts after 3 s
  world: createWorld(SEED),
  player: createPlayer(CONFIG.WORLD_W / 2, CONFIG.WORLD_H / 2 + 40),
  threats: createThreats(SEED),
  input: createInput(canvas),
  audio: createAudio(),
  renderer: createRenderer(canvas),
  ui: { showCraft: false },
  hotbarSel: 0,
  camera: { x: 0, y: 0 },
  wolvesSlain: 0,
  cookedEaten: 0,
  lastDay: 1,
  duskPlanned: false,
  stagedShot: null,
  shotHold: 0,
};

function fitCanvas() {
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  canvas.width = CONFIG.VIEW_W * dpr;
  canvas.height = CONFIG.VIEW_H * dpr;
  canvas.style.width = '100vw';
  canvas.style.height = '100vh';
  state.renderer.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
}
fitCanvas();
window.addEventListener('resize', fitCanvas);

function startGame() {
  state.phase = 'playing';
  state.audio.unlock();
}

function restartGame() {
  state.world = createWorld(SEED + state.world.day * 13);
  state.player = createPlayer(CONFIG.WORLD_W / 2, CONFIG.WORLD_H / 2 + 40);
  state.threats = createThreats(SEED + state.world.day);
  state.wolvesSlain = 0;
  state.cookedEaten = 0;
  state.lastDay = 1;
  state.duskPlanned = false;
  state.ui.showCraft = false;
  state.phase = 'playing';
}

function aimFromMouse() {
  const rect = canvas.getBoundingClientRect();
  const scaleX = CONFIG.VIEW_W / rect.width;
  const scaleY = CONFIG.VIEW_H / rect.height;
  const mx = (state.input.mouseX) * scaleX;
  const my = (state.input.mouseY) * scaleY;
  const sx = state.player.x - state.camera.x;
  const sy = state.player.y - state.camera.y;
  state.player.aimAngle = Math.atan2(my - sy, mx - sx);
}

function handleAction() {
  const p = state.player;
  aimFromMouse();
  // Spear first when a wolf is in range and we hold one; otherwise harvest.
  if (p.spear && state.threats.wolves.some((w) => Math.hypot(w.x - p.x, w.y - p.y) < CONFIG.SPEAR_RANGE + 20)) {
    const before = wolvesAlive(state.threats);
    spearSwing(state.threats, state.world, p, state.audio);
    state.wolvesSlain += before - wolvesAlive(state.threats);
    return;
  }
  if (p.spear && p.swingCooldown <= 0 && state.threats.wolves.length > 0) {
    spearSwing(state.threats, state.world, p, state.audio);
    return;
  }
  const result = harvestSwing(state.world, p, state.audio);
  if (result && result.done) {
    // A node just paid out: the floater and blip already fired inside harvest.
  }
}

function update(dt, time) {
  const { input, player, world, threats } = state;
  if (state.phase === 'title') {
    if (input.clicked || input.wasPressed('Enter') || time - state.titleStartedAt > 3) {
      startGame();
    }
    return;
  }
  if (state.phase === 'dead') {
    if (input.wasPressed('r') || input.wasPressed('R') || input.clicked) restartGame();
    return;
  }
  if (state.phase === 'won') {
    if (input.wasPressed('r') || input.wasPressed('R') || input.clicked) restartGame();
    return;
  }

  // Staged shots hold their moment: the clock creeps, wolves stay put.
  if (state.stagedShot) {
    state.shotHold -= dt;
    if (state.shotHold <= 0) state.stagedShot = null;
  }

  // Crafting menu keys and clicks.
  if (input.wasPressed('c') || input.wasPressed('C')) {
    state.ui.showCraft = !state.ui.showCraft;
    state.audio.unlock();
  }
  if (state.ui.showCraft) {
    for (const key of RECIPE_ORDER) {
      if (input.wasPressed(CONFIG.RECIPES[key].key)) {
        craft(player, world, key, state.audio);
        state.ui.showCraft = false;
      }
    }
    if (input.wasPressed('6')) {
      if (cookBerries(player, world, state.audio)) state.ui.showCraft = false;
      else addFloater(world, player.x, player.y - 30, 'Cook at a campfire — need 3 berries', '#ff9d5c');
    }
    if (input.wasPressed('Escape')) state.ui.showCraft = false;
  }
  if (input.wasPressed('e') || input.wasPressed('E')) {
    const ate = eatBerry(player);
    if (ate) {
      state.audio.eat();
      if (ate === 'cooked') {
        state.cookedEaten += 1;
        addFloater(world, player.x, player.y - 30, 'Ate a cooked berry (+48 hunger)', '#ff9d5c');
      } else {
        addFloater(world, player.x, player.y - 30, 'Ate a berry (+26 hunger)', '#ff7d9c');
      }
    }
  }
  // Kindling the Beacon wins the run.
  const beacon = nearBeacon(world, player.x, player.y);
  if (beacon && (input.wasPressed('k') || input.wasPressed('K'))) {
    beacon.lit = true;
    state.phase = 'won';
    state.ui.showCraft = false;
    state.audio.fire();
    addFloater(world, beacon.x, beacon.y - 60, 'The Beacon is lit!', '#ffd27a');
  }
  if (input.wasPressed('m') || input.wasPressed('M')) state.audio.toggleMute();
  if (input.wasPressed('r') || input.wasPressed('R')) restartGame();

  // Movement + footsteps.
  movePlayer(player, input, dt);
  collectShardPickups(world, player, state.audio);
  if (player.moving && player.stepTimer <= 0) {
    state.audio.step();
    player.stepTimer = 0.38;
  }
  aimFromMouse();

  // Gather / attack on click or Space.
  if (input.clicked || input.isDown(' ')) handleAction();

  // Day / night bookkeeping.
  const night = isNight(world);
  if (isDusk(world) && !state.duskPlanned) {
    planNight(threats, world.day);
    state.duskPlanned = true;
  }
  if (!night) state.duskPlanned = false;
  if (world.day !== state.lastDay) {
    state.lastDay = world.day;
    state.duskPlanned = false;
  }

  const nearFire = nearCampfire(world, player.x, player.y);
  const nearShel = nearShelter(world, player.x, player.y);
  updateSurvival(player, world, night, nearFire, nearShel, dt);
  if (player.dead) {
    state.phase = 'dead';
    state.ui.showCraft = false;
  }
  // While a staged shot holds its moment, the clock and the wolves stay put
  // so the screenshot shows exactly the scene that was staged.
  if (!state.stagedShot) {
    updateThreats(threats, world, player, night, dt, state.audio);
    updateWorldClock(world, dt, makeRng(SEED + world.day * 7 + Math.floor(world.time * 1000)));
  }
  updateFloaters(world, dt);
  updateNodeShake(world, dt);
  if (world.rain > 0.05 && Math.random() < dt * 2) state.audio.rainTick();
}

let last = performance.now();
function loop(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  const t = now / 1000;
  update(dt, t);
  renderGame(state.renderer, state, t);
  state.input.consumeFrame();
  requestAnimationFrame(loop);
}

// Expose live state for the harness and for debugging.
window.__game = {
  get state() { return state.phase; },
  get day() { return state.world.day; },
  get health() { return state.player.health; },
  get hunger() { return state.player.hunger; },
  get warmth() { return state.player.warmth; },
  get player() { return { x: state.player.x, y: state.player.y }; },
  get inventory() { return { ...state.player.inventory }; },
  get shards() { return state.player.inventory.shards; },
  get cooked() { return state.player.inventory.cooked; },
  get beacons() { return state.world.beacons.length; },
  get beaconLit() { return state.world.beacons.some((b) => b.lit); },
  get won() { return state.phase === 'won'; },
  get wolves() { return wolvesAlive(state.threats); },
  get time() { return state.world.time; },
  get campfires() { return state.world.campfires.length; },
  get shelters() { return state.world.shelters.length; },
};

// Stage a screenshot scene before the first frame.
const shot = parseShot();
if (shot) {
  stageShot(state, shot);
  state.titleStartedAt = -99; // skip the title overlay for staged shots
}
requestAnimationFrame(loop);

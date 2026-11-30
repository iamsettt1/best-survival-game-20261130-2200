// Emberfall Vale — the ember-wolves. They spawn at the vale's edge at dusk and
// hunt the keeper: stalking in from the dark, lunging when close, and fleeing
// from campfire light. At dawn they melt back into the pines. A howl warns the
// player the moment the first wolf of the night appears.

import { CONFIG } from './config.js';
import { makeRng, pickInRange } from './random.js';
import { hurtPlayer } from './player.js';
import { nearCampfire } from './crafting.js';
import { addFloater } from './world.js';

// A slain ember-wolf leaves one ember shard on the ground: walk over it to
// pick it up. Five shards raise the Beacon that wins the run.
export function dropEmberShard(world, x, y) {
  world.shardPickups.push({ x, y, bob: Math.random() * Math.PI * 2 });
  addFloater(world, x, y - 24, '+1 Ember Shard', '#ff7a1a');
}

export function collectShardPickups(world, player, audio) {
  let got = 0;
  world.shardPickups = world.shardPickups.filter((s) => {
    if (Math.hypot(s.x - player.x, s.y - player.y) < 46) {
      player.inventory.shards += 1;
      got += 1;
      return false;
    }
    return true;
  });
  if (got > 0) {
    addFloater(world, player.x, player.y - 30, `+${got} Ember Shard${got > 1 ? 's' : ''}!`, '#ff7a1a');
    audio.pickup();
  }
  return got;
}

export function createThreats(seed) {
  return {
    wolves: [],
    rng: makeRng(seed + 777),
    spawnedTonight: 0,
    wolvesTonight: 0,
    howled: false,
    nightCount: 0,
  };
}

export function planNight(threats, day) {
  threats.nightCount = day;
  threats.wolvesTonight = CONFIG.WOLF_SPAWN_DUSK + Math.max(0, day - 1) * CONFIG.WOLF_SPAWN_PER_NIGHT;
  threats.spawnedTonight = 0;
  threats.howled = false;
}

function spawnWolf(threats, world, player) {
  const angle = threats.rng() * Math.PI * 2;
  const dist = pickInRange(threats.rng, 700, 900);
  const x = Math.max(40, Math.min(CONFIG.WORLD_W - 40, player.x + Math.cos(angle) * dist));
  const y = Math.max(40, Math.min(CONFIG.WORLD_H - 40, player.y + Math.sin(angle) * dist));
  threats.wolves.push({
    x, y, vx: 0, vy: 0,
    hp: CONFIG.WOLF_HEALTH,
    state: 'stalk', // stalk -> hunt -> lunge -> flee
    attackCooldown: 0,
    hitFlash: 0,
    lungeTimer: 0,
    facing: 1,
    walkCycle: threats.rng() * 10,
  });
  threats.spawnedTonight += 1;
}

export function updateThreats(threats, world, player, night, dt, audio) {
  const rng = threats.rng;
  // Spawn the night's pack across the first seconds of dusk.
  if (night && threats.spawnedTonight < threats.wolvesTonight) {
    threats.spawnTimer = (threats.spawnTimer || 0) - dt;
    if (threats.spawnTimer <= 0) {
      spawnWolf(threats, world, player);
      threats.spawnTimer = pickInRange(rng, 2.5, 5);
      if (!threats.howled) {
        threats.howled = true;
        audio.howl();
      }
    }
  }
  // Dawn sends the pack home.
  if (!night && CONFIG.WOLF_DESPAWN_DAWN) {
    threats.wolves = [];
  }

  for (const w of threats.wolves) {
    w.attackCooldown = Math.max(0, w.attackCooldown - dt);
    w.hitFlash = Math.max(0, w.hitFlash - dt);
    w.lungeTimer = Math.max(0, w.lungeTimer - dt);
    const dx = player.x - w.x;
    const dy = player.y - w.y;
    const dist = Math.hypot(dx, dy) || 1;
    const nearFire = nearCampfire(world, w.x, w.y, CONFIG.WOLF_FIRE_FLEE_RADIUS);
    const nearTorch = player.torchLit && dist < 130;

    if ((nearFire || nearTorch) && w.state !== 'flee') w.state = 'flee';
    if (w.state === 'flee' && !nearFire && !nearTorch && dist > 320) w.state = 'stalk';

    let speed = CONFIG.WOLF_STALK_SPEED;
    let tx = dx / dist;
    let ty = dy / dist;
    if (w.state === 'hunt' || (w.state === 'stalk' && dist < 420)) {
      w.state = 'hunt';
      speed = CONFIG.WOLF_SPEED;
    }
    if (w.state === 'flee') {
      speed = CONFIG.WOLF_SPEED * 1.15;
      tx = -tx; ty = -ty;
    }
    if (w.lungeTimer > 0) speed *= 1.9;
    w.x += tx * speed * dt;
    w.y += ty * speed * dt;
    w.x = Math.max(20, Math.min(CONFIG.WORLD_W - 20, w.x));
    w.y = Math.max(20, Math.min(CONFIG.WORLD_H - 20, w.y));
    w.facing = dx >= 0 ? 1 : -1;
    w.walkCycle += dt * 9;

    // Bite when close enough, then back off to lunge again.
    if (dist < CONFIG.PLAYER_RADIUS + CONFIG.WOLF_RADIUS + 6 && w.attackCooldown <= 0 && !player.dead) {
      hurtPlayer(player, CONFIG.WOLF_DAMAGE);
      audio.hurt();
      w.attackCooldown = CONFIG.WOLF_ATTACK_COOLDOWN;
      w.lungeTimer = 0.5;
      w.x -= tx * 30;
      w.y -= ty * 30;
    }
  }
}

// Spear swing: hits every wolf inside the arc in front of the player.
export function spearSwing(threats, world, player, audio) {
  if (!player.spear || player.swingCooldown > 0) return 0;
  player.swingCooldown = CONFIG.SWING_COOLDOWN;
  player.swingTimer = 0.28;
  audio.swing();
  let hits = 0;
  for (const w of threats.wolves) {
    const dx = w.x - player.x;
    const dy = w.y - player.y;
    const dist = Math.hypot(dx, dy);
    if (dist > CONFIG.SPEAR_RANGE + CONFIG.WOLF_RADIUS) continue;
    const ang = Math.atan2(dy, dx);
    let diff = Math.abs(ang - player.aimAngle);
    if (diff > Math.PI) diff = Math.PI * 2 - diff;
    if (diff > CONFIG.SPEAR_ARC) continue;
    w.hp -= CONFIG.SPEAR_DAMAGE;
    w.hitFlash = 0.3;
    const kb = CONFIG.SPEAR_KNOCKBACK;
    w.x += (dx / (dist || 1)) * kb * 0.12;
    w.y += (dy / (dist || 1)) * kb * 0.12;
    w.state = 'flee';
    w.lungeTimer = 0;
    audio.hit();
    hits += 1;
  }
  let slain = 0;
  threats.wolves = threats.wolves.filter((w) => {
    if (w.hp > 0) return true;
    audio.wolfDie();
    dropEmberShard(world, w.x, w.y);
    slain += 1;
    return false;
  });
  threats.slainTotal = (threats.slainTotal || 0) + slain;
  return hits;
}

export function wolvesAlive(threats) {
  return threats.wolves.length;
}

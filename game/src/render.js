// Emberfall Vale — canvas drawing: the pine vale, Asha, the ember-wolves,
// firelight, rain, and the HUD in the same hand-drawn art as the world. The
// camera follows the keeper and the frame is composed so a screenshot reads
// at a glance: bars, inventory, clock, and the danger at the screen's edge.

import { CONFIG } from './config.js';
import { daylight, clockLabel, isNight } from './world.js';
import { RECIPE_ORDER } from './crafting.js';

const SKY = { day: '#8ec9e8', dusk: '#e8906b', night: '#0d1526' };

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  const light = document.createElement('canvas');
  light.width = CONFIG.VIEW_W;
  light.height = CONFIG.VIEW_H;
  const lctx = light.getContext('2d');
  return { canvas, ctx, light, lctx };
}

function lerpColor(a, b, t) {
  const pa = [1, 3, 5].map((i) => parseInt(a.slice(i, i + 2), 16));
  const pb = [1, 3, 5].map((i) => parseInt(b.slice(i, i + 2), 16));
  return `rgb(${pa.map((v, i) => Math.round(v + (pb[i] - v) * t)).join(',')})`;
}

function skyColor(world) {
  const t = world.time;
  if (t < CONFIG.NIGHT_START - 0.05) return lerpColor(SKY.day, SKY.dusk, Math.max(0, (t - 0.42) / 0.13));
  if (t < CONFIG.NIGHT_START + 0.06) return lerpColor(SKY.dusk, SKY.night, (t - (CONFIG.NIGHT_START - 0.05)) / 0.11);
  if (t < CONFIG.NIGHT_END) return SKY.night;
  return lerpColor(SKY.night, SKY.day, Math.min(1, (t - CONFIG.NIGHT_END) * 8));
}

function drawPine(ctx, x, y, r, sway, tint, hp, maxHp) {
  const lean = Math.sin(sway) * 2;
  ctx.save();
  ctx.translate(x, y);
  if (hp > 0 && hp < maxHp) ctx.translate(Math.sin(sway * 7) * 2, 0);
  // Trunk
  ctx.fillStyle = '#6b4a2f';
  ctx.fillRect(-4, -6, 8, 14);
  // Three stacked triangles, tinted per tree
  const greens = ['#2e6b34', '#357a3a', '#2a5f30'];
  const g = greens[Math.floor(tint * greens.length)];
  ctx.fillStyle = g;
  for (let i = 0; i < 3; i++) {
    const w = r * (1.15 - i * 0.28);
    const top = -r * 1.9 + i * r * 0.62;
    ctx.beginPath();
    ctx.moveTo(lean * (i + 1) * 0.4, top);
    ctx.lineTo(-w, top + r * 1.05);
    ctx.lineTo(w, top + r * 1.05);
    ctx.closePath();
    ctx.fill();
  }
  if (hp <= 0) {
    // Stump and fallen log where a chopped pine stood.
    ctx.fillStyle = '#7a5a38';
    ctx.beginPath();
    ctx.arc(0, 4, 9, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#5d4429';
    ctx.fillRect(8, 8, 26, 7);
  }
  ctx.restore();
}

function drawStone(ctx, x, y, r, hp) {
  ctx.fillStyle = hp > 0 ? '#8d99a5' : '#6d7780';
  ctx.beginPath();
  ctx.ellipse(x, y, r, r * 0.72, 0.3, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.25)';
  ctx.beginPath();
  ctx.ellipse(x - r * 0.3, y - r * 0.3, r * 0.45, r * 0.25, 0.3, 0, Math.PI * 2);
  ctx.fill();
  if (hp > 0) {
    ctx.fillStyle = '#5c6670';
    ctx.beginPath();
    ctx.arc(x + r * 0.35, y + r * 0.2, 3, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawBush(ctx, x, y, r, hp, berries) {
  ctx.fillStyle = '#3f7a3a';
  ctx.beginPath();
  ctx.arc(x - r * 0.4, y, r * 0.7, 0, Math.PI * 2);
  ctx.arc(x + r * 0.4, y, r * 0.7, 0, Math.PI * 2);
  ctx.arc(x, y - r * 0.4, r * 0.75, 0, Math.PI * 2);
  ctx.fill();
  if (hp > 0 && berries > 0) {
    ctx.fillStyle = '#e5486f';
    for (let i = 0; i < 5; i++) {
      const a = i * 1.256;
      ctx.beginPath();
      ctx.arc(x + Math.cos(a) * r * 0.55, y + Math.sin(a) * r * 0.45, 3.4, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

function drawGrass(ctx, x, y, r, hp) {
  if (hp <= 0) return;
  ctx.strokeStyle = '#5da244';
  ctx.lineWidth = 2;
  for (let i = -1; i <= 1; i++) {
    ctx.beginPath();
    ctx.moveTo(x + i * 5, y + 4);
    ctx.quadraticCurveTo(x + i * 6, y - r, x + i * 8, y - r - 3);
    ctx.stroke();
  }
}

function drawCampfire(ctx, f, time) {
  // Stone ring
  ctx.fillStyle = '#7d838c';
  for (let i = 0; i < 7; i++) {
    const a = (i / 7) * Math.PI * 2;
    ctx.beginPath();
    ctx.arc(f.x + Math.cos(a) * 20, f.y + Math.sin(a) * 12, 5, 0, Math.PI * 2);
    ctx.fill();
  }
  // Logs
  ctx.strokeStyle = '#6b4a2f';
  ctx.lineWidth = 5;
  ctx.beginPath(); ctx.moveTo(f.x - 12, f.y + 6); ctx.lineTo(f.x + 12, f.y - 4); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(f.x - 12, f.y - 4); ctx.lineTo(f.x + 12, f.y + 6); ctx.stroke();
  // Flame: three flickering tongues
  const fl = Math.sin(time * 9 + f.flicker) * 0.25 + 1;
  const flame = (w, h, color) => {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(f.x - w, f.y - 2);
    ctx.quadraticCurveTo(f.x - w * 0.7, f.y - h * 0.7, f.x, f.y - h * fl);
    ctx.quadraticCurveTo(f.x + w * 0.7, f.y - h * 0.7, f.x + w, f.y - 2);
    ctx.closePath();
    ctx.fill();
  };
  flame(15, 34, '#ff7a1a');
  flame(10, 26, '#ffb347');
  flame(5, 16, '#ffe9a8');
}

function drawShelter(ctx, s) {
  ctx.fillStyle = '#8a6b45';
  ctx.beginPath();
  ctx.moveTo(s.x - 46, s.y + 22);
  ctx.lineTo(s.x - 30, s.y - 30);
  ctx.lineTo(s.x + 34, s.y - 30);
  ctx.lineTo(s.x + 46, s.y + 22);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#5d4429';
  ctx.lineWidth = 3;
  for (let i = -2; i <= 2; i++) {
    ctx.beginPath();
    ctx.moveTo(s.x + i * 14, s.y - 30);
    ctx.lineTo(s.x + i * 18, s.y + 22);
    ctx.stroke();
  }
  ctx.fillStyle = '#3a2c1c';
  ctx.fillRect(s.x - 26, s.y - 8, 52, 30);
  ctx.fillStyle = '#c9a06a';
  ctx.font = 'bold 11px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('SHELTER', s.x, s.y + 38);
}

function drawWolf(ctx, w, time, fire) {
  ctx.save();
  ctx.translate(w.x, w.y);
  const bob = Math.sin(w.walkCycle) * 2;
  const flash = w.hitFlash > 0;
  // Ember glow: the wolves smoulder, so they read against the dark.
  const glow = ctx.createRadialGradient(0, 0, 4, 0, 0, 54);
  glow.addColorStop(0, 'rgba(255,90,26,0.45)');
  glow.addColorStop(1, 'rgba(255,90,26,0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(0, 0, 54, 0, Math.PI * 2);
  ctx.fill();
  // Light slate-blue/grey body with a dark outline, so the shape reads at night.
  const body = flash ? '#ffffff' : '#93a5c0';
  ctx.fillStyle = body;
  ctx.strokeStyle = '#222b3a';
  ctx.lineWidth = 2;
  // Body
  ctx.beginPath();
  ctx.ellipse(0, bob * 0.4, 22, 11, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  // Head
  ctx.beginPath();
  ctx.arc(20 * w.facing, -6 + bob * 0.4, 10, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  // Ear
  ctx.beginPath();
  ctx.moveTo(14 * w.facing, -14 + bob * 0.4);
  ctx.lineTo(18 * w.facing, -24 + bob * 0.4);
  ctx.lineTo(22 * w.facing, -13 + bob * 0.4);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  // Tail
  ctx.beginPath();
  ctx.moveTo(-20, 0);
  ctx.lineTo(-32, -8 + Math.sin(time * 3 + w.walkCycle) * 3);
  ctx.lineTo(-30, 4);
  ctx.closePath();
  ctx.fill();
  // Legs
  ctx.strokeStyle = flash ? '#ffffff' : '#7e90a8';
  ctx.lineWidth = 4;
  for (const lx of [-12, -4, 6, 14]) {
    ctx.beginPath();
    ctx.moveTo(lx, 6);
    ctx.lineTo(lx + Math.sin(w.walkCycle + lx) * 4, 14);
    ctx.stroke();
  }
  // Ember-orange rim on the side facing the campfire.
  if (fire && !flash) {
    const ang = Math.atan2(fire.y - w.y, fire.x - w.x);
    ctx.strokeStyle = 'rgba(255,150,50,0.95)';
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.ellipse(0, bob * 0.4, 22, 11, 0, ang - 0.85, ang + 0.85);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(20 * w.facing, -6 + bob * 0.4, 10, ang - 0.85, ang + 0.85);
    ctx.stroke();
  }
  // Glowing amber eyes: a soft halo, then two bright dots with hot cores.
  const eyeGlow = ctx.createRadialGradient(21 * w.facing, -8 + bob * 0.4, 1, 21 * w.facing, -8 + bob * 0.4, 15);
  eyeGlow.addColorStop(0, 'rgba(255,180,60,0.85)');
  eyeGlow.addColorStop(1, 'rgba(255,180,60,0)');
  ctx.fillStyle = eyeGlow;
  ctx.beginPath();
  ctx.arc(21 * w.facing, -8 + bob * 0.4, 15, 0, Math.PI * 2);
  ctx.fill();
  for (const [ex, ey, er] of [[24, -9, 3.4], [16, -10, 2.7]]) {
    ctx.fillStyle = '#ffd23e';
    ctx.beginPath();
    ctx.arc(ex * w.facing, ey + bob * 0.4, er, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fff6d8';
    ctx.beginPath();
    ctx.arc(ex * w.facing, ey + bob * 0.4, er * 0.55, 0, Math.PI * 2);
    ctx.fill();
  }
  // Health pips when hurt
  if (w.hp < CONFIG.WOLF_HEALTH) {
    ctx.fillStyle = '#ff5a5a';
    ctx.fillRect(-14, -30, 28 * (w.hp / CONFIG.WOLF_HEALTH), 3);
  }
  ctx.restore();
}

function drawPlayer(ctx, p, time) {
  ctx.save();
  ctx.translate(p.x, p.y);
  if (p.hurtFlash > 0 && Math.floor(time * 20) % 2 === 0) ctx.globalAlpha = 0.45;
  const bob = p.moving ? Math.sin(p.walkCycle) * 2.5 : Math.sin(time * 2) * 1;
  // Shadow
  ctx.fillStyle = 'rgba(0,0,0,0.25)';
  ctx.beginPath();
  ctx.ellipse(0, 16, 14, 5, 0, 0, Math.PI * 2);
  ctx.fill();
  // Legs
  ctx.strokeStyle = '#4a3220';
  ctx.lineWidth = 5;
  const legSwing = p.moving ? Math.sin(p.walkCycle) * 6 : 0;
  ctx.beginPath(); ctx.moveTo(-4, 2); ctx.lineTo(-4 + legSwing, 15); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(4, 2); ctx.lineTo(4 - legSwing, 15); ctx.stroke();
  // Cloak (ember-orange, the keeper's mark)
  ctx.fillStyle = '#c65a1e';
  ctx.beginPath();
  ctx.moveTo(0, -16 + bob * 0.3);
  ctx.lineTo(-13, 8);
  ctx.lineTo(13, 8);
  ctx.closePath();
  ctx.fill();
  // Head + hood + hair
  ctx.fillStyle = '#f0c08a';
  ctx.beginPath();
  ctx.arc(0, -20 + bob * 0.3, 9, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#c65a1e';
  ctx.beginPath();
  ctx.arc(0, -22 + bob * 0.3, 10, Math.PI * 0.9, Math.PI * 2.05);
  ctx.fill();
  ctx.fillStyle = '#5a3a22';
  ctx.fillRect(-9, -24 + bob * 0.3, 18, 4);
  // Spear in hand when crafted, angled by aim; swing arc while swinging
  if (p.spear) {
    const ang = p.swingTimer > 0
      ? p.aimAngle + (0.28 - p.swingTimer) * 9
      : p.aimAngle;
    ctx.save();
    ctx.rotate(ang);
    ctx.strokeStyle = '#8a6b45';
    ctx.lineWidth = 3.5;
    ctx.beginPath(); ctx.moveTo(-6, 0); ctx.lineTo(30, 0); ctx.stroke();
    ctx.fillStyle = '#cfd6de';
    ctx.beginPath();
    ctx.moveTo(30, 0); ctx.lineTo(40, -4); ctx.lineTo(40, 4);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
    if (p.swingTimer > 0) {
      ctx.strokeStyle = 'rgba(255,255,255,0.7)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(0, 0, 52, p.aimAngle - 0.9, p.aimAngle + 0.9);
      ctx.stroke();
    }
  }
  // Torch glow in hand
  if (p.torchLit) {
    ctx.fillStyle = '#ffb347';
    ctx.beginPath();
    ctx.arc(14 * p.facing, -6, 5 + Math.sin(time * 11) * 1.5, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawBar(ctx, x, y, w, h, frac, fill, label, text) {
  ctx.fillStyle = 'rgba(20,16,12,0.72)';
  ctx.beginPath();
  ctx.roundRect(x - 4, y - 4, w + 8, h + 8, 8);
  ctx.fill();
  ctx.fillStyle = '#2a2118';
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 5);
  ctx.fill();
  ctx.fillStyle = fill;
  if (frac > 0) {
    ctx.beginPath();
    ctx.roundRect(x, y, Math.max(6, w * frac), h, 5);
    ctx.fill();
  }
  ctx.fillStyle = '#fff8e8';
  ctx.font = 'bold 12px sans-serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, x + 8, y + h / 2 + 0.5);
  ctx.textAlign = 'right';
  ctx.fillText(text, x + w - 8, y + h / 2 + 0.5);
}

export function renderGame(r, state, time) {
  const { ctx, light, lctx } = r;
  const { world, player, threats, input, ui } = state;
  const W = CONFIG.VIEW_W;
  const H = CONFIG.VIEW_H;

  // Camera follows the keeper, clamped to the vale.
  const camX = Math.max(0, Math.min(CONFIG.WORLD_W - W, player.x - W / 2));
  const camY = Math.max(0, Math.min(CONFIG.WORLD_H - H, player.y - H / 2));
  state.camera = { x: camX, y: camY };

  ctx.save();
  ctx.clearRect(0, 0, W, H);
  // Sky-tinted ground
  const ground = daylight(world) > 0.6 ? '#7fae5a' : daylight(world) > 0.25 ? '#5d8a48' : '#2c4a33';
  ctx.fillStyle = ground;
  ctx.fillRect(0, 0, W, H);
  ctx.translate(-camX, -camY);

  // Ponds
  for (const pond of world.ponds) {
    ctx.fillStyle = daylight(world) > 0.25 ? '#5fa8c9' : '#1d3a52';
    ctx.beginPath();
    ctx.ellipse(pond.x, pond.y, pond.r, pond.r * 0.7, 0.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.35)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.ellipse(pond.x, pond.y, pond.r * 0.8, pond.r * 0.55, 0.2, 0.3, 1.4);
    ctx.stroke();
  }
  // Grass tufts
  for (const g of world.grass) drawGrass(ctx, g.x, g.y, g.r, g.hp);
  // Shelters and campfires sit under the actors
  for (const s of world.shelters) drawShelter(ctx, s);
  for (const f of world.campfires) drawCampfire(ctx, f, time);
  // Nodes, sorted by y so nearer things overlap correctly
  const nodes = [
    ...world.trees.map((n) => ({ n, k: 'tree' })),
    ...world.stones.map((n) => ({ n, k: 'stone' })),
    ...world.bushes.map((n) => ({ n, k: 'bush' })),
  ].sort((a, b) => a.n.y - b.n.y);
  for (const { n, k } of nodes) {
    if (k === 'tree') drawPine(ctx, n.x, n.y, n.r, n.sway + time * 0.4, n.tint, n.hp, n.maxHp);
    else if (k === 'stone') drawStone(ctx, n.x, n.y, n.r, n.hp);
    else drawBush(ctx, n.x, n.y, n.r, n.hp, n.berries);
  }
  // Wolves, then the keeper on top
  for (const w of threats.wolves) {
    let fire = null;
    let best = Infinity;
    for (const f of world.campfires) {
      const d = Math.hypot(f.x - w.x, f.y - w.y);
      if (d < best) { best = d; fire = f; }
    }
    drawWolf(ctx, w, time, fire);
  }
  if (!player.dead) drawPlayer(ctx, player, time);

  // Floating pickup text
  ctx.font = 'bold 15px sans-serif';
  ctx.textAlign = 'center';
  for (const f of world.floaters) {
    ctx.globalAlpha = Math.max(0, f.life / f.max);
    ctx.fillStyle = f.color;
    ctx.fillText(f.text, f.x, f.y);
  }
  ctx.globalAlpha = 1;
  ctx.restore();

  // ---- Light: darkness over everything, punched through by firelight ----
  const dark = 1 - daylight(world);
  if (dark > 0.03) {
    lctx.clearRect(0, 0, W, H);
    lctx.globalCompositeOperation = 'source-over';
    lctx.fillStyle = `rgba(8,12,30,${0.82 * dark})`;
    lctx.fillRect(0, 0, W, H);
    lctx.globalCompositeOperation = 'destination-out';
    const hole = (sx, sy, radius, strength) => {
      const g = lctx.createRadialGradient(sx, sy, 8, sx, sy, radius);
      g.addColorStop(0, `rgba(0,0,0,${strength})`);
      g.addColorStop(1, 'rgba(0,0,0,0)');
      lctx.fillStyle = g;
      lctx.beginPath();
      lctx.arc(sx, sy, radius, 0, Math.PI * 2);
      lctx.fill();
    };
    for (const f of world.campfires) hole(f.x - camX, f.y - camY, CONFIG.CAMPFIRE_LIGHT, 0.95);
    if (player.torchLit) hole(player.x - camX, player.y - camY, CONFIG.TORCH_LIGHT, 0.9);
    hole(player.x - camX, player.y - camY, 110, 0.55);
    ctx.drawImage(light, 0, 0);
    // Warm fire glow, additive
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (const f of world.campfires) {
      const flick = 0.75 + Math.sin(time * 9 + f.flicker) * 0.1;
      const g = ctx.createRadialGradient(f.x - camX, f.y - camY, 10, f.x - camX, f.y - camY, CONFIG.CAMPFIRE_LIGHT * 0.8);
      g.addColorStop(0, `rgba(255,150,40,${0.20 * flick})`);
      g.addColorStop(1, 'rgba(255,150,40,0)');
      ctx.fillStyle = g;
      ctx.fillRect(f.x - camX - 220, f.y - camY - 220, 440, 440);
    }
    ctx.restore();
  }

  // Sun / moon arc + stars at night
  if (dark > 0.25) {
    const moonX = W * 0.72;
    const moonY = 70;
    ctx.fillStyle = '#f4ead0';
    ctx.beginPath();
    ctx.arc(moonX, moonY, 26, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(200,190,160,0.6)';
    ctx.beginPath(); ctx.arc(moonX - 8, moonY - 4, 6, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(moonX + 7, moonY + 8, 4, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    for (let i = 0; i < 40; i++) {
      const sx = (i * 173.3) % W;
      const sy = (i * 97.7) % 180;
      ctx.globalAlpha = 0.3 + ((i * 37) % 10) / 18;
      ctx.fillRect(sx, sy, 2, 2);
    }
    ctx.globalAlpha = 1;
  } else if (daylight(world) > 0.6) {
    const sunX = W * (0.30 + world.time * 0.5);
    const sunY = 90;
    ctx.fillStyle = '#ffd94d';
    ctx.beginPath();
    ctx.arc(sunX, sunY, 28, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,217,77,0.7)';
    ctx.lineWidth = 4;
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      ctx.beginPath();
      ctx.moveTo(sunX + Math.cos(a) * 36, sunY + Math.sin(a) * 36);
      ctx.lineTo(sunX + Math.cos(a) * 48, sunY + Math.sin(a) * 48);
      ctx.stroke();
    }
  }

  // Rain: pale streaks, bright enough to read against the green vale.
  if (world.rain > 0.05) {
    ctx.strokeStyle = `rgba(200,220,245,${Math.min(0.55, 1.2 * world.rain)})`;
    ctx.lineWidth = 2;
    ctx.beginPath();
    for (let i = 0; i < 200 * world.rain; i++) {
      const rx = (i * 137.5 + time * 420) % (W + 40) - 20;
      const ry = (i * 89.3 + time * 900) % (H + 40) - 20;
      ctx.moveTo(rx, ry);
      ctx.lineTo(rx - 6, ry + 20);
    }
    ctx.stroke();
  }

  // Wolf warning vignette when a wolf is near
  const nearestWolf = threats.wolves.reduce((best, w) => {
    const d = Math.hypot(w.x - player.x, w.y - player.y);
    return best === null || d < best ? d : best;
  }, null);
  if (nearestWolf !== null && nearestWolf < 520) {
    const strength = (1 - nearestWolf / 520) * 0.5;
    const g = ctx.createRadialGradient(W / 2, H / 2, H * 0.42, W / 2, H / 2, H * 0.75);
    g.addColorStop(0, 'rgba(160,20,20,0)');
    g.addColorStop(1, `rgba(160,20,20,${strength})`);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = `rgba(255,90,40,${0.75 * strength + 0.1})`;
    ctx.font = 'bold 17px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('⚠ EMBER-WOLVES NEAR — STAY BY THE FIRE ⚠', W / 2, 56);
  }

  renderHud(ctx, state, time);
  if (ui.showCraft) renderCraftMenu(ctx, state);
  if (state.phase === 'title') renderTitle(ctx, state, time);
  if (state.phase === 'dead') renderGameOver(ctx, state);
}

function renderHud(ctx, state, time) {
  const { world, player } = state;
  const W = CONFIG.VIEW_W;
  // Top-left: title + day + clock; the box is sized to the measured line
  // so a long phase/weather label (e.g. "Dawn · 🌧 Rain") never clips.
  const phaseLabel = isNight(world) ? '🌙 Night'
    : world.time < 0.06 || world.time > 0.94 ? '🌅 Dawn'
    : world.time > 0.5 ? '🌆 Dusk' : '☀️ Day';
  const statusLine = `Day ${world.day}  ·  ${clockLabel(world)}  ·  ${phaseLabel}${world.rain > 0.05 ? '  ·  🌧 Rain' : ''}`;
  ctx.font = 'bold 15px sans-serif';
  const titleW = Math.max(268, Math.ceil(ctx.measureText(statusLine).width) + 28);
  ctx.fillStyle = 'rgba(20,16,12,0.72)';
  ctx.beginPath();
  ctx.roundRect(14, 12, titleW, 64, 10);
  ctx.fill();
  ctx.fillStyle = '#ffd27a';
  ctx.font = 'bold 19px Georgia, serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  ctx.fillText('EMBERFALL VALE', 26, 36);
  ctx.fillStyle = '#fff8e8';
  ctx.font = 'bold 15px sans-serif';
  ctx.fillText(statusLine, 26, 60);

  // Top-right: meters
  const bx = W - 268;
  drawBar(ctx, bx, 14, 250, 18, player.health / 100, '#e5484d', '♥ HEALTH', `${Math.ceil(player.health)}`);
  drawBar(ctx, bx, 40, 250, 18, player.hunger / 100, '#f5a623', '🍖 HUNGER', `${Math.ceil(player.hunger)}`);
  drawBar(ctx, bx, 66, 250, 18, player.warmth / 100, '#4db8e8', '🔥 WARMTH', `${Math.ceil(player.warmth)}`);

  // Bottom: hotbar inventory
  const slots = [
    { key: '🪵', label: 'Wood', n: player.inventory.wood },
    { key: '🪨', label: 'Stone', n: player.inventory.stone },
    { key: '🌿', label: 'Fiber', n: player.inventory.fiber },
    { key: '🫐', label: 'Berries', n: player.inventory.berries },
    { key: '🔥', label: 'Torch', n: player.inventory.torch },
    { key: '🔱', label: 'Spear', n: player.inventory.spear },
  ];
  const slotW = 92;
  const totalW = slots.length * slotW + (slots.length - 1) * 8;
  let x = (W - totalW) / 2;
  const y = CONFIG.VIEW_H - 62;
  ctx.textAlign = 'center';
  slots.forEach((s, i) => {
    ctx.fillStyle = i === state.hotbarSel ? 'rgba(255,210,122,0.9)' : 'rgba(20,16,12,0.78)';
    ctx.beginPath();
    ctx.roundRect(x, y, slotW, 50, 9);
    ctx.fill();
    ctx.strokeStyle = i === state.hotbarSel ? '#ffd27a' : 'rgba(255,248,232,0.35)';
    ctx.lineWidth = i === state.hotbarSel ? 2.5 : 1.5;
    ctx.stroke();
    ctx.font = '20px sans-serif';
    ctx.fillText(s.key, x + slotW / 2, y + 24);
    ctx.fillStyle = '#fff8e8';
    ctx.font = 'bold 12px sans-serif';
    ctx.fillText(`${s.label} ×${s.n}`, x + slotW / 2, y + 42);
    x += slotW + 8;
  });
  // Controls hint, top centre between the title panel and the meters
  ctx.fillStyle = 'rgba(20,16,12,0.6)';
  ctx.beginPath();
  ctx.roundRect(360, 14, 560, 24, 8);
  ctx.fill();
  ctx.fillStyle = '#fff8e8';
  ctx.font = '12px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('WASD move · Click / Space gather & attack · E eat berry · C craft (1-4) · M mute', 640, 30);
}

function renderCraftMenu(ctx, state) {
  const { player } = state;
  const W = CONFIG.VIEW_W;
  const menuW = 430;
  const menuH = 246;
  const x = (W - menuW) / 2;
  const y = 120;
  ctx.fillStyle = 'rgba(24,18,12,0.94)';
  ctx.beginPath();
  ctx.roundRect(x, y, menuW, menuH, 12);
  ctx.fill();
  ctx.strokeStyle = '#ffd27a';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = '#ffd27a';
  ctx.font = 'bold 19px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText('🔨 CRAFT — spend one resource, save another', W / 2, y + 32);
  ctx.font = '13px sans-serif';
  ctx.fillStyle = '#ffe9a8';
  ctx.fillText('Keys 1–4 or click a row · C closes', W / 2, y + 52);
  RECIPE_ORDER.forEach((key, i) => {
    const recipe = CONFIG.RECIPES[key];
    const ry = y + 66 + i * 42;
    const afford = (() => {
      const inv = player.inventory;
      return Object.entries(recipe).every(([res, cost]) => res === 'label' || res === 'key' || (inv[res] || 0) >= cost);
    })();
    ctx.fillStyle = afford ? 'rgba(255,210,122,0.22)' : 'rgba(255,255,255,0.06)';
    ctx.beginPath();
    ctx.roundRect(x + 14, ry, menuW - 28, 36, 8);
    ctx.fill();
    ctx.fillStyle = afford ? '#fff8e8' : '#b9ac96';
    ctx.font = 'bold 15px sans-serif';
    ctx.textAlign = 'left';
    const costs = Object.entries(recipe)
      .filter(([res]) => res !== 'label' && res !== 'key')
      .map(([res, cost]) => `${cost} ${res}`)
      .join(' + ');
    ctx.fillText(`[${recipe.key}] ${recipe.label}`, x + 26, ry + 23);
    ctx.textAlign = 'right';
    ctx.fillText(costs, x + menuW - 26, ry + 23);
  });
}

function renderTitle(ctx, state, time) {
  const W = CONFIG.VIEW_W;
  const H = CONFIG.VIEW_H;
  ctx.fillStyle = 'rgba(10,14,26,0.62)';
  ctx.fillRect(0, 0, W, H);
  const pulse = 0.75 + Math.sin(time * 3) * 0.25;
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd27a';
  ctx.font = 'bold 58px Georgia, serif';
  ctx.fillText('EMBERFALL VALE', W / 2, H / 2 - 90);
  ctx.fillStyle = '#fff8e8';
  ctx.font = '20px Georgia, serif';
  ctx.fillText('A lone keeper. A pine vale. One long night at a time.', W / 2, H / 2 - 52);
  ctx.font = '16px sans-serif';
  ctx.fillText('Gather wood, stone and berries by day — raise a campfire and a lean-to,', W / 2, H / 2 - 8);
  ctx.fillText('and hold off the ember-wolves through the night.', W / 2, H / 2 + 16);
  ctx.fillStyle = `rgba(255,233,168,${pulse})`;
  ctx.font = 'bold 22px sans-serif';
  ctx.fillText('Click or press Enter to begin', W / 2, H / 2 + 66);
  ctx.fillStyle = '#cfd6de';
  ctx.font = '14px sans-serif';
  ctx.fillText('WASD move · Click gather & attack · E eat · C craft · R restart', W / 2, H / 2 + 100);
}

function renderGameOver(ctx, state) {
  const W = CONFIG.VIEW_W;
  const H = CONFIG.VIEW_H;
  ctx.fillStyle = 'rgba(20,8,8,0.72)';
  ctx.fillRect(0, 0, W, H);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ff6b5e';
  ctx.font = 'bold 52px Georgia, serif';
  ctx.fillText('THE VALE CLAIMS YOU', W / 2, H / 2 - 60);
  ctx.fillStyle = '#fff8e8';
  ctx.font = '20px Georgia, serif';
  const { world, player } = state;
  ctx.fillText(`Asha survived ${world.day - 1} day${world.day - 1 === 1 ? '' : 's'} and gathered ${player.inventory.wood + player.inventory.stone + player.inventory.fiber + player.inventory.berries} resources.`, W / 2, H / 2 - 16);
  ctx.fillText(`Wolves slain: ${state.wolvesSlain} · Campfires built: ${world.campfires.length}`, W / 2, H / 2 + 14);
  ctx.fillStyle = '#ffd27a';
  ctx.font = 'bold 22px sans-serif';
  ctx.fillText('Press R to try again', W / 2, H / 2 + 62);
}

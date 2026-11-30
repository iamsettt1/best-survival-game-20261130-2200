// Emberfall Vale — gathering. Click (or press Space) near a pine, a stone, a
// berry bush or a grass tuft and Asha harvests it: the node shakes, loses a
// hit point, and yields its resource with a floating "+1 Wood" and a blip the
// moment it lands. Depleted nodes stay as stumps and rubble.

import { CONFIG } from './config.js';
import { addFloater } from './world.js';

function nearestNode(list, x, y, range) {
  let best = null;
  let bestD = range;
  for (const n of list) {
    if (n.hp <= 0) continue;
    const d = Math.hypot(n.x - x, n.y - y);
    if (d < bestD) { best = n; bestD = d; }
  }
  return best;
}

export function nearestHarvestable(world, x, y) {
  const range = CONFIG.INTERACT_RANGE;
  return (
    nearestNode(world.trees, x, y, range)
    || nearestNode(world.stones, x, y, range)
    || nearestNode(world.bushes, x, y, range)
    || nearestNode(world.grass, x, y, range)
  );
}

export function nodeKind(node, world) {
  if (world.trees.includes(node)) return 'tree';
  if (world.stones.includes(node)) return 'stone';
  if (world.bushes.includes(node)) return 'bush';
  return 'grass';
}

// One harvest swing against the nearest node in reach. Returns what happened.
export function harvestSwing(world, player, audio) {
  const node = nearestHarvestable(world, player.x, player.y);
  if (!node) return null;
  const kind = nodeKind(node, world);
  node.hp -= 1;
  node.shake = 0.25;
  if (kind === 'tree') audio.chop();
  else if (kind === 'stone') audio.mine();
  else audio.pickup();

  if (node.hp > 0) return { kind, done: false, left: node.hp };
  // Node depleted: the yield lands at once.
  const inv = player.inventory;
  if (kind === 'tree') {
    inv.wood += CONFIG.TREE_WOOD;
    addFloater(world, node.x, node.y - 20, `+${CONFIG.TREE_WOOD} Wood`, '#ffd27a');
  } else if (kind === 'stone') {
    inv.stone += CONFIG.STONE_YIELD;
    addFloater(world, node.x, node.y - 20, `+${CONFIG.STONE_YIELD} Stone`, '#cfd6de');
  } else if (kind === 'bush') {
    inv.berries += CONFIG.BUSH_BERRIES;
    addFloater(world, node.x, node.y - 20, `+${CONFIG.BUSH_BERRIES} Berries`, '#ff7d9c');
  } else {
    inv.fiber += CONFIG.GRASS_FIBER;
    addFloater(world, node.x, node.y - 20, `+${CONFIG.GRASS_FIBER} Fiber`, '#b8e986');
  }
  audio.pickup();
  return { kind, done: true };
}

export function updateNodeShake(world, dt) {
  for (const list of [world.trees, world.stones, world.bushes, world.grass]) {
    for (const n of list) if (n.shake) n.shake = Math.max(0, n.shake - dt);
  }
}

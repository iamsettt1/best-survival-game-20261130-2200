// Emberfall Vale — tuning constants. Every number that shapes the survival
// balance lives here so the day/night rhythm, drain rates, crafting costs and
// wolf behaviour can be tuned without touching the systems that use them.

export const CONFIG = {
  // World
  WORLD_W: 2400,
  WORLD_H: 1800,
  VIEW_W: 1280,
  VIEW_H: 800,

  // Time: one full day lasts 150 real seconds (90 s day, 60 s night).
  DAY_LENGTH: 150,
  DAY_START: 0.06, // clock starts just after dawn
  NIGHT_START: 0.60, // fraction of the day when dusk falls
  NIGHT_END: 0.97,

  // Player
  PLAYER_SPEED: 215,
  PLAYER_RADIUS: 16,
  PLAYER_MAX_HEALTH: 100,
  PLAYER_MAX_HUNGER: 100,
  PLAYER_MAX_WARMTH: 100,
  INTERACT_RANGE: 78,

  // Drains per second. Hunger bites harder at night; cold bites at night
  // unless the player is near firelight or carries a lit torch.
  HUNGER_DAY: 0.55,
  HUNGER_NIGHT: 0.95,
  WARMTH_NIGHT_DRAIN: 1.6,
  WARMTH_DAY_REGEN: 2.2,
  COLD_HEALTH_DRAIN: 2.4,
  STARVE_HEALTH_DRAIN: 1.8,
  SHELTER_REGEN: 1.4,
  BERRY_HUNGER: 26,
  BERRY_HEALTH: 4,
  // A cooked berry is worth the fire: 3 raw berries become 2 cooked ones,
  // each restoring far more hunger than a raw berry.
  COOKED_BERRY_HUNGER: 48,
  COOKED_BERRY_HEALTH: 8,
  COOK_BERRIES_IN: 3,
  COOK_BERRIES_OUT: 2,
  // The Beacon is the run's goal: kindle it with ember shards won from
  // slain ember-wolves and the vale is lit — the run is won.
  BEACON_SHARDS: 5,
  BEACON_LIGHT: 320,

  // Gathering: hits needed per node, and what each node yields.
  TREE_HITS: 4,
  STONE_HITS: 3,
  BUSH_HITS: 2,
  GRASS_HITS: 1,
  TREE_WOOD: 2,
  STONE_YIELD: 2,
  BUSH_BERRIES: 3,
  GRASS_FIBER: 2,

  // Crafting recipes: each one spends one resource to save another.
  // Campfire costs wood but saves warmth and health through the night;
  // a lean-to costs wood and fibre but heals you while you rest by it;
  // a torch costs fibre and wood but carries light with you;
  // a spear costs wood and stone but turns a wolf fight from a rout;
  // a Beacon costs ember shards, wood and stone, and kindling it wins the run.
  RECIPES: {
    campfire: { wood: 4, stone: 3, label: 'Campfire', key: '1' },
    shelter: { wood: 6, fiber: 4, label: 'Lean-to shelter', key: '2' },
    torch: { wood: 1, fiber: 2, label: 'Torch', key: '3' },
    spear: { wood: 2, stone: 2, label: 'Spear', key: '4' },
    beacon: { shards: 5, wood: 6, stone: 4, label: 'Beacon — light the vale', key: '5' },
  },
  CAMPFIRE_LIGHT: 240,
  CAMPFIRE_WARM_RADIUS: 190,
  SHELTER_REGEN_RADIUS: 170,
  TORCH_LIGHT: 150,

  // Wolves: spawn at dusk, hunt the player, fear firelight.
  WOLF_SPAWN_DUSK: 2, // first night
  WOLF_SPAWN_PER_NIGHT: 1, // +1 each night after the first
  WOLF_SPEED: 168,
  WOLF_STALK_SPEED: 96,
  WOLF_RADIUS: 15,
  WOLF_HEALTH: 3, // spear hits to kill
  WOLF_DAMAGE: 12,
  WOLF_ATTACK_COOLDOWN: 1.1,
  WOLF_FIRE_FLEE_RADIUS: 200,
  WOLF_DESPAWN_DAWN: true,

  // Combat
  SPEAR_RANGE: 96,
  SPEAR_ARC: 1.15,
  SPEAR_DAMAGE: 1,
  SPEAR_KNOCKBACK: 260,
  SWING_COOLDOWN: 0.42,
  HAND_DAMAGE: 0, // bare hands cannot hurt a wolf: craft a spear first

  // Weather: rain comes and goes in bands during the day.
  RAIN_CHANCE: 0.35,
  RAIN_MIN: 18,
  RAIN_MAX: 42,
};

// Emberfall Vale — seeded random numbers. One tiny mulberry32 generator so the
// vale, the weather and the wolf spawns are reproducible from a seed, which is
// what the screenshot staging uses to lay out the same vale every time.

export function makeRng(seed) {
  let a = seed >>> 0;
  return function next() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function pickInRange(rng, min, max) {
  return min + rng() * (max - min);
}

export function pickInt(rng, min, max) {
  return Math.floor(pickInRange(rng, min, max + 1));
}

export function pickOne(rng, list) {
  return list[Math.floor(rng() * list.length)];
}

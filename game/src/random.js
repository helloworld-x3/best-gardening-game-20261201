// Seeded random numbers (mulberry32) so a screenshot scene always plays out the same way.

export function makeRng(seed) {
  let a = seed >>> 0;
  return function nextRandom() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Pick one of `choices` with the seeded rng. */
export function pickRandom(rng, choices) {
  return choices[Math.floor(rng() * choices.length)];
}

/** An integer in [min, max] from the seeded rng. */
export function randomInt(rng, min, max) {
  return min + Math.floor(rng() * (max - min + 1));
}

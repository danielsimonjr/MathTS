import { createArc4Rng } from './arc4.js';

// Type for uniform [0, 1) RNG function
type RngFunction = () => number;

function createTimeSeededRng(): RngFunction {
  return createArc4Rng(String(Date.now()));
}

const singletonRandom: RngFunction = /* #__PURE__ */ createTimeSeededRng();

/**
 * Create a random number generator using the inlined ARC4-drop[256] PRNG
 * (bit-for-bit compatible with `seedrandom@3.0.5` and mathjs).
 *
 * If `randomSeed` is null, the generator uses one shared generator that is seeded from
 * `Date.now()` at module initialization. Otherwise it uses a new generator seeded with
 * `String(randomSeed)`.
 */
export function createRng(randomSeed: string | number | null): RngFunction {
  let random: RngFunction;

  // create a new random generator with given seed
  function setSeed(seed: string | number | null): void {
    random = seed === null ? singletonRandom : createArc4Rng(String(seed));
  }

  // initialize a seeded pseudo random number generator with config's random seed
  setSeed(randomSeed);

  // wrapper function so the rng can be updated via generator
  function rng() {
    return random();
  }

  return rng;
}

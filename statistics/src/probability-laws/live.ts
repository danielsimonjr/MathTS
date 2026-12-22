/**
 * The random generator of the native `random`, `randomInt` and `pickRandom`, tied to the live
 * config's `randomSeed` (#1860).
 *
 * - Process-wide: one generator for `DEFAULT_CONFIG.randomSeed`. `config({ randomSeed })`
 *   restarts it (see {@link reseedProcessRng}), also when the seed is the one already set.
 *   A change of `DEFAULT_CONFIG.randomSeed` by any other path is seen on the next draw.
 * - Overlay: `runWithConfig({ randomSeed }, fn)` pushes a frame. A frame whose overlay sets
 *   `randomSeed` has its own generator, created on its first draw, so every entry with the
 *   same seed gives the same sequence and the process-wide sequence does not move. A frame
 *   whose overlay does not set `randomSeed` draws from the process-wide generator, as every
 *   other key of such an overlay falls back to `DEFAULT_CONFIG`.
 * - `null` seed: one shared generator seeded from environment entropy (not reproducible).
 *
 * A seeded generator uses ARC4-drop[256] (`createArc4Rng(String(seed))`), bit-for-bit
 * identical to `seedrandom@3.0.5` (the generator mathjs uses), so a native sequence equals
 * the mathjs sequence of a freshly seeded instance.
 *
 * @packageDocumentation
 */
import { DEFAULT_CONFIG } from '@danielsimonjr/mathts-core/internal';
import { createArc4Rng, createUnseededArc4Rng } from './arc4.js';

/** A uniform generator on [0, 1). */
export type Rng = () => number;

/** A seed as the config holds it (mathjs documents a string; a number is its string). */
type Seed = string | number | null;

let unseeded: Rng | undefined;

/** A new generator for `seed`; `null` gives the shared unseeded generator. */
function makeRng(seed: Seed): Rng {
  if (seed === null || seed === undefined) {
    unseeded ??= createUnseededArc4Rng();
    return unseeded;
  }
  return createArc4Rng(String(seed));
}

/** The seed the process-wide generator was last synchronised to, from the config. */
let processSeed: Seed = null;
/** The process-wide generator. Created on the first draw. */
let processRng: Rng | undefined;

/** A `runWithConfig` frame: `undefined` when its overlay does not set `randomSeed`. */
interface SeedFrame {
  readonly seed: Seed;
  rng: Rng | undefined;
}
const frames: Array<SeedFrame | undefined> = [];

function configSeed(): Seed {
  return (DEFAULT_CONFIG as { randomSeed?: Seed }).randomSeed ?? null;
}

function processGenerator(): Rng {
  const seed = configSeed();
  if (processRng === undefined || seed !== processSeed) {
    processSeed = seed;
    processRng = makeRng(seed);
  }
  return processRng;
}

/**
 * The generator a draw uses now: the innermost `runWithConfig` frame that sets
 * `randomSeed`, else the process-wide generator.
 * @internal
 */
export function activeRng(): Rng {
  if (frames.length !== 0) {
    const frame = frames[frames.length - 1];
    if (frame !== undefined) {
      frame.rng ??= makeRng(frame.seed);
      return frame.rng;
    }
  }
  return processGenerator();
}

/**
 * Restart the process-wide generator from `DEFAULT_CONFIG.randomSeed`. `config()` calls it
 * when its options contain `randomSeed`.
 * @internal
 */
export function reseedProcessRng(): void {
  processSeed = configSeed();
  processRng = makeRng(processSeed);
}

/**
 * Seed the process-wide generator directly, without changing the config (the older
 * `seedProbabilityRng`). A later change of the config seed replaces it.
 * @internal
 */
export function seedProcessRng(seed: Seed): void {
  processSeed = configSeed();
  processRng = makeRng(seed);
}

/**
 * Enter a `runWithConfig` frame for `overlay`.
 * @internal
 */
export function enterSeedFrame(overlay: object): void {
  frames.push(
    Object.hasOwn(overlay, 'randomSeed')
      ? { seed: (overlay as { randomSeed?: Seed }).randomSeed ?? null, rng: undefined }
      : undefined
  );
}

/**
 * Leave the innermost `runWithConfig` frame.
 * @internal
 */
export function exitSeedFrame(): void {
  frames.pop();
}

/**
 * A generator that draws from {@link activeRng} on every call: the RNG of a factory built
 * without a config emitter (the native factory scope), so it follows the live config too.
 * @internal
 */
export const liveRng: Rng = () => activeRng()();

import { gammaSampleRng, normalSampleRng } from '../probability-laws/gamma-sample.js';
import { type f64 } from './types.js';

/**
 * Generate a Gamma(alpha, 1) random variate using Marsaglia & Tsang's method.
 */
export function _gammaRandom(alpha: f64): f64 {
  return gammaSampleRng(alpha, Math.random);
}

/** Draw one standard normal variate with Math.random. */
export function _normalRandom(): f64 {
  return normalSampleRng(Math.random);
}

/**
 * Gamma(alpha, 1) variate with a caller-supplied PRNG (used by JS fallback
 * path in batch sampling to avoid calling Math.random()). Thin alias over the
 * shared {@link gammaSampleRng} generator.
 */
export function _gammaRandomRng(alpha: f64, rng: () => number): f64 {
  return gammaSampleRng(alpha, rng);
}

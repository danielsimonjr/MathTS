import { _workerMulberry32 } from '../numeric-kernels/worker-numerics.js';
import { transferBuffer } from './transfer.js';
import type { TransferDescriptor } from '../pool-types.js';

// =============================================================================
// Distribution Batch Sampling Kernel (Slice 5.12)
// =============================================================================

/**
 * Box-Muller normal variate using a provided PRNG.
 */
function _workerNormalRandom(rng: () => number): number {
  const u1 = rng();
  const u2 = rng();
  return Math.sqrt(-2 * Math.log(u1 < 1e-300 ? 1e-300 : u1)) * Math.cos(2 * Math.PI * u2);
}

/**
 * Marsaglia & Tsang gamma variate using a provided PRNG.
 */
function _workerGammaRandom(alpha: number, rng: () => number): number {
  if (!Number.isFinite(alpha) || alpha <= 0) {
    throw new RangeError(`gamma shape must be a positive finite number (got ${alpha})`);
  }
  if (alpha < 1) {
    return _workerGammaRandom(alpha + 1, rng) * Math.pow(rng(), 1 / alpha);
  }
  const d = alpha - 1 / 3;
  const c = 1 / Math.sqrt(9 * d);
  while (true) {
    let x: number;
    let v: number;
    do {
      x = _workerNormalRandom(rng);
      v = 1 + c * x;
    } while (v <= 0);
    v = v * v * v;
    const u = rng();
    if (u < 1 - 0.0331 * (x * x) * (x * x)) return d * v;
    if (Math.log(u) < 0.5 * x * x + d * (1 - v + Math.log(v))) return d * v;
  }
}

/**
 * Generate `count` samples from a named distribution.
 *
 * **Seed splitting scheme (SplitMix64-style):** each chunk receives a seed
 * derived from the caller-supplied base seed and the chunk index:
 *   `chunkSeed = (baseSeed ^ (chunkIdx * 0x9E3779B97F4A7C15)) >>> 0`
 * This applies a Fibonacci-hashing multiplier to the chunk index before XOR,
 * which gives good avalanche properties and ensures the K chunk seeds are
 * mutually distinct even when baseSeed is 0. The `>>> 0` truncates to uint32
 * matching the Mulberry32 input domain.
 *
 * @param distName  - One of 'normal', 'gamma', 'beta', 'studentT', 'exponential'
 * @param params    - Distribution parameters (order matches the public factory)
 * @param seed      - uint32 chunk seed (already split by caller)
 * @param count     - Number of samples to generate
 * @returns Float64Array as ArrayBuffer (Transferable)
 */
export function sampleChunk(
  distName: string,
  params: number[],
  seed: number,
  count: number
): ArrayBuffer | TransferDescriptor<ArrayBuffer> {
  if (!Number.isInteger(count) || count < 0) {
    throw new RangeError(`sampleChunk: count must be a non-negative integer (got ${count})`);
  }
  const rng = _workerMulberry32(seed);
  const out = new Float64Array(count);

  switch (distName) {
    case 'normal': {
      // params: [mu, sigma]
      const mu = params[0];
      const sigma = params[1];
      for (let i = 0; i < count; i++) {
        out[i] = mu + sigma * _workerNormalRandom(rng);
      }
      break;
    }
    case 'gamma': {
      // params: [shape, scale]  (scale = 1/rate)
      const shape = params[0];
      const scale = params[1];
      for (let i = 0; i < count; i++) {
        out[i] = _workerGammaRandom(shape, rng) * scale;
      }
      break;
    }
    case 'beta': {
      // params: [alpha, beta_]
      const alpha = params[0];
      const beta_ = params[1];
      for (let i = 0; i < count; i++) {
        const ga = _workerGammaRandom(alpha, rng);
        const gb = _workerGammaRandom(beta_, rng);
        out[i] = ga / (ga + gb);
      }
      break;
    }
    case 'studentT': {
      // params: [nu]
      const nu = params[0];
      for (let i = 0; i < count; i++) {
        const z = _workerNormalRandom(rng);
        const chi = _workerGammaRandom(nu / 2, rng) * 2;
        out[i] = z / Math.sqrt(chi / nu);
      }
      break;
    }
    case 'exponential': {
      // params: [lambda]
      const lambda = params[0];
      for (let i = 0; i < count; i++) {
        const u = rng();
        out[i] = -Math.log(u < 1e-300 ? 1e-300 : u) / lambda;
      }
      break;
    }
    default:
      throw new Error(`sampleChunk: unknown distribution "${distName}"`);
  }

  return transferBuffer(out.buffer);
}

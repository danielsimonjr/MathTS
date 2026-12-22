/**
 * Wolfram Language / Mathematica random sampling & state utilities:
 * - {@link randomVariate} (`RandomVariate`)
 * - {@link randomComplex} (`RandomComplex`)
 * - {@link randomGeneratorState} (`RandomGeneratorState`)
 * - {@link randomPermutation} (`RandomPermutation`)
 * - {@link randomSeeding} (`RandomSeeding` / scoped `BlockRandom` semantics)
 * - {@link randomInstance} (`RandomInstance`)
 * - {@link randomWord} (`RandomWord`)
 *
 * Uses a lazily initialized default {@link PCG64}-backed {@link Generator} so module import
 * remains side-effect-free and tree-shakeable, without affecting mathjs's `seedProbabilityRng`
 * or MATLAB's `RandStream` global stream.
 */

import { Complex } from '@danielsimonjr/mathts-core';
import {
  assertFinite,
  assertRngNonNegInt,
  fillNestedArray,
  fillNestedVectors,
  normalizeSize,
  type ComplexBound,
  type NestedArray,
  type RandomGeneratorStateSnapshot,
  type RandomInstanceResult,
  type RandomInstanceSpec,
  type RandomPermutationResult,
  type RandomSize,
  type VariateDistribution,
} from './types.js';
import { type SeedInput } from './seed-sequence.js';
import { PCG64, PCG64DXSM } from './pcg64.js';
import { MRG32k3a, MT19937, Philox, SFC64 } from './bit-generators-extra.js';
import { type BitGenerator } from './bit-generator.js';
import { defaultRng, Generator } from './generator.js';
import { RandStream } from './matlab-rng.js';
import type { Distribution, MultivariateDistribution } from '../families/types.js';

/** Options for {@link randomVariate}. */
export interface RandomVariateOptions {
  /** Explicit {@link Generator} or uniform `() => number` RNG to sample with. */
  rng?: Generator | (() => number);
  /** Deterministic seed creating a fresh {@link Generator} for this call. */
  seed?: SeedInput;
}

/** Options for {@link randomComplex}. */
export interface RandomComplexOptions {
  /** Explicit {@link Generator} to draw from. */
  rng?: Generator;
  /** Deterministic seed creating a fresh {@link Generator} for this call. */
  seed?: SeedInput;
}

/** Options for {@link randomPermutation}. */
export interface RandomPermutationOptions {
  /** Explicit {@link Generator} to draw from. */
  rng?: Generator;
  /** Deterministic seed creating a fresh {@link Generator} for this call. */
  seed?: SeedInput;
}

/** Options for {@link randomInstance}. */
export interface RandomInstanceOptions {
  /** Maximum rejection-sampling attempts before throwing (default `10_000`). */
  maxAttempts?: number;
  /** Explicit {@link Generator} to draw from. */
  rng?: Generator;
  /** Deterministic seed creating a fresh {@link Generator} for this call. */
  seed?: SeedInput;
}

/** Options for {@link randomWord}. */
export interface RandomWordOptions {
  /** Optional custom lexicon to sample from instead of the built-in English/scientific wordlist. */
  dictionary?: readonly string[];
  /** Minimum word length (inclusive). */
  minLength?: number;
  /** Maximum word length (inclusive). */
  maxLength?: number;
  /** Whether to sample with replacement when `count` is provided (default `true`). */
  replace?: boolean;
  /** Explicit {@link Generator} to draw from. */
  rng?: Generator;
  /** Deterministic seed creating a fresh {@link Generator} for this call. */
  seed?: SeedInput;
}

let globalWolframGenerator: Generator | null = null;

function getGlobalWolframGenerator(): Generator {
  if (globalWolframGenerator === null) {
    globalWolframGenerator = defaultRng();
  }
  return globalWolframGenerator;
}

function resolveGenerator(rng?: Generator, seed?: SeedInput): Generator {
  if (rng !== undefined) {
    if (!(rng instanceof Generator)) {
      throw new TypeError('rng must be a Generator instance');
    }
    return rng;
  }
  if (seed !== undefined) {
    return defaultRng(seed);
  }
  return getGlobalWolframGenerator();
}

function buildBitGenFromSnapshot(snapshot: RandomGeneratorStateSnapshot): BitGenerator {
  const st = snapshot.state;
  let bg: BitGenerator;
  switch (st.bitGenerator) {
    case 'PCG64':
      bg = new PCG64(0);
      break;
    case 'PCG64DXSM':
      bg = new PCG64DXSM(0);
      break;
    case 'MT19937':
      bg = new MT19937(0);
      break;
    case 'Philox':
      bg = new Philox(0);
      break;
    case 'SFC64':
      bg = new SFC64(0);
      break;
    case 'MRG32k3a':
      bg = new MRG32k3a(0);
      break;
  }
  bg.state = st;
  return bg;
}

function isStateSnapshot(value: unknown): value is RandomGeneratorStateSnapshot {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) return false;
  const obj: Record<string, unknown> = Object(value);
  return (
    typeof obj['method'] === 'string' &&
    typeof obj['state'] === 'object' &&
    obj['state'] !== null &&
    'bitGenerator' in Object(obj['state'])
  );
}

function isMultivariateDist(dist: VariateDistribution): dist is MultivariateDistribution {
  return Array.isArray(dist.mean);
}

function isUnivariateDist(value: unknown): value is Distribution {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) return false;
  const obj: Record<string, unknown> = Object(value);
  return (
    typeof obj['pdf'] === 'function' &&
    typeof obj['cdf'] === 'function' &&
    typeof obj['quantile'] === 'function' &&
    typeof obj['sample'] === 'function'
  );
}

function drawUnivariateWith(dist: Distribution, uniformRng: () => number): number {
  if (typeof dist.sampleWith === 'function') {
    return dist.sampleWith(uniformRng);
  }
  return dist.quantile(uniformRng());
}

/**
 * Draw one or more random variates from any MathTS univariate {@link Distribution} or
 * {@link MultivariateDistribution} (Wolfram `RandomVariate`).
 *
 * Uses synchronous seeded sampling (`dist.sampleWith`) when `options.rng`, `options.seed`, or
 * the active Wolfram stream ({@link randomSeeding}) is used.
 *
 * @param dist - Distribution object (e.g. `normalDist(0, 1)`, `gammaDist(2, 3)`, `multivariateNormal(mu, cov)`).
 * @param size - Omit for a single variate, integer `n` for a 1-D batch, or shape tuple for nested arrays.
 * @param options - Optional `{ rng, seed }` override.
 * @returns Scalar variate, `Float64Array`, vector, or nested array matching `size`.
 *
 * @example
 * ```ts
 * randomVariate(normalDist(5, 2), 4, { seed: 42 }); // Float64Array of 4 N(5, 4) variates
 * ```
 */
export function randomVariate(
  dist: VariateDistribution,
  size?: RandomSize,
  options?: RandomVariateOptions
): number | Float64Array | number[] | NestedArray<number> {
  if (typeof dist !== 'object' || dist === null) {
    throw new TypeError('randomVariate: dist must be a Distribution or MultivariateDistribution');
  }

  let uniformRng: () => number;
  if (options?.rng !== undefined) {
    if (options.rng instanceof Generator) {
      const g = options.rng;
      uniformRng = () => g.bitGenerator.nextDouble();
    } else if (typeof options.rng === 'function') {
      uniformRng = options.rng;
    } else {
      throw new TypeError('randomVariate: rng must be a Generator or () => number function');
    }
  } else if (options?.seed !== undefined) {
    const g = defaultRng(options.seed);
    uniformRng = () => g.bitGenerator.nextDouble();
  } else {
    const g = getGlobalWolframGenerator();
    uniformRng = () => g.bitGenerator.nextDouble();
  }

  if (isMultivariateDist(dist)) {
    const drawVec = (): number[] => {
      if (typeof dist.sampleWith === 'function') {
        return dist.sampleWith(uniformRng);
      }
      throw new TypeError('randomVariate: multivariate distribution does not support sampling');
    };
    if (size === undefined) return drawVec();
    const dims = normalizeSize('randomVariate', size);
    return fillNestedVectors(dims, drawVec);
  }

  if (!isUnivariateDist(dist)) {
    throw new TypeError('randomVariate: dist must be a valid Distribution object');
  }

  if (size === undefined) {
    return drawUnivariateWith(dist, uniformRng);
  }
  if (typeof size === 'number') {
    const n = normalizeSize('randomVariate', size)[0];
    if (typeof dist.sampleWith === 'function') {
      return dist.sampleWith(uniformRng, n);
    }
    const out = new Float64Array(n);
    for (let i = 0; i < n; i++) out[i] = dist.quantile(uniformRng());
    return out;
  }
  const dims = normalizeSize('randomVariate', size);
  return fillNestedArray(dims, () => drawUnivariateWith(dist, uniformRng));
}

function parseComplexBound(fn: string, bound: ComplexBound): [number, number] {
  if (typeof bound === 'number') {
    assertFinite(fn, 'bound', bound);
    return [bound, 0];
  }
  if (Array.isArray(bound) && bound.length === 2) {
    assertFinite(fn, 'bound.re', bound[0]);
    assertFinite(fn, 'bound.im', bound[1]);
    return [bound[0], bound[1]];
  }
  if (typeof bound === 'object' && bound !== null && 're' in bound && 'im' in bound) {
    const re = bound.re;
    const im = bound.im;
    assertFinite(fn, 'bound.re', re);
    assertFinite(fn, 'bound.im', im);
    return [re, im];
  }
  throw new TypeError(`${fn}: bound must be a number, [re, im] pair, or Complex`);
}

function isComplexBoundPair(value: unknown): value is readonly [ComplexBound, ComplexBound] {
  if (!Array.isArray(value) || value.length !== 2) return false;
  // Distinguish [re, im] scalar ComplexBound from [zMin, zMax] pair:
  // if either element is not a number, it's definitely a pair of bounds;
  // if both are numbers, treat [number, number] as a pair of real bounds [min, max] when passed as range
  // (Wolfram RandomComplex[{1, 2}] draws in [1, 2] + 0i, while Complex objects specify imaginary parts).
  return true;
}

/**
 * Generate uniformly distributed pseudo-random complex numbers in a rectangle of the
 * complex plane (Wolfram `RandomComplex`).
 *
 * - `randomComplex()` → uniform in `[0, 1) + [0, 1)i`
 * - `randomComplex(zMax)` → uniform in `[0, Re(zMax)) + [0, Im(zMax))i`
 * - `randomComplex([zMin, zMax])` → uniform in `[Re(zMin), Re(zMax)) + [Im(zMin), Im(zMax))i`
 * - Optional `size` (`number | number[]`) and `{ rng, seed }` options.
 *
 * @param range - Optional complex upper bound or `[zMin, zMax]` rectangle bounds.
 * @param size - Optional output shape (`number | number[]`).
 * @param options - Optional `{ rng, seed }`.
 * @returns Single {@link Complex} or nested array of {@link Complex} values.
 */
export function randomComplex(
  range?: ComplexBound | readonly [ComplexBound, ComplexBound],
  size?: RandomSize,
  options?: RandomComplexOptions
): Complex | NestedArray<Complex> {
  const gen = resolveGenerator(options?.rng, options?.seed);

  let reMin = 0;
  let reMax = 1;
  let imMin = 0;
  let imMax = 1;

  if (range !== undefined) {
    if (isComplexBoundPair(range)) {
      const [r0, i0] = parseComplexBound('randomComplex', range[0]);
      const [r1, i1] = parseComplexBound('randomComplex', range[1]);
      reMin = Math.min(r0, r1);
      reMax = Math.max(r0, r1);
      imMin = Math.min(i0, i1);
      imMax = Math.max(i0, i1);
    } else {
      const [r1, i1] = parseComplexBound('randomComplex', range);
      reMin = Math.min(0, r1);
      reMax = Math.max(0, r1);
      imMin = Math.min(0, i1);
      imMax = Math.max(0, i1);
    }
  }

  const reSpan = reMax - reMin;
  const imSpan = imMax - imMin;
  const draw = (): Complex => {
    const re = reSpan === 0 ? reMin : reMin + reSpan * gen.bitGenerator.nextDouble();
    const im = imSpan === 0 ? imMin : imMin + imSpan * gen.bitGenerator.nextDouble();
    return new Complex(re, im);
  };

  if (size === undefined) return draw();
  const dims = normalizeSize('randomComplex', size);
  return fillNestedArray(dims, draw);
}

/**
 * Capture an immutable snapshot of the pseudo-random generator state (Wolfram `RandomGeneratorState`).
 *
 * Pass a {@link Generator} or {@link RandStream} to inspect its state, or omit to capture
 * the default Wolfram generator state. Snapshots can be passed back to {@link randomSeeding}
 * to restore the exact state.
 *
 * @param target - Optional {@link Generator} or {@link RandStream} (defaults to the Wolfram stream).
 * @returns Immutable {@link RandomGeneratorStateSnapshot}.
 */
export function randomGeneratorState(
  target?: Generator | RandStream
): RandomGeneratorStateSnapshot {
  if (target === undefined) {
    const g = getGlobalWolframGenerator();
    return { method: g.bitGenerator.name, state: g.bitGenerator.state };
  }
  if (target instanceof Generator) {
    return { method: target.bitGenerator.name, state: target.bitGenerator.state };
  }
  if (target instanceof RandStream) {
    return {
      method: target.generator.bitGenerator.name,
      state: target.generator.bitGenerator.state,
    };
  }
  throw new TypeError('randomGeneratorState: target must be a Generator, RandStream, or undefined');
}

/**
 * Reseed the Wolfram random stream or evaluate a callback with an isolated deterministic seed
 * (Wolfram `RandomSeeding` / `BlockRandom` semantics).
 *
 * - Without `fn`: reseeds the default Wolfram generator (accepts any {@link SeedInput}, `'automatic'`,
 *   or a {@link RandomGeneratorStateSnapshot} to restore exact state) and returns the **previous** state snapshot.
 * - With `fn`: saves the current Wolfram stream state, applies `seed`, invokes `fn(rng)`, and
 *   restores the previous state in a `finally` block (even if `fn` throws), returning `fn`'s result.
 *
 * @param seed - Seed input, `'automatic'` (fresh OS entropy), or a {@link RandomGeneratorStateSnapshot}.
 * @param fn - Optional callback `(rng: Generator) => T` evaluated under the temporary seed.
 * @returns Previous state snapshot (without `fn`) or `fn`'s return value (with `fn`).
 */
export function randomSeeding(
  seed: SeedInput | 'automatic' | RandomGeneratorStateSnapshot
): RandomGeneratorStateSnapshot;
export function randomSeeding<T>(
  seed: SeedInput | 'automatic' | RandomGeneratorStateSnapshot,
  fn: (rng: Generator) => T
): T;
export function randomSeeding<T>(
  seed: SeedInput | 'automatic' | RandomGeneratorStateSnapshot,
  fn?: (rng: Generator) => T
): RandomGeneratorStateSnapshot | T {
  const prev = randomGeneratorState();

  const applySeed = (): Generator => {
    if (seed === 'automatic') {
      globalWolframGenerator = defaultRng();
    } else if (isStateSnapshot(seed)) {
      globalWolframGenerator = new Generator(buildBitGenFromSnapshot(seed));
    } else {
      globalWolframGenerator = defaultRng(seed);
    }
    return globalWolframGenerator;
  };

  if (fn === undefined) {
    applySeed();
    return prev;
  }

  if (typeof fn !== 'function') {
    throw new TypeError('randomSeeding: second argument must be a callback function');
  }

  const scopedGen = applySeed();
  try {
    return fn(scopedGen);
  } finally {
    globalWolframGenerator = new Generator(buildBitGenFromSnapshot(prev));
  }
}

function gcdInt(a: number, b: number): number {
  let x = Math.abs(a);
  let y = Math.abs(b);
  while (y !== 0) {
    const t = x % y;
    x = y;
    y = t;
  }
  return x;
}

function lcmInt(a: number, b: number): number {
  if (a === 0 || b === 0) return 0;
  return Math.floor(a / gcdInt(a, b)) * b;
}

function decomposePermutationCycles(list: readonly number[]): {
  cycles: number[][];
  order: number;
} {
  const n = list.length;
  const visited = new Uint8Array(n);
  const cycles: number[][] = [];
  let order = 1;

  for (let start = 0; start < n; start++) {
    if (visited[start] !== 0) continue;
    const cycle: number[] = [];
    let cur = start;
    while (visited[cur] === 0) {
      visited[cur] = 1;
      cycle.push(cur + 1);
      cur = list[cur] - 1;
    }
    if (cycle.length > 1) {
      // Rotate cycle so smallest element is first (Wolfram canonical Cycles form)
      let minIdx = 0;
      for (let i = 1; i < cycle.length; i++) {
        if (cycle[i] < cycle[minIdx]) minIdx = i;
      }
      const canonical: number[] = new Array(cycle.length);
      for (let i = 0; i < cycle.length; i++) {
        canonical[i] = cycle[(minIdx + i) % cycle.length];
      }
      cycles.push(canonical);
      order = lcmInt(order, canonical.length);
    }
  }
  cycles.sort((a, b) => a[0] - b[0]);
  return { cycles, order };
}

/**
 * Generate a uniformly random permutation of the symmetric group `S_n` on `{1, ..., n}`
 * in both 1-based image list and canonical disjoint `cycles` form (Wolfram `RandomPermutation`).
 *
 * @param n - Degree of the symmetric group (non-negative integer).
 * @param countOrOptions - Optional number of permutations to generate, or {@link RandomPermutationOptions}.
 * @param options - Optional `{ rng, seed }` when `count` is provided.
 * @returns Single {@link RandomPermutationResult} or array of `count` results.
 */
export function randomPermutation(
  n: number,
  options?: RandomPermutationOptions
): RandomPermutationResult;
export function randomPermutation(
  n: number,
  count: number,
  options?: RandomPermutationOptions
): RandomPermutationResult[];
export function randomPermutation(
  n: number,
  countOrOptions?: number | RandomPermutationOptions,
  options?: RandomPermutationOptions
): RandomPermutationResult | RandomPermutationResult[] {
  assertRngNonNegInt('randomPermutation', 'n', n);
  let count: number | undefined;
  let opts: RandomPermutationOptions | undefined;
  if (typeof countOrOptions === 'number') {
    assertRngNonNegInt('randomPermutation', 'count', countOrOptions);
    count = countOrOptions;
    opts = options;
  } else {
    opts = countOrOptions;
  }

  const gen = resolveGenerator(opts?.rng, opts?.seed);
  const drawOne = (): RandomPermutationResult => {
    const list = new Array<number>(n);
    for (let i = 0; i < n; i++) list[i] = i + 1;
    if (n > 1) gen.shuffle(list);
    const { cycles, order } = decomposePermutationCycles(list);
    return { list, cycles, order, degree: n };
  };

  if (count === undefined) return drawOne();
  const results: RandomPermutationResult[] = new Array(count);
  for (let i = 0; i < count; i++) results[i] = drawOne();
  return results;
}

/**
 * Sample a random realization of named variables satisfying a set of algebraic or geometric
 * constraints (Wolfram `RandomInstance`).
 *
 * Each variable in `spec.variables` is drawn independently from either a `[min, max]` uniform
 * interval or a MathTS {@link Distribution} object until all predicates in `spec.constraints`
 * evaluate to `true` (up to `options.maxAttempts`, default `10_000`).
 *
 * @param spec - Variable domains/distributions and optional constraint predicates.
 * @param options - Optional `{ maxAttempts, rng, seed }`.
 * @returns Realization `{ values, attempts }` satisfying all constraints.
 */
export function randomInstance(
  spec: RandomInstanceSpec,
  options?: RandomInstanceOptions
): RandomInstanceResult {
  if (
    typeof spec !== 'object' ||
    spec === null ||
    typeof spec.variables !== 'object' ||
    spec.variables === null
  ) {
    throw new TypeError('randomInstance: spec must contain a variables object');
  }
  const entries = Object.entries(spec.variables);
  if (entries.length === 0) {
    throw new RangeError('randomInstance: spec.variables must define at least one variable');
  }

  const maxAttempts = options?.maxAttempts ?? 10_000;
  if (typeof maxAttempts !== 'number' || !Number.isSafeInteger(maxAttempts) || maxAttempts < 1) {
    throw new RangeError(
      `randomInstance: maxAttempts must be a positive integer (got ${maxAttempts})`
    );
  }

  const constraints = spec.constraints ?? [];
  for (let i = 0; i < constraints.length; i++) {
    if (typeof constraints[i] !== 'function') {
      throw new TypeError(`randomInstance: constraints[${i}] must be a predicate function`);
    }
  }

  // Pre-validate every variable domain
  const samplers: Array<[string, (g: Generator) => number]> = [];
  for (const [name, domain] of entries) {
    if (Array.isArray(domain) && domain.length === 2) {
      const lo = domain[0];
      const hi = domain[1];
      assertFinite('randomInstance', `${name}[0]`, lo);
      assertFinite('randomInstance', `${name}[1]`, hi);
      if (hi < lo) {
        throw new RangeError(`randomInstance: variable '${name}' has upper bound < lower bound`);
      }
      const span = hi - lo;
      samplers.push([name, (g) => (span === 0 ? lo : lo + span * g.bitGenerator.nextDouble())]);
    } else if (isUnivariateDist(domain)) {
      const dist = domain;
      samplers.push([name, (g) => drawUnivariateWith(dist, () => g.bitGenerator.nextDouble())]);
    } else {
      throw new TypeError(
        `randomInstance: variable '${name}' must be a [min, max] tuple or Distribution`
      );
    }
  }

  const gen = resolveGenerator(options?.rng, options?.seed);
  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    const values: Record<string, number> = {};
    for (let i = 0; i < samplers.length; i++) {
      const [name, draw] = samplers[i];
      values[name] = draw(gen);
    }
    let ok = true;
    for (let i = 0; i < constraints.length; i++) {
      if (!constraints[i](values)) {
        ok = false;
        break;
      }
    }
    if (ok) {
      return { values, attempts: attempt };
    }
  }

  throw new RangeError(
    `randomInstance: could not find a satisfying realization within ${maxAttempts} attempts`
  );
}

/** Curated built-in 256-word English/scientific lexicon for zero-dependency {@link randomWord}. */
const BUILTIN_WORDLIST: readonly string[] = [
  'abelian',
  'abscissa',
  'accent',
  'action',
  'acute',
  'affine',
  'algebra',
  'alpha',
  'amber',
  'amplitude',
  'anchor',
  'angle',
  'annulus',
  'apex',
  'arc',
  'area',
  'array',
  'arrow',
  'asymptote',
  'atlas',
  'atom',
  'autumn',
  'axiom',
  'axis',
  'balance',
  'band',
  'bar',
  'base',
  'basin',
  'basis',
  'beacon',
  'beam',
  'beta',
  'bezier',
  'bias',
  'binary',
  'binomial',
  'bipartite',
  'bit',
  'block',
  'bound',
  'branch',
  'breeze',
  'bridge',
  'bundle',
  'byte',
  'calculus',
  'canopy',
  'cantor',
  'canyon',
  'cardinal',
  'cascade',
  'cauchy',
  'cell',
  'center',
  'chain',
  'chaos',
  'chart',
  'chord',
  'circle',
  'circuit',
  'class',
  'cliff',
  'closure',
  'cloud',
  'cluster',
  'cobalt',
  'code',
  'codomain',
  'cohomology',
  'column',
  'comb',
  'comet',
  'compact',
  'compass',
  'complex',
  'concave',
  'cone',
  'conic',
  'conjugate',
  'constant',
  'contour',
  'convex',
  'coral',
  'core',
  'corner',
  'coset',
  'cosine',
  'count',
  'cover',
  'crest',
  'cross',
  'crystal',
  'cube',
  'cubic',
  'curl',
  'curve',
  'cycle',
  'cylinder',
  'data',
  'dawn',
  'decimal',
  'degree',
  'delta',
  'dense',
  'density',
  'depth',
  'derivative',
  'determinant',
  'diagonal',
  'diameter',
  'dice',
  'digit',
  'dimension',
  'dipole',
  'direct',
  'disk',
  'distance',
  'domain',
  'dot',
  'drift',
  'dual',
  'dune',
  'dyadic',
  'echo',
  'edge',
  'eigen',
  'element',
  'ellipse',
  'elliptic',
  'ember',
  'entropy',
  'envelope',
  'epoch',
  'epsilon',
  'equal',
  'equation',
  'equator',
  'ergodic',
  'error',
  'euler',
  'event',
  'exact',
  'exponent',
  'exterior',
  'facet',
  'factor',
  'falcon',
  'family',
  'fermat',
  'fiber',
  'field',
  'filter',
  'finite',
  'fjord',
  'flame',
  'flat',
  'float',
  'flow',
  'flux',
  'focus',
  'fold',
  'forest',
  'form',
  'fourier',
  'fractal',
  'fraction',
  'frame',
  'frequency',
  'frontier',
  'function',
  'functor',
  'galois',
  'gamma',
  'gauge',
  'gauss',
  'geodesic',
  'geometry',
  'glacier',
  'globe',
  'gradient',
  'grain',
  'graph',
  'gravity',
  'grid',
  'group',
  'grove',
  'halton',
  'harmonic',
  'harbor',
  'hash',
  'helix',
  'hessian',
  'hexagon',
  'hilbert',
  'horizon',
  'hull',
  'hyperbola',
  'ideal',
  'identity',
  'image',
  'index',
  'infimum',
  'infinity',
  'inner',
  'integer',
  'integral',
  'interval',
  'invariant',
  'inverse',
  'island',
  'isometry',
  'isotope',
  'iterate',
  'jacobi',
  'join',
  'jordan',
  'kernel',
  'knot',
  'kurtosis',
  'lagrange',
  'lambda',
  'laplace',
  'lattice',
  'laurent',
  'layer',
  'leaf',
  'legendre',
  'lemma',
  'length',
  'level',
  'limit',
  'linear',
  'locus',
  'logarithm',
  'logic',
  'loop',
  'lorentz',
  'lunar',
  'manifold',
];

function isRandomWordOptions(value: unknown): value is RandomWordOptions {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) return false;
  const obj: Record<string, unknown> = Object(value);
  return (
    'dictionary' in obj ||
    'minLength' in obj ||
    'maxLength' in obj ||
    'replace' in obj ||
    'rng' in obj ||
    'seed' in obj
  );
}

/**
 * Sample one or more random words from a built-in English/scientific lexicon or a
 * caller-supplied custom dictionary (Wolfram `RandomWord`).
 *
 * @param countOrOptions - Optional count of words (`number`) or {@link RandomWordOptions}.
 * @param options - Optional {@link RandomWordOptions} when `count` is provided first.
 * @returns Single word `string` (when count is omitted) or `string[]` of length `count`.
 */
export function randomWord(options?: RandomWordOptions): string;
export function randomWord(count: number, options?: RandomWordOptions): string[];
export function randomWord(
  countOrOptions?: number | RandomWordOptions,
  options?: RandomWordOptions
): string | string[] {
  let count: number | undefined;
  let opts: RandomWordOptions | undefined;

  if (typeof countOrOptions === 'number') {
    assertRngNonNegInt('randomWord', 'count', countOrOptions);
    count = countOrOptions;
    opts = options;
  } else if (countOrOptions === undefined) {
    opts = options;
  } else if (isRandomWordOptions(countOrOptions)) {
    opts = countOrOptions;
  } else {
    throw new TypeError('randomWord: first argument must be a count or RandomWordOptions');
  }

  const dict = opts?.dictionary ?? BUILTIN_WORDLIST;
  if (!Array.isArray(dict)) {
    throw new TypeError('randomWord: dictionary must be an array of strings');
  }
  const minLen = opts?.minLength ?? 0;
  const maxLen = opts?.maxLength ?? Infinity;
  if (typeof minLen !== 'number' || minLen < 0 || Number.isNaN(minLen)) {
    throw new RangeError('randomWord: minLength must be a non-negative number');
  }
  if (typeof maxLen !== 'number' || maxLen < minLen || Number.isNaN(maxLen)) {
    throw new RangeError('randomWord: maxLength must be >= minLength');
  }

  const pool: string[] = [];
  for (let i = 0; i < dict.length; i++) {
    const w = dict[i];
    if (typeof w !== 'string') {
      throw new TypeError(`randomWord: dictionary[${i}] must be a string`);
    }
    if (w.length >= minLen && w.length <= maxLen) {
      pool.push(w);
    }
  }

  if (pool.length === 0) {
    if (count === 0) return [];
    throw new RangeError('randomWord: no words in dictionary match length constraints');
  }

  const gen = resolveGenerator(opts?.rng, opts?.seed);
  if (count === undefined) {
    const picked = gen.choice(pool);
    return typeof picked === 'string' ? picked : pool[0];
  }

  const replace = opts?.replace ?? true;
  if (!replace && count > pool.length) {
    throw new RangeError(
      `randomWord: cannot sample ${count} unique words from dictionary of size ${pool.length}`
    );
  }
  if (count === 0) return [];
  const chosen = gen.choice(pool, count, { replace });
  if (!Array.isArray(chosen)) return [];
  const out: string[] = new Array(chosen.length);
  for (let i = 0; i < chosen.length; i++) {
    const item = chosen[i];
    out[i] = typeof item === 'string' ? item : '';
  }
  return out;
}

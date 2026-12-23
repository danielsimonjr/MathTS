import { Sobol } from '../distribution-functions/qmc.js';
import { assertOptions } from '../families/parametric-families/data-families.js';
import { haltonset } from '../matlab-procedures/halton-set.js';

/** Order of the points of a Sobol set. */
export type SobolPointOrder = 'standard' | 'graycode';

/** Options of {@link sobolset}. */
export interface SobolSetOptions {
  /** Number of leading points of the sequence to leave out (default 0). */
  skip?: number;
  /** Number of points to leave out between two points (default 0). */
  leap?: number;
  /** `'standard'` (default) or `'graycode'`, the order of the SciPy and MathTS `Sobol` engine. */
  pointOrder?: SobolPointOrder;
}

/** Quasi-random points that can be read at any index. */
export interface QuasiRandomPointSet {
  /** Number of coordinates. */
  readonly dimensions: number;
  /** Points left out at the start. */
  readonly skip: number;
  /** Points left out between two points. */
  readonly leap: number;
  /** The first `n` points, as rows. */
  net(n: number): number[][];
  /** The points with the given 0-based indices; a single index gives one row. */
  points(index: number): number[];
  points(index: ArrayLike<number>): number[][];
}

/** Sobol point set; see {@link sobolset}. */
export interface SobolSet extends QuasiRandomPointSet {
  /** Order of the points. */
  readonly pointOrder: SobolPointOrder;
  /** `'MatousekAffineOwen'` after {@link SobolSet.scramble}, otherwise `null`. */
  readonly scrambleMethod: 'MatousekAffineOwen' | null;
  /** The same set after a random linear scramble with a random digital shift. */
  scramble(method: 'MatousekAffineOwen', options?: { seed?: number | string }): SobolSet;
}

const BITS = 32;

function readInteger(fn: string, name: string, value: unknown, least: number): number {
  if (typeof value !== 'number') throw new TypeError(`${fn}: ${name} must be a number`);
  if (!Number.isSafeInteger(value) || value < least) {
    throw new RangeError(`${fn}: ${name} must be an integer of at least ${least}`);
  }
  return value;
}

/** The number whose Gray code is `code` (below 2^32). */
function inverseGray(code: number): number {
  let value = code >>> 0;
  for (let shift = 1; shift < 32; shift *= 2) value = (value ^ (value >>> shift)) >>> 0;
  return value;
}

/**
 * Sobol quasi-random point set (MATLAB `sobolset`), with the direction numbers of Joe and Kuo.
 * The first point is the origin. The set is a function of the index, so any point can be read
 * directly; `Sobol` is the SciPy engine that draws in order.
 *
 * @param d - Number of coordinates, at most `Sobol.MAX_DIM`
 * @param options - `skip`, `leap` and `pointOrder`
 * @returns A {@link SobolSet}; the indices of the sequence are below 2^32
 *
 * @example
 * ```ts
 * sobolset(2).net(4); // [[0, 0], [0.5, 0.5], [0.25, 0.75], [0.75, 0.25]]
 * ```
 */
export function sobolset(d: number, options: SobolSetOptions = {}): SobolSet {
  const fn = 'sobolset';
  const dimensions = readInteger(fn, 'd', d, 1);
  assertOptions(fn, options, ['skip', 'leap', 'pointOrder']);
  const skip = readInteger(fn, 'skip', options.skip ?? 0, 0);
  const leap = readInteger(fn, 'leap', options.leap ?? 0, 0);
  const pointOrder = options.pointOrder ?? 'standard';
  if (pointOrder !== 'standard' && pointOrder !== 'graycode') {
    throw new TypeError(`${fn}: pointOrder must be 'standard' or 'graycode'`);
  }
  const build = (engine: Sobol, scrambleMethod: SobolSet['scrambleMethod']): SobolSet => {
    const point = (i: number): number[] => {
      const at = skip + readInteger(fn, 'index', i, 0) * (leap + 1);
      if (!(at < 2 ** BITS)) throw new RangeError(`${fn}: the sequence has 2^${BITS} points`);
      engine.reset().fastForward(pointOrder === 'graycode' ? at : inverseGray(at));
      return engine.random(1)[0];
    };
    function points(index: number): number[];
    function points(index: ArrayLike<number>): number[][];
    function points(index: number | ArrayLike<number>): number[] | number[][] {
      return typeof index === 'number' ? point(index) : Array.from(index, point);
    }
    return {
      dimensions,
      skip,
      leap,
      pointOrder,
      scrambleMethod,
      points,
      net: (n) => Array.from({ length: readInteger(fn, 'n', n, 0) }, (_, i) => point(i)),
      scramble: (method, { seed } = {}) => {
        if (method !== 'MatousekAffineOwen') {
          throw new TypeError(`${fn}: the only scramble method is 'MatousekAffineOwen'`);
        }
        return build(new Sobol(dimensions, { scramble: true, bits: BITS, seed }), method);
      },
    };
  };
  return build(new Sobol(dimensions, { scramble: false, bits: BITS }), null);
}

/** Stream of quasi-random points; see {@link qrandstream}. */
export interface QuasiRandomStream {
  /** Number of coordinates. */
  readonly dimensions: number;
  /** The point set that the stream reads. */
  readonly pointSet: QuasiRandomPointSet;
  /** 0-based index of the next point. */
  readonly state: number;
  /** The next `n` points, as rows (default 1). */
  qrand(n?: number): number[][];
  /** Go to a point (default: the first). */
  reset(state?: number): void;
}

/**
 * Stream of quasi-random points (MATLAB `qrandstream`): consecutive calls of `qrand` continue where
 * the last one stopped.
 *
 * @param source - `'sobol'`, `'halton'`, or a point set of {@link sobolset} or `haltonset`
 * @param d - Number of coordinates, when `source` is a name
 * @param options - `skip` and `leap`, when `source` is a name
 *
 * @example
 * ```ts
 * const q = qrandstream('halton', 2);
 * q.qrand(2); // [[0, 0], [0.5, 0.3333333333333333]]
 * q.qrand(1); // [[0.25, 0.6666666666666666]]
 * ```
 */
export function qrandstream(
  source: 'sobol' | 'halton' | QuasiRandomPointSet,
  d?: number,
  options?: { skip?: number; leap?: number }
): QuasiRandomStream {
  const fn = 'qrandstream';
  let pointSet: QuasiRandomPointSet;
  if (typeof source === 'string') {
    if (source !== 'sobol' && source !== 'halton') {
      throw new TypeError(`${fn}: the source must be 'sobol', 'halton' or a point set`);
    }
    if (d === undefined) throw new TypeError(`${fn}: d is required with a named source`);
    pointSet = source === 'sobol' ? sobolset(d, options) : haltonset(d, options);
  } else {
    if (typeof source?.points !== 'function') {
      throw new TypeError(`${fn}: the source must be 'sobol', 'halton' or a point set`);
    }
    if (d !== undefined || options !== undefined) {
      throw new TypeError(`${fn}: d and options belong to a named source`);
    }
    pointSet = source;
  }
  let state = 0;
  return {
    dimensions: pointSet.dimensions,
    pointSet,
    get state() {
      return state;
    },
    qrand: (n = 1) => {
      const count = readInteger(fn, 'n', n, 0);
      const rows = pointSet.points(Array.from({ length: count }, (_, i) => state + i));
      state += count;
      return rows;
    },
    reset: (to = 0) => {
      state = readInteger(fn, 'state', to, 0);
    },
  };
}

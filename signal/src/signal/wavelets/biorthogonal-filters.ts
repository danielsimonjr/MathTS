/**
 * Primal and dual lowpass filters of every wavelet with a scaling function, and the highpass
 * filters that belong to them.
 *
 * Filters follow the Wolfram Language: the taps of a lowpass filter sum to 1, the scaling function
 * solves `φ(x) = 2 Σ a_n φ(2x - n)`, and the wavelet is `ψ(x) = 2 Σ b_n φ(2x - n)` with
 * `b_n = (-1)^n ã_(1-n)`.
 *
 * @packageDocumentation
 */
import { EXTRA_LOWPASS } from './wavelet-filter-table.js';
import { getWaveletFilters, SUPPORTED_WAVELETS } from './wavelet-filters.js';
import { isWavelet, type Wavelet } from './wavelet-families.js';
import { meyerScaling, exactSinc } from './bandlimited-wavelets.js';

/** Taps of a filter; `taps[i]` has the index `start + i`. */
export interface IndexedFilter {
  readonly start: number;
  readonly taps: readonly number[];
}

/** Lowpass filters of a wavelet. An orthogonal wavelet has the same filter twice. */
export interface LowpassPair {
  readonly primal: IndexedFilter;
  readonly dual: IndexedFilter;
}

/** Orthogonal wavelet families that a wavelet name can give. */
export type WaveletFamily = 'Haar' | 'Daubechies' | 'Symlet' | 'Coiflet';

/**
 * A wavelet: a name such as `'haar'`, `'db2'`, `'sym4'`, `'coif1'`, a family, `[family, order]`,
 * or a wavelet object such as `CDFWavelet('5/3')`.
 */
export type WaveletSpec =
  string | readonly [WaveletFamily] | readonly [WaveletFamily, number] | Wavelet;

/** Short name and default order of each family. */
const FAMILIES: Readonly<Record<WaveletFamily, readonly [prefix: string, order: number]>> = {
  Haar: ['haar', 1],
  Daubechies: ['db', 2],
  Symlet: ['sym', 4],
  Coiflet: ['coif', 2],
};

const isFamily = (name: string): name is WaveletFamily => Object.hasOwn(FAMILIES, name);

function filterName(fn: string, wave: Exclude<WaveletSpec, Wavelet>): string {
  const [family, order]: readonly unknown[] = typeof wave === 'string' ? [wave] : wave;
  if (typeof family !== 'string') {
    throw new TypeError(`${fn}: the wavelet family must be a string (got ${typeof family})`);
  }
  let name = family;
  if (isFamily(family)) {
    const [prefix, defaultOrder] = FAMILIES[family];
    if (order !== undefined && (typeof order !== 'number' || !Number.isInteger(order))) {
      throw new TypeError(`${fn}: the wavelet order must be an integer (got ${String(order)})`);
    }
    if (family === 'Haar') {
      if (order !== undefined) throw new RangeError(`${fn}: the Haar wavelet has no order`);
      name = prefix;
    } else {
      name = `${prefix}${order ?? defaultOrder}`;
    }
  }
  if (!SUPPORTED_WAVELETS.includes(name) && !Object.hasOwn(EXTRA_LOWPASS, name)) {
    const names = [...SUPPORTED_WAVELETS, ...Object.keys(EXTRA_LOWPASS)].join(', ');
    throw new RangeError(`${fn}: unsupported wavelet '${name}' (supported: ${names})`);
  }
  return name;
}

function orthogonalFilter(name: string): LowpassPair {
  const taps = (EXTRA_LOWPASS[name] ?? getWaveletFilters(name).recLo).map((v) => v / Math.SQRT2);
  // The scaling function of the coiflet of order N has its first moment at 0.
  const start = name.startsWith('coif') ? -2 * Number(name.slice(4)) : 0;
  const filter = { start, taps };
  return { primal: filter, dual: filter };
}

function multiply(a: readonly number[], b: readonly number[]): number[] {
  const out = new Array<number>(a.length + b.length - 1).fill(0);
  a.forEach((u, i) => b.forEach((v, j) => (out[i + j] += u * v)));
  return out;
}

/** `((1 + z) / 2)^n`, centred on 0 for an even order and on 1/2 for an odd one. */
function splineFilter(n: number): IndexedFilter {
  let taps = [1];
  for (let i = 0; i < n; i++) taps = multiply(taps, [0.5, 0.5]);
  return { start: -Math.floor(n / 2), taps };
}

/**
 * Filters of Cohen, Daubechies and Feauveau (1992): the dual filter is the spline filter of order
 * `m` times `Σ_(j<q) C(q-1+j, j) y^j`, `q = (n + m) / 2`, `y = (2 - z - 1/z) / 4`.
 */
function splineFilters(n: number, m: number): LowpassPair {
  const q = (n + m) / 2;
  let sum = [0];
  let power = [1];
  let binomial = 1;
  for (let j = 0; j < q; j++) {
    // `power` is y^j with 2 j + 1 taps; add it to the middle of the sum.
    const wide = power.map((v) => v * binomial);
    const inset = (wide.length - sum.length) / 2;
    sum = wide.map((v, i) => v + (sum[i - inset] ?? 0));
    binomial = (binomial * (q + j)) / (j + 1);
    power = multiply(power, [-0.25, 0.5, -0.25]);
  }
  const spline = splineFilter(m);
  return {
    primal: splineFilter(n),
    dual: { start: spline.start - (q - 1), taps: multiply(spline.taps, sum) },
  };
}

/**
 * The 9/7 pair: the four zeros at the Nyquist frequency of each filter, and the cubic
 * `1 + 4 y + 10 y² + 20 y³` split into its real and its two complex roots.
 */
function cdf97(): LowpassPair {
  // Real root of 20 y^3 + 10 y^2 + 4 y + 1 by Cardano's formula with one Newton step.
  const f = (y: number): number => ((20 * y + 10) * y + 4) * y + 1;
  let root = -0.3423840948583691;
  root -= f(root) / ((60 * root + 20) * root + 4);
  const y = [-0.25, 0.5, -0.25];
  const linear = y.map((v, i) => -v / root + (i === 1 ? 1 : 0));
  // 20 y^3 + 10 y^2 + 4 y + 1 = (1 - y / root) (1 + c1 y + c2 y^2)
  const c1 = 4 + 1 / root;
  const c2 = -20 * root;
  const quadratic = multiply(y, y).map(
    (v, i) => c2 * v + (i >= 1 && i <= 3 ? c1 * y[i - 1] : 0) + (i === 2 ? 1 : 0)
  );
  const spline = splineFilter(4).taps;
  return {
    primal: { start: -3, taps: multiply(spline, linear) },
    dual: { start: -4, taps: multiply(spline, quadratic) },
  };
}

/** B-spline of order `p` (degree `p - 1`) with the support `[0, p]`. */
export function cardinalSpline(p: number, x: number): number {
  if (!(x >= 0 && x < p)) return 0;
  const values: number[] = Array.from({ length: p }, (_, k) => (x - k >= 0 && x - k < 1 ? 1 : 0));
  for (let order = 2; order <= p; order++) {
    for (let k = 0; k <= p - order; k++) {
      const u = x - k;
      values[k] = (u * values[k] + (order - u) * values[k + 1]) / (order - 1);
    }
  }
  return values[0];
}

/** `Σ_k |B̂(ω + 2πk)|²` for the B-spline of order `p`, as a function of the frequency. */
function splineGram(p: number): (w: number) => number {
  const values = Array.from({ length: p }, (_, k) => cardinalSpline(2 * p, p + k));
  return (w) => values.reduce((s, v, k) => s + (k === 0 ? v : 2 * v * Math.cos(k * w)), 0);
}

/** Fourier coefficients `(1/2π) ∫ g(ω) cos(kω) dω` of an even periodic function, `k = 0..last`. */
function cosineCoefficients(g: (w: number) => number, last: number): number[] {
  const points = 4096;
  const samples = Array.from({ length: points }, (_, i) => g((2 * Math.PI * i) / points));
  return Array.from({ length: last + 1 }, (_, k) => {
    let sum = 0;
    for (let i = 0; i < points; i++) {
      sum += samples[i] * Math.cos((2 * Math.PI * ((k * i) % points)) / points);
    }
    return sum / points;
  });
}

/** Coefficients of the orthonormal scaling function in the B-splines of order `p`. */
export function orthonormalSplineWeights(p: number): number[] {
  const gram = splineGram(p);
  const weights = cosineCoefficients((w) => 1 / Math.sqrt(gram(w)), 400);
  let last = weights.length - 1;
  while (last > 0 && Math.abs(weights[last]) < 1e-17) last--;
  return weights.slice(0, last + 1);
}

/**
 * Battle-Lemarié filter: `cos(ω/2)^p sqrt(S(ω) / S(2ω))` with the Gram function `S` of the splines
 * of order `p`. It is symmetric about 0 for an even order and about 1/2 for an odd one.
 */
export function battleLemarieFilter(degree: number, limit: number): IndexedFilter {
  const p = degree + 1;
  const gram = splineGram(p);
  const even = p - (p % 2);
  const c = cosineCoefficients(
    (w) => Math.cos(w / 2) ** even * Math.sqrt(gram(w) / gram(2 * w)),
    limit + 1
  );
  if (p % 2 === 0) {
    return { start: -limit, taps: filled(-limit, limit, (k) => c[Math.abs(k)]) };
  }
  // One more factor (1 + z) / 2.
  return {
    start: 1 - limit,
    taps: filled(1 - limit, limit, (k) => (c[Math.abs(k)] + c[Math.abs(k - 1)]) / 2),
  };
}

function filled(from: number, to: number, f: (k: number) => number): number[] {
  return Array.from({ length: to - from + 1 }, (_, i) => f(from + i));
}

/** A lowpass filter that samples its scaling function: `a_k = φ(k / 2) / 2`. */
function sampledFilter(phi: (x: number) => number, limit: number): LowpassPair {
  const filter = { start: -limit, taps: filled(-limit, limit, (k) => phi(k / 2) / 2) };
  return { primal: filter, dual: filter };
}

const cache = new Map<string, LowpassPair>();

/** Lowpass filters of a wavelet object. */
function objectFilters(fn: string, wave: Wavelet): LowpassPair {
  const [n, m] = wave.parameters.map(Number);
  switch (wave.family) {
    case 'Symlet':
      return orthogonalFilter(n === 1 ? 'haar' : `sym${n}`);
    case 'Coiflet':
      return orthogonalFilter(`coif${n}`);
    case 'BiorthogonalSpline':
      return splineFilters(n, m);
    case 'ReverseBiorthogonalSpline': {
      const { primal, dual } = splineFilters(n, m);
      return { primal: dual, dual: primal };
    }
    case 'CDF':
      return wave.parameters[0] === '5/3' ? splineFilters(2, 2) : cdf97();
    case 'BattleLemarie': {
      const filter = battleLemarieFilter(n, m);
      return { primal: filter, dual: filter };
    }
    case 'Meyer':
      return sampledFilter((x) => meyerScaling(n, x), m);
    case 'Shannon':
      return sampledFilter(exactSinc, n);
    default:
      throw new RangeError(
        `${fn}: the ${wave.family} wavelet has no scaling function and no filters`
      );
  }
}

/** Lowpass filters of a wavelet name, a `[family, order]` pair or a wavelet object. */
export function lowpassPair(fn: string, wave: WaveletSpec): LowpassPair {
  if (typeof wave !== 'string' && !Array.isArray(wave) && !isWavelet(wave)) {
    throw new TypeError(`${fn}: the wavelet must be a name, [family, order] or a wavelet object`);
  }
  if (!isWavelet(wave)) return orthogonalFilter(filterName(fn, wave));
  const key = `${wave.family} ${wave.parameters.join(' ')}`;
  let filters = cache.get(key);
  if (filters === undefined) {
    filters = objectFilters(fn, wave);
    if (cache.size >= 64) cache.clear();
    cache.set(key, filters);
  }
  return filters;
}

/** Highpass filter `(-1)^n h_(1-n)` of the lowpass filter `h` on the other side. */
export function highpassOf(other: IndexedFilter): IndexedFilter {
  const start = 2 - other.start - other.taps.length;
  const taps = other.taps.map((_, i) => {
    const value = other.taps[other.taps.length - 1 - i];
    return (start + i) % 2 === 0 ? value : -value;
  });
  return { start, taps };
}

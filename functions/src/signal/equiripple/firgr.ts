/**
 * Equiripple FIR filters for general specifications: `firgr` and `fircband`.
 *
 * @packageDocumentation
 */
import { NumericError } from '@danielsimonjr/mathts-core/internal';
import {
  checkOptions,
  finiteSignal,
  integerInRange,
  oneOf,
  type SignalInput,
} from '../spectral/spectral-options.js';
import { firpmord } from '../filters/fir-design-extra.js';
import {
  minimaxAmplitude,
  type AmplitudeBand,
  type AmplitudeSolution,
} from './amplitude-minimax.js';

/** Order of a filter, or how to find the smallest one that meets the ripples. */
export type FirOrder = number | 'minorder' | 'mineven' | 'minodd';

/** Options for {@link firgr}. */
export interface FirgrOptions {
  /**
   * `'symmetric'` (default), or an antisymmetric filter: `'hilbert'`, or `'differentiator'`, whose
   * weights are divided by the frequency in the bands with a nonzero amplitude.
   */
  type?: 'symmetric' | 'hilbert' | 'differentiator';
  /**
   * Property of each frequency: `'n'` (default) is a band edge, `'s'` a band of one point, and
   * `'f'` a band edge where the amplitude is met exactly.
   */
  points?: readonly ('n' | 's' | 'f')[];
  /** Number of the ripple of each band; bands with different numbers have independent ripples. */
  errors?: readonly number[];
  /** Order at which the search for the smallest order starts (default: an estimate). */
  initialOrder?: number;
}

/** An equiripple filter. */
export interface EquirippleFir {
  /** Filter coefficients. */
  h: number[];
  /** Filter order, `h.length - 1`. */
  order: number;
  /** Largest error in each band. */
  ripples: number[];
}

/** One band, or one point, of a specification with its weight. */
interface SpecBand {
  from: number;
  to: number;
  a0: number;
  a1: number;
  exact: number[];
}

function readBands(
  fn: string,
  f: SignalInput,
  a: SignalInput,
  points: FirgrOptions['points']
): SpecBand[] {
  const edges = finiteSignal(fn, f, 'f', 1);
  const amplitudes = finiteSignal(fn, a, 'a', 1);
  if (edges.length !== amplitudes.length) {
    throw new RangeError(`${fn}: f and a must have the same length`);
  }
  if (points !== undefined && points.length !== edges.length) {
    throw new RangeError(`${fn}: points must have one entry per frequency`);
  }
  edges.forEach((v, i) => {
    if (!(v >= 0 && v <= 1) || (i > 0 && v < edges[i - 1])) {
      throw new RangeError(`${fn}: f must increase within [0, 1]`);
    }
  });
  const kind = edges.map((_, i) => oneOf(fn, 'points', points?.[i] ?? 'n', ['n', 's', 'f']));
  const bands: SpecBand[] = [];
  for (let i = 0; i < edges.length; i++) {
    if (kind[i] === 's') {
      const [at, value] = [edges[i], amplitudes[i]];
      bands.push({ from: at, to: at, a0: value, a1: value, exact: [] });
      continue;
    }
    if (i + 1 >= edges.length || kind[i + 1] === 's' || !(edges[i] < edges[i + 1])) {
      throw new RangeError(`${fn}: f must hold pairs of increasing band edges`);
    }
    bands.push({
      from: edges[i],
      to: edges[i + 1],
      a0: amplitudes[i],
      a1: amplitudes[i + 1],
      exact: [i, i + 1].filter((k) => kind[k] === 'f').map((k) => edges[k]),
    });
    i++;
  }
  return bands;
}

const amplitudeOf =
  (b: SpecBand) =>
  (f: number): number =>
    b.to > b.from ? b.a0 + ((b.a1 - b.a0) * (f - b.from)) / (b.to - b.from) : b.a0;

function readWeights(fn: string, name: string, w: SignalInput | undefined, n: number): number[] {
  const weights = w === undefined ? new Array<number>(n).fill(1) : finiteSignal(fn, w, name);
  if (weights.length !== n)
    throw new RangeError(`${fn}: ${name} must have one entry per band (${n})`);
  if (weights.some((v) => !(v > 0))) throw new RangeError(`${fn}: ${name} must be positive`);
  return weights;
}

/**
 * Smallest order that `design` accepts. The search goes up or down from `start`, in steps of
 * `step`, until it finds an order that passes next to one that fails.
 */
export function smallestOrder<T>(
  fn: string,
  start: number,
  step: number,
  least: number,
  design: (order: number) => T | undefined
): T {
  const limit = 1000;
  let order = Math.min(limit, Math.max(least, start));
  let hit = design(order);
  if (hit === undefined) {
    // Widen the steps while the orders fail, then return to the smallest one.
    let jump = step;
    let failed = order;
    while (hit === undefined) {
      failed = order;
      order += jump;
      if (order > limit) throw new NumericError(`${fn}: the filter needs an order above ${limit}`);
      hit = design(order);
      jump *= 2;
    }
    while (order - failed > step) {
      const middle = failed + step * Math.floor((order - failed) / (2 * step));
      const trial = design(middle);
      if (trial === undefined) failed = middle;
      else {
        order = middle;
        hit = trial;
      }
    }
    return hit;
  }
  while (order - step >= least) {
    const trial = design(order - step);
    if (trial === undefined) break;
    order -= step;
    hit = trial;
  }
  return hit;
}

/** Whether an antisymmetric or odd-order filter must be 0 at an end where the amplitude is not. */
function parityFault(order: number, odd: boolean, bands: readonly SpecBand[]): string | undefined {
  const at = (f: number): boolean =>
    bands.some((b) => (b.from <= f && b.to >= f ? Math.abs(amplitudeOf(b)(f)) > 1e-12 : false));
  if (odd && at(0)) return 'an antisymmetric filter is 0 at the frequency 0';
  if (odd !== (order % 2 === 1) && at(1)) {
    return `a ${odd ? 'antisymmetric' : 'symmetric'} filter of ${odd ? 'even' : 'odd'} order is 0 at the Nyquist frequency`;
  }
  return undefined;
}

/**
 * Equiripple FIR filter by a generalized Remez exchange, matching MATLAB `firgr(n, f, a, w)`.
 *
 * Beyond {@link firpm}, the function finds the smallest order that meets given ripples, forces the
 * amplitude at chosen frequencies, takes bands of a single point, and minimizes several independent
 * ripples. Its ripple is the largest error on the continuous bands, not on a frequency grid.
 *
 * @param n - Filter order, or `'minorder'`, `'mineven'` or `'minodd'` for the smallest order
 * @param f - Band edges in pairs, as fractions of the Nyquist frequency
 * @param a - Amplitude at each frequency of `f`, linear in between
 * @param w - Weight of each band; for a smallest order, the largest permitted ripple of each band
 * @param opts - {@link FirgrOptions}
 * @throws RangeError if the amplitude does not fit the symmetry of the filter, NumericError if
 *   forced amplitudes contradict each other
 * @example
 * firgr('minorder', [0, 0.4, 0.5, 1], [1, 1, 0, 0], [0.01, 0.001]).order;
 */
export function firgr(
  n: FirOrder,
  f: SignalInput,
  a: SignalInput,
  w?: SignalInput,
  opts?: FirgrOptions
): EquirippleFir {
  const fn = 'firgr';
  const o = checkOptions(fn, opts, ['type', 'points', 'errors', 'initialOrder']);
  const type = oneOf(fn, 'type', o.type ?? 'symmetric', ['symmetric', 'hilbert', 'differentiator']);
  const odd = type !== 'symmetric';
  const specs = readBands(fn, f, a, o.points);
  const search = typeof n === 'string';
  if (search && w === undefined) {
    throw new TypeError(`${fn}: a smallest order needs the ripple of each band`);
  }
  const given = readWeights(fn, search ? 'the ripples' : 'w', w, specs.length);
  const weights = search ? given.map((r) => 1 / r) : given;
  const errors = o.errors ?? specs.map(() => 0);
  if (errors.length !== specs.length) {
    throw new RangeError(`${fn}: errors must have one entry per band`);
  }
  const names = [...new Set(errors)].sort((p, q) => p - q);

  const bands: AmplitudeBand[] = [];
  specs.forEach((b, i) => {
    const desired = amplitudeOf(b);
    const slope = type === 'differentiator' && Math.max(Math.abs(b.a0), Math.abs(b.a1)) > 1e-4;
    const weight = slope
      ? (v: number): number => weights[i] / Math.max(v, 1e-3)
      : (): number => weights[i];
    bands.push({ from: b.from, to: b.to, desired, weight, group: names.indexOf(errors[i]) });
    for (const at of b.exact) {
      bands.push({ from: at, to: at, desired, weight: () => 1, bound: 0 });
    }
  });
  const design = (order: number): AmplitudeSolution => minimaxAmplitude(fn, { order, odd, bands });
  const result = (s: AmplitudeSolution): EquirippleFir => ({
    h: s.h,
    order: s.h.length - 1,
    ripples: specs.map((_, i) => s.ripples[names.indexOf(errors[i])] / weights[i]),
  });

  if (!search) {
    integerInRange(fn, 'n', n, 1, 1000);
    const fault = parityFault(n, odd, specs);
    if (fault !== undefined) throw new RangeError(`${fn}: ${fault}`);
    return result(design(n));
  }
  oneOf(fn, 'n', n, ['minorder', 'mineven', 'minodd']);
  const parity = ([0, 1] as const).filter(
    (p) =>
      (n === 'minorder' || (n === 'mineven') === (p === 0)) &&
      parityFault(p + 2, odd, specs) === undefined
  );
  if (parity.length === 0)
    throw new RangeError(`${fn}: ${parityFault(n === 'minodd' ? 3 : 2, odd, specs)}`);
  const start = Math.max(
    3,
    integerInRange(fn, 'initialOrder', o.initialOrder ?? estimate(specs, given), 1, 1000)
  );
  const accept = (order: number): EquirippleFir | undefined => {
    const s = design(order);
    return s.ripples.every((r) => r <= 1 + 1e-9) ? result(s) : undefined;
  };
  // The ripple falls with the order within one parity, but not from one parity to the other.
  const candidates = parity.map((p) =>
    smallestOrder(fn, start + ((start + p) % 2), 2, p === 0 ? 2 : 1, accept)
  );
  return candidates.reduce((best, c) => (c.order < best.order ? c : best));
}

/** Order that the formula of Herrmann, Rabiner and Chan gives, or 30 where it does not apply. */
function estimate(specs: readonly SpecBand[], ripples: readonly number[]): number {
  const bands = specs.every((b) => b.a0 === b.a1 && b.to > b.from);
  const gaps = specs.every(
    (b, i) => i === 0 || (b.from > specs[i - 1].to && b.a0 !== specs[i - 1].a0)
  );
  const whole = specs[0].from === 0 && specs[specs.length - 1].to === 1;
  if (!bands || !gaps || !whole || specs.length < 2) return 30;
  const edges = specs.flatMap((b) => [b.from, b.to]).slice(1, -1);
  const { n } = firpmord(
    edges,
    specs.map((b) => b.a0),
    ripples
  );
  return Math.min(1000, Math.max(3, n));
}

/**
 * Equiripple FIR filter with a fixed ripple in some bands, matching MATLAB `fircband(n, f, a, w, c)`.
 *
 * @param n - Filter order
 * @param f - Band edges in pairs, as fractions of the Nyquist frequency
 * @param a - Amplitude at each frequency of `f`, linear in between
 * @param w - Weight of each band of the kind `'w'`, and largest ripple of each band of the kind `'c'`
 * @param c - Kind of each band: `'w'` (weighted) or `'c'` (constrained)
 * @throws NumericError if no filter of the order `n` meets the constraints
 * @example
 * // A passband ripple of 0.01, and the smallest possible stopband ripple
 * fircband(30, [0, 0.4, 0.55, 1], [1, 1, 0, 0], [0.01, 1], ['c', 'w']).h;
 */
export function fircband(
  n: number,
  f: SignalInput,
  a: SignalInput,
  w: SignalInput,
  c: readonly ('w' | 'c')[]
): EquirippleFir {
  const fn = 'fircband';
  integerInRange(fn, 'n', n, 1, 1000);
  const specs = readBands(fn, f, a, undefined);
  const weights = readWeights(fn, 'w', w, specs.length);
  if (!Array.isArray(c) || c.length !== specs.length) {
    throw new RangeError(`${fn}: c must have one entry per band (${specs.length})`);
  }
  const kinds = c.map((k) => oneOf(fn, 'c', k, ['w', 'c']));
  const fault = parityFault(n, false, specs);
  if (fault !== undefined) throw new RangeError(`${fn}: ${fault}`);
  const s = minimaxAmplitude(fn, {
    order: n,
    bands: specs.map((b, i) => ({
      from: b.from,
      to: b.to,
      desired: amplitudeOf(b),
      weight: () => (kinds[i] === 'c' ? 1 : weights[i]),
      bound: kinds[i] === 'c' ? weights[i] : undefined,
    })),
  });
  return {
    h: s.h,
    order: n,
    ripples: specs.map((_, i) => (kinds[i] === 'c' ? weights[i] : s.ripples[0] / weights[i])),
  };
}

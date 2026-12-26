/**
 * Factorization of a wavelet filter pair into lifting steps (Daubechies and Sweldens, 1998).
 *
 * The analysis of a periodic sequence with the even samples `e` and the odd samples `o` is
 * `c = P0 e + P1 o`, `d = Q0 e + Q1 o`, where `P` and `Q` are Laurent polynomials in the shift
 * `(S x)_k = x_(k+1)`. The Euclidean algorithm on `Q0`, `Q1` splits it into steps that add a
 * filtered version of one half to the other half, and one scaling.
 *
 * @packageDocumentation
 */
import {
  highpassOf,
  lowpassPair,
  type IndexedFilter,
  type WaveletSpec,
} from './biorthogonal-filters.js';

/** Laurent polynomial `Σ taps[i] S^(start + i)`. */
type Laurent = IndexedFilter;

/** One step: `half[target] += Σ taps[i] · S^(start + i) half[1 - target]`. */
interface LiftingStep {
  readonly target: 0 | 1;
  readonly filter: Laurent;
}

interface LiftingScheme {
  readonly steps: readonly LiftingStep[];
  /** Half that becomes the lowpass band; the other one becomes the highpass band. */
  readonly low: 0 | 1;
  /** Scale and shift of the lowpass and of the highpass band. */
  readonly lowUnit: { readonly gain: number; readonly shift: number };
  readonly highUnit: { readonly gain: number; readonly shift: number };
}

/** Drop taps that are zero up to rounding. */
function trimmed({ start, taps }: Laurent, scale: number): Laurent {
  const small = (v: number): boolean => Math.abs(v) <= 1e-10 * scale;
  let from = 0;
  let to = taps.length;
  while (from < to && small(taps[from])) from++;
  while (to > from && small(taps[to - 1])) to--;
  return { start: start + from, taps: taps.slice(from, to) };
}

/** `a - q b` on the full index range. */
function subtractProduct(a: Laurent, q: Laurent, b: Laurent): Laurent {
  if (q.taps.length === 0 || b.taps.length === 0) return a;
  const start = a.taps.length === 0 ? q.start + b.start : Math.min(a.start, q.start + b.start);
  const end = Math.max(
    a.taps.length === 0 ? -Infinity : a.start + a.taps.length,
    q.start + b.start + q.taps.length + b.taps.length - 1
  );
  const taps = Array.from({ length: end - start }, (_, i) => a.taps[i + start - a.start] ?? 0);
  q.taps.forEach((u, i) =>
    b.taps.forEach((v, j) => (taps[q.start + b.start + i + j - start] -= u * v))
  );
  return { start, taps };
}

/**
 * Quotient that shortens `a` below the length of `b`. It removes the outer taps of `a` from both
 * ends in turn, so symmetric filters get symmetric steps.
 */
function quotient(a: Laurent, b: Laurent): Laurent {
  const count = a.taps.length - b.taps.length + 1;
  const rest = a.taps.slice();
  const taps = new Array<number>(count).fill(0);
  for (let done = 0, lo = 0, hi = count - 1; done < count; done++) {
    const fromTop = done % 2 === 0;
    const at = fromTop ? hi-- : lo++;
    const factor = fromTop
      ? rest[at + b.taps.length - 1] / b.taps[b.taps.length - 1]
      : rest[at] / b.taps[0];
    taps[at] = factor;
    b.taps.forEach((v, j) => (rest[at + j] -= factor * v));
  }
  return { start: a.start - b.start, taps };
}

/** Even and odd part of a filter: `f_(2m)` and `f_(2m+1)`, with the gain `√2`. */
function polyphase({ start, taps }: IndexedFilter): [Laurent, Laurent] {
  const part = (parity: 0 | 1): Laurent => {
    const first = start + ((((parity - start) % 2) + 2) % 2);
    const own: number[] = [];
    for (let n = first; n < start + taps.length; n += 2) own.push(Math.SQRT2 * taps[n - start]);
    return { start: (first - parity) / 2, taps: own };
  };
  return [part(0), part(1)];
}

function factor(fn: string, wave: WaveletSpec): LiftingScheme {
  const { primal, dual } = lowpassPair(fn, wave);
  const trim = (p: Laurent): Laurent => trimmed(p, 1);
  const low = polyphase(dual).map(trim);
  const high = polyphase(highpassOf(primal)).map(trim);
  const steps: LiftingStep[] = [];
  /** Write row[from] = (row[from] - q row[to]) + q row[to]: the half `to` takes q times `from`. */
  const eliminate = (from: 0 | 1, q: Laurent): void => {
    const to = from === 0 ? 1 : 0;
    for (const row of [low, high]) row[from] = trim(subtractProduct(row[from], q, row[to]));
    steps.push({ target: to, filter: q });
  };
  while (high[0].taps.length > 0 && high[1].taps.length > 0) {
    if (steps.length > 200) throw new RangeError(`${fn}: the wavelet has no lifting factorization`);
    const from = high[0].taps.length >= high[1].taps.length ? 0 : 1;
    eliminate(from, quotient(high[from], high[from === 0 ? 1 : 0]));
  }
  // The highpass band is now one half; what is left in the lowpass row is one last update.
  const highHalf = high[0].taps.length > 0 ? 0 : 1;
  const lowHalf = highHalf === 0 ? 1 : 0;
  const unit = (p: Laurent): { gain: number; shift: number } => {
    if (p.taps.length !== 1) {
      throw new RangeError(`${fn}: the wavelet has no accurate lifting factorization`);
    }
    return { gain: p.taps[0], shift: p.start };
  };
  const lowUnit = unit(low[lowHalf]);
  if (low[highHalf].taps.length > 0) eliminate(highHalf, quotient(low[highHalf], low[lowHalf]));
  return { steps, low: lowHalf, lowUnit, highUnit: unit(high[highHalf]) };
}

const cache = new WeakMap<object, LiftingScheme>();

/** Lifting scheme of a wavelet, checked against its filters. */
function schemeOf(fn: string, wave: WaveletSpec): LiftingScheme {
  const pair = lowpassPair(fn, wave);
  const known = cache.get(pair);
  if (known !== undefined) return known;
  const scheme = factor(fn, wave);
  // An impulse at each parity must give the filter taps back.
  const { dual, primal } = pair;
  const analysis = [dual, highpassOf(primal)];
  const reach = Math.max(...analysis.map((f) => Math.abs(f.start) + f.taps.length));
  const n = 4 * Math.ceil(reach / 2) + 8;
  for (const parity of [0, 1]) {
    const x = new Float64Array(n);
    x[parity] = 1;
    forward(scheme, x, false).forEach((band, b) => {
      const { start, taps } = analysis[b];
      band.forEach((v, k) => {
        // taps[i] with 2 k + start + i = parity (mod n)
        const i = (((parity - 2 * k - start) % n) + n) % n;
        if (!(Math.abs(v - Math.SQRT2 * (taps[i] ?? 0)) < 1e-8)) {
          throw new RangeError(`${fn}: the wavelet has no accurate lifting factorization`);
        }
      });
    });
  }
  cache.set(pair, scheme);
  return scheme;
}

const wrap = (k: number, n: number): number => ((k % n) + n) % n;

function applyStep(halves: Float64Array[], step: LiftingStep, sign: 1 | -1, round: boolean): void {
  const target = halves[step.target];
  const source = halves[1 - step.target];
  const n = target.length;
  const { start, taps } = step.filter;
  for (let k = 0; k < n; k++) {
    let sum = 0;
    for (let i = 0; i < taps.length; i++) sum += taps[i] * source[wrap(k + start + i, n)];
    target[k] += sign * (round ? Math.floor(sum + 0.5) : sum);
  }
}

function forward(
  scheme: LiftingScheme,
  x: Float64Array,
  integer: boolean
): [Float64Array, Float64Array] {
  const n = x.length / 2;
  const halves = [0, 1].map((p) => Float64Array.from({ length: n }, (_, k) => x[2 * k + p]));
  for (const step of scheme.steps) applyStep(halves, step, 1, integer);
  const band = (half: number, { gain, shift }: { gain: number; shift: number }): Float64Array => {
    const scale = integer ? Math.sign(gain) : gain;
    // `+ 0` turns -0 into 0.
    return halves[half].map((_, k) => scale * halves[half][wrap(k + shift, n)] + 0);
  };
  return [band(scheme.low, scheme.lowUnit), band(1 - scheme.low, scheme.highUnit)];
}

/** One level of the lifting transform of a periodic sequence with an even length. */
export function liftForward(
  fn: string,
  wave: WaveletSpec,
  x: Float64Array,
  integer: boolean
): [Float64Array, Float64Array] {
  return forward(schemeOf(fn, wave), x, integer);
}

/** Inverse of {@link liftForward}: the same steps in reverse order with the opposite sign. */
export function liftInverse(
  fn: string,
  wave: WaveletSpec,
  low: Float64Array,
  high: Float64Array,
  integer: boolean
): Float64Array {
  const scheme = schemeOf(fn, wave);
  const n = low.length;
  const halves = [new Float64Array(n), new Float64Array(n)];
  const restore = (
    half: number,
    band: Float64Array,
    { gain, shift }: { gain: number; shift: number }
  ): void => {
    const scale = integer ? Math.sign(gain) : 1 / gain;
    band.forEach((v, k) => (halves[half][wrap(k + shift, n)] = scale * v));
  };
  restore(scheme.low, low, scheme.lowUnit);
  restore(1 - scheme.low, high, scheme.highUnit);
  for (let i = scheme.steps.length - 1; i >= 0; i--)
    applyStep(halves, scheme.steps[i], -1, integer);
  return Float64Array.from({ length: 2 * n }, (_, i) => halves[i % 2][i >> 1] + 0);
}

import { type Distribution, type f64 } from '../types.js';
import { NEGLIGIBLE, type HalfLaw } from './half-law.js';

/** Largest number of masses when the jumps have an unlimited support. */
const MAX_TABLE = 32_768;
/** Largest number of products in one table. */
const MAX_WORK = 1e9;

/**
 * Law of a Poisson number of positive integer jumps, by Panjer's recursion
 * `n p(n) = rate sum_j j f(j) p(n - j)`, whose terms are all positive.
 *
 * @param fn - Name for the error messages
 * @param rate - Expected number of jumps (of any size) of the process
 * @param mass - Probability of a jump of the size `j >= 1`
 * @param above - Probability of a jump larger than `j`
 * @param largest - Largest jump
 */
export function latticeSum(
  fn: string,
  rate: f64,
  mass: (j: number) => f64,
  above: (j: number) => f64,
  largest: number
): HalfLaw {
  const intensity = rate * above(0);
  const limit = Number.isFinite(largest)
    ? Math.max(MAX_TABLE, Math.floor(MAX_WORK / largest))
    : MAX_TABLE;
  // The table starts at 1 instead of exp(-intensity), and is scaled down when it grows.
  let logScale = -intensity;
  const table: f64[] = [1];
  const weights: f64[] = [0];
  let quiet = 0;
  let complete = intensity === 0;
  const window = Number.isFinite(largest) ? largest : 64;
  for (let n = 1; n <= limit && !complete; n++) {
    if (n <= largest) weights.push(rate * n * mass(n));
    let sum = 0;
    for (let j = 1; j <= Math.min(n, largest); j++) sum += weights[j] * table[n - j];
    const p = sum / n;
    table.push(p);
    if (p > 1e200) {
      for (let i = 0; i <= n; i++) table[i] *= 1e-200;
      logScale += 200 * Math.LN10;
    }
    quiet = Math.log(p * n) + logScale < Math.log(NEGLIGIBLE) ? quiet + 1 : 0;
    // The law of the sum has its largest mass before intensity * E[jump]; the masses before it
    // can be small too, so the end is only looked for when most of the probability is behind.
    if (
      quiet >= window &&
      n > window &&
      table.reduce((a, b) => a + b, 0) * Math.exp(logScale) > 0.5
    ) {
      complete = true;
    }
  }
  const scale = Math.exp(logScale);
  const p = Float64Array.from(table, (v) => v * scale);
  if (!complete && Number.isFinite(largest)) {
    throw new RangeError(`${fn}: the sum of the jumps has more than ${limit} values`);
  }
  const end = p.length - 1;
  /**
   * Tail beyond the table: one jump that is large enough by itself. Jumps without an end whose
   * masses are not negligible at the end of the table have a heavy tail, for which this is the
   * leading term.
   */
  const beyond = (x: number): f64 => {
    if (complete) return 0;
    let sum = 0;
    for (let s = 0; s <= end / 2; s++) sum += p[s] * above(Math.max(end / 2, x - s));
    return Math.min(1, rate * sum);
  };
  const lower = new Float64Array(end + 1);
  const upper = new Float64Array(end + 1);
  for (let i = 0, sum = 0; i <= end; i++) lower[i] = sum += p[i];
  upper[end] = beyond(end);
  for (let i = end; i > 0; i--) upper[i - 1] = upper[i] + p[i];
  return {
    atom: p[0],
    density: (x) => (x <= end ? p[x] : beyond(x - 1) - beyond(x)),
    lower: (x) => (x <= end ? lower[x] : 1 - beyond(x)),
    upper: (x) => (x <= end ? upper[x] : beyond(x)),
    average: (g) => {
      let sum = 0;
      for (let y = 1; y <= end; y++) if (p[y] > 0) sum += p[y] * g(y);
      return sum;
    },
    kinks: [],
  };
}

/** Check that the masses of a jump law on the integers add up to 1. */
export function requireLattice(fn: string, jump: Distribution): void {
  const [lo, hi] = jump.support();
  const from = Math.max(lo, jump.quantile(1e-9));
  const to = Math.min(hi, jump.isf(1e-9));
  let total = 0;
  const count = Math.min(to - from, 100_000);
  for (let i = 0; i <= count; i++) total += jump.pmf?.(from + i) ?? jump.pdf(from + i);
  const wanted = jump.cdf(from + count) - jump.cdf(from - 1);
  if (![from, to].every(Number.isInteger) || !(Math.abs(total - wanted) < 1e-8)) {
    throw new RangeError(`${fn}: the values of a discrete jump law must be integers`);
  }
}

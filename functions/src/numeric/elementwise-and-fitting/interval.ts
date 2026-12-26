/**
 * Interval arithmetic with outward rounding, centered intervals, and interval set operations.
 *
 * `Interval` widens each computed lower and upper endpoint by a relative
 * margin (`Number.EPSILON`) and an absolute margin (`Number.MIN_VALUE`).
 * Addition, subtraction, multiplication and division assume binary64
 * round-to-nearest arithmetic. Square root also assumes correctly rounded
 * `Math.sqrt`. For finite inputs the Lean model proves enclosure for
 * these five operations under explicit nearest-rounding comparisons at
 * each step, including widening. The divisor must exclude zero. The
 * center-radius round trip also assumes an exact subtraction residual.
 * The comparison hypotheses are tested on selected binary64 inputs.
 *
 * For `exp`, `log` and nonzero integer `pow` the widening runs twice.
 * Enclosure for these operations still requires the engine's
 * `Math.exp`, `Math.log` and `**` errors to fit inside those margins.
 * ECMAScript provides no such error bound.
 *
 * An infinite endpoint means that the interval has no bound on that side. When
 * an endpoint overflows, the finite side stays finite: `[1e308, 1e308]` added to
 * itself is `[MAX_VALUE, Infinity]` up to the widening, which contains `2e308`.
 *
 * {@link CenteredInterval} (constructed via {@link centeredInterval}) represents
 * the closed interval `[center - radius, center + radius]` directly in
 * center-radius form (Wolfram `CenteredInterval`). {@link intervalUnion},
 * {@link intervalIntersection}, and {@link intervalMemberQ} provide exact
 * set operations over single intervals and coalesced interval unions.
 *
 * @packageDocumentation
 */

/** Relative widening applied to outward-rounded endpoints (one ULP-ish margin). */
const EPS = Number.EPSILON;

/** One step below `x` or lower: a relative epsilon plus one ULP. */
function stepDown(x: number): number {
  return x - Math.abs(x) * EPS - Number.MIN_VALUE;
}

/** One step above `x` or higher: a relative epsilon plus one ULP. */
function stepUp(x: number): number {
  return x + Math.abs(x) * EPS + Number.MIN_VALUE;
}

/**
 * Widen `[lo, hi]` outward by a relative epsilon plus one ULP, then build an `Interval`.
 *
 * A lower endpoint of `Infinity` is an overflow: the true value is a real number above
 * `MAX_VALUE`, and no real number is in `[Infinity, Infinity]`. The endpoint goes back to
 * `MAX_VALUE`, and an upper endpoint of `-Infinity` to `-MAX_VALUE`. A `NaN` endpoint
 * (`Infinity - Infinity`) gives no bound on its side.
 */
function outward(lo: number, hi: number): Interval {
  const loOut = Number.isNaN(lo) ? -Infinity : stepDown(Math.min(lo, Number.MAX_VALUE));
  const hiOut = Number.isNaN(hi) ? Infinity : stepUp(Math.max(hi, -Number.MAX_VALUE));
  return new Interval(loOut, hiOut);
}

/** Apply a second margin to library functions without an ECMAScript accuracy bound. */
function outwardEngine(lo: number, hi: number): Interval {
  const first = outward(lo, hi);
  return new Interval(stepDown(first.lo), stepUp(first.hi));
}

/** Endpoint product. `0 * Infinity` is 0: every real number times 0 is 0. */
function endpointProduct(a: number, b: number): number {
  return a === 0 || b === 0 ? 0 : a * b;
}

/**
 * Endpoint quotient. `Infinity / Infinity` is 0: the quotients of the other endpoints hold the
 * large values, and the quotient by an unbounded divisor comes arbitrarily close to 0.
 */
function endpointQuotient(a: number, b: number): number {
  return Number.isFinite(b) ? a / b : 0;
}

/** The least radius, rounded up, for which `[center - radius, center + radius]` has `end` in it. */
function radiusTo(center: number, end: number): number {
  const d = center - end;
  // The rounding error of the subtraction (Knuth's TwoSum); exact for finite operands.
  const t = d - center;
  const error = center - (d - t) - (end + t);
  const short = d >= 0 ? error > 0 : error < 0;
  return short ? stepUp(Math.abs(d)) : Math.abs(d);
}

/**
 * A closed real interval `[lo, hi]` with outward-rounded arithmetic.
 *
 * Construct via the {@link interval} factory rather than `new Interval(...)`
 * directly (both work; the factory reads more naturally at call sites).
 */
export class Interval {
  /** Inclusive lower endpoint. */
  readonly lo: number;
  /** Inclusive upper endpoint. */
  readonly hi: number;

  /**
   * Construct a closed real interval `[lo, hi]`.
   *
   * @param lo - Lower endpoint (must be `<= hi` and not `NaN`)
   * @param hi - Upper endpoint (must be `>= lo` and not `NaN`)
   * @throws `TypeError` if `lo` or `hi` is not a number
   * @throws `RangeError` if `lo` or `hi` is `NaN`
   * @throws `Error` if `lo > hi`
   */
  constructor(lo: number, hi: number) {
    if (typeof lo !== 'number' || typeof hi !== 'number') {
      throw new TypeError('Interval: endpoints lo and hi must be numbers');
    }
    if (Number.isNaN(lo) || Number.isNaN(hi)) {
      throw new RangeError('Interval: endpoints lo and hi must not be NaN');
    }
    if (lo > hi) {
      throw new Error(`Interval: lo (${lo}) must be <= hi (${hi})`);
    }
    this.lo = lo;
    this.hi = hi;
  }

  /** `[this.lo + b.lo, this.hi + b.hi]`, outward-rounded. */
  add(b: Interval): Interval {
    return outward(this.lo + b.lo, this.hi + b.hi);
  }

  /** `[this.lo - b.hi, this.hi - b.lo]`, outward-rounded. */
  sub(b: Interval): Interval {
    return outward(this.lo - b.hi, this.hi - b.lo);
  }

  /**
   * Interval product: the min/max of all four endpoint products
   * (`lo*lo, lo*hi, hi*lo, hi*hi`), outward-rounded. Correct for any
   * combination of signs.
   */
  mul(b: Interval): Interval {
    const p1 = endpointProduct(this.lo, b.lo);
    const p2 = endpointProduct(this.lo, b.hi);
    const p3 = endpointProduct(this.hi, b.lo);
    const p4 = endpointProduct(this.hi, b.hi);
    return outward(Math.min(p1, p2, p3, p4), Math.max(p1, p2, p3, p4));
  }

  /**
   * Interval quotient. Throws if `b` contains 0 (division would be
   * unbounded). Otherwise the min/max of the four endpoint quotients,
   * outward-rounded.
   */
  div(b: Interval): Interval {
    if (b.contains(0)) {
      throw new Error('Interval.div: divisor interval contains zero');
    }
    const q1 = endpointQuotient(this.lo, b.lo);
    const q2 = endpointQuotient(this.lo, b.hi);
    const q3 = endpointQuotient(this.hi, b.lo);
    const q4 = endpointQuotient(this.hi, b.hi);
    return outward(Math.min(q1, q2, q3, q4), Math.max(q1, q2, q3, q4));
  }

  /** `[-this.hi, -this.lo]`, outward-rounded. */
  neg(): Interval {
    return outward(-this.hi, -this.lo);
  }

  /** `hi - lo`. */
  width(): number {
    return this.hi - this.lo;
  }

  /** `(lo + hi) / 2`, also when `lo + hi` overflows. */
  mid(): number {
    const mid = (this.lo + this.hi) / 2;
    return Number.isFinite(mid) ? mid : this.lo / 2 + this.hi / 2;
  }

  /** Whether the closed interval `[lo, hi]` contains the real number `x`. */
  contains(x: number): boolean {
    return x >= this.lo && x <= this.hi;
  }

  /**
   * Square root, monotonic-increasing over `[0, +Infinity)`. Throws if the
   * interval contains negative values (real square root is undefined there).
   */
  sqrt(): Interval {
    if (this.lo < 0) {
      throw new Error('Interval.sqrt: interval contains negative values');
    }
    return outward(Math.sqrt(this.lo), Math.sqrt(this.hi));
  }

  /** Exponential, monotonic-increasing over all reals. */
  exp(): Interval {
    return outwardEngine(Math.exp(this.lo), Math.exp(this.hi));
  }

  /**
   * Natural log, monotonic-increasing over `(0, +Infinity)`. Throws if the
   * interval is not strictly positive.
   */
  log(): Interval {
    if (this.lo <= 0) {
      throw new Error('Interval.log: interval must be strictly positive');
    }
    return outwardEngine(Math.log(this.lo), Math.log(this.hi));
  }

  /**
   * Integer power `x^n`, monotonic-aware:
   * - `n` odd: `x^n` is monotonic-increasing over all reals, so the result is
   *   `[lo^n, hi^n]`.
   * - `n` even, interval entirely non-negative: monotonic-increasing, so
   *   `[lo^n, hi^n]`.
   * - `n` even, interval entirely non-positive: monotonic-decreasing (in
   *   magnitude, toward zero), so `[hi^n, lo^n]`.
   * - `n` even, interval spans zero: the minimum is `0` (attained at `x=0`)
   *   and the maximum is `max(|lo|, |hi|)^n`.
   * - `n` negative: evaluate both endpoints directly and take their extrema.
   *   Throws when the input interval contains zero.
   * - `n = 0`: `[1, 1]` for every interval.
   *
   * Throws if `n` is not an integer.
   */
  pow(n: number): Interval {
    if (!Number.isInteger(n)) {
      throw new Error('Interval.pow: exponent must be an integer');
    }
    if (n === 0) {
      return outward(1, 1);
    }
    if (n < 0) {
      if (this.contains(0)) {
        throw new Error('Interval.pow: cannot invert an interval containing zero');
      }
      // An intermediate positive power may underflow and create a spurious zero.
      const a = this.lo ** n;
      const b = this.hi ** n;
      return outwardEngine(Math.min(a, b), Math.max(a, b));
    }
    const isOdd = n % 2 !== 0;
    if (isOdd) {
      return outwardEngine(this.lo ** n, this.hi ** n);
    }
    if (this.lo >= 0) {
      return outwardEngine(this.lo ** n, this.hi ** n);
    }
    if (this.hi <= 0) {
      return outwardEngine(this.hi ** n, this.lo ** n);
    }
    const maxAbs = Math.max(Math.abs(this.lo), Math.abs(this.hi));
    return outwardEngine(0, maxAbs ** n);
  }
}

/**
 * Construct an `Interval([lo, hi])`. Throws if `lo > hi` or either endpoint is `NaN`.
 *
 * @param lo - Lower endpoint
 * @param hi - Upper endpoint
 * @returns Closed interval `[lo, hi]`
 */
export function interval(lo: number, hi: number): Interval {
  return new Interval(lo, hi);
}

/**
 * Type guard testing whether `value` is an {@link Interval} instance.
 *
 * @param value - Value to inspect
 * @returns `true` if `value` is an `Interval`
 */
export function isInterval(value: unknown): value is Interval {
  return value instanceof Interval;
}

/**
 * A closed real interval represented in center-radius form `[center - radius, center + radius]`.
 *
 * Mirrors Wolfram Language `CenteredInterval[center, radius]`. Arithmetic methods
 * delegate through outward-rounded {@link Interval} bounds and inherit the same
 * rounding assumptions. Enclosure also requires a radius large enough to cover
 * both endpoints after midpoint rounding. An operation whose
 * result has a bound on one side only, such as one that overflows, throws a `RangeError`.
 */
export class CenteredInterval {
  /** Midpoint (center) of the interval. */
  readonly center: number;
  /** Non-negative half-width (radius) of the interval. */
  readonly radius: number;

  /**
   * Construct a centered interval `[center - radius, center + radius]`.
   *
   * @param center - Midpoint (must be a finite number, or any non-NaN number when `radius === 0`)
   * @param radius - Non-negative half-width (default `0`)
   * @throws `TypeError` if `center` or `radius` is not a number
   * @throws `RangeError` if `center` or `radius` is `NaN`, `radius < 0`, or `center` is infinite with `radius === Infinity`
   */
  constructor(center: number, radius: number = 0) {
    if (typeof center !== 'number' || typeof radius !== 'number') {
      throw new TypeError('CenteredInterval: center and radius must be numbers');
    }
    if (Number.isNaN(center) || Number.isNaN(radius)) {
      throw new RangeError('CenteredInterval: center and radius must not be NaN');
    }
    if (radius < 0) {
      throw new RangeError(`CenteredInterval: radius (${radius}) must be >= 0`);
    }
    if (!Number.isFinite(center) && radius === Infinity) {
      throw new RangeError(
        'CenteredInterval: infinite center with infinite radius is indeterminate'
      );
    }
    this.center = center;
    this.radius = radius;
  }

  /**
   * Convert an endpoint {@link Interval} into an enclosing {@link CenteredInterval}.
   *
   * Uses `radius = max(center - lo, hi - center)`, rounded up, so floating-point rounding
   * of the midpoint and of the radius never shrinks the enclosure below `[lo, hi]`.
   *
   * @param iv - Endpoint interval to enclose
   * @returns Enclosing `CenteredInterval`
   * @throws `TypeError` if `iv` is not an {@link Interval}
   * @throws `RangeError` if `iv` is one-sided infinite (cannot be centered symmetrically)
   */
  static fromInterval(iv: Interval): CenteredInterval {
    if (!isInterval(iv)) {
      throw new TypeError('CenteredInterval.fromInterval: expected an Interval');
    }
    if (iv.lo === -Infinity && iv.hi === Infinity) {
      return new CenteredInterval(0, Infinity);
    }
    if (!Number.isFinite(iv.lo) || !Number.isFinite(iv.hi)) {
      if (iv.lo === iv.hi) {
        return new CenteredInterval(iv.lo, 0);
      }
      throw new RangeError(
        'CenteredInterval.fromInterval: one-sided infinite interval cannot be centered symmetrically'
      );
    }
    const center = iv.lo / 2 + iv.hi / 2;
    const radius = Math.max(radiusTo(center, iv.lo), radiusTo(center, iv.hi));
    return new CenteredInterval(center, radius);
  }

  /**
   * Convert to an outward-rounded endpoint {@link Interval} `[center - radius, center + radius]`.
   *
   * When `radius === 0`, returns the exact degenerate interval `[center, center]`.
   * When `radius === Infinity`, returns `[-Infinity, Infinity]`.
   */
  toInterval(): Interval {
    if (this.radius === 0) {
      return new Interval(this.center, this.center);
    }
    if (this.radius === Infinity) {
      return new Interval(-Infinity, Infinity);
    }
    return outward(this.center - this.radius, this.center + this.radius);
  }

  /** Outward-rounded lower bound of `[center - radius, center + radius]`. */
  get lo(): number {
    return this.toInterval().lo;
  }

  /** Outward-rounded upper bound of `[center - radius, center + radius]`. */
  get hi(): number {
    return this.toInterval().hi;
  }

  /** Full width `2 * radius`. */
  width(): number {
    return 2 * this.radius;
  }

  /** Midpoint (`center`). */
  mid(): number {
    return this.center;
  }

  /** Whether the outward-rounded interval contains the real number `x`. */
  contains(x: number): boolean {
    return this.toInterval().contains(x);
  }

  /** Sum `this + b`, rigorously enclosed in center-radius form. */
  add(b: CenteredInterval): CenteredInterval {
    return CenteredInterval.fromInterval(this.toInterval().add(b.toInterval()));
  }

  /** Difference `this - b`, rigorously enclosed in center-radius form. */
  sub(b: CenteredInterval): CenteredInterval {
    return CenteredInterval.fromInterval(this.toInterval().sub(b.toInterval()));
  }

  /** Product `this * b`, rigorously enclosed in center-radius form. */
  mul(b: CenteredInterval): CenteredInterval {
    return CenteredInterval.fromInterval(this.toInterval().mul(b.toInterval()));
  }

  /** Quotient `this / b`, throwing if `b` contains `0`. */
  div(b: CenteredInterval): CenteredInterval {
    return CenteredInterval.fromInterval(this.toInterval().div(b.toInterval()));
  }

  /** Negation `-this`. */
  neg(): CenteredInterval {
    return new CenteredInterval(-this.center, this.radius);
  }

  /** Square root, throwing if the interval contains negative values. */
  sqrt(): CenteredInterval {
    return CenteredInterval.fromInterval(this.toInterval().sqrt());
  }

  /** Exponential `exp(this)`. */
  exp(): CenteredInterval {
    return CenteredInterval.fromInterval(this.toInterval().exp());
  }

  /** Natural logarithm `log(this)`, throwing if the interval is not strictly positive. */
  log(): CenteredInterval {
    return CenteredInterval.fromInterval(this.toInterval().log());
  }

  /** Integer power `this^n`, throwing if `n` is not an integer or division by zero occurs. */
  pow(n: number): CenteredInterval {
    return CenteredInterval.fromInterval(this.toInterval().pow(n));
  }
}

/**
 * Construct a {@link CenteredInterval} representing `[center - radius, center + radius]`.
 *
 * Matches Wolfram Language `CenteredInterval[center, radius]`.
 *
 * @param center - Interval midpoint
 * @param radius - Non-negative half-width (default `0`)
 * @returns A {@link CenteredInterval} instance
 */
export function centeredInterval(center: number, radius: number = 0): CenteredInterval {
  return new CenteredInterval(center, radius);
}

/**
 * Type guard testing whether `value` is a {@link CenteredInterval} instance.
 *
 * @param value - Value to inspect
 * @returns `true` if `value` is a `CenteredInterval`
 */
export function isCenteredInterval(value: unknown): value is CenteredInterval {
  return value instanceof CenteredInterval;
}

/** A single interval representation accepted by interval set operations. */
export type IntervalLike = Interval | CenteredInterval;

/** A single interval or a collection of intervals representing a union set. */
export type IntervalInput = IntervalLike | readonly IntervalLike[];

/** Convert a single {@link IntervalLike} to an {@link Interval}, validating type. */
function coerceSingleInterval(fnName: string, value: unknown): Interval {
  if (isInterval(value)) return value;
  if (isCenteredInterval(value)) return value.toInterval();
  throw new TypeError(`${fnName}: expected an Interval, CenteredInterval, or array of intervals`);
}

/** Flatten and coalesce an {@link IntervalInput} into sorted, disjoint {@link Interval} components. */
function normalizeIntervalSet(fnName: string, input: IntervalInput): Interval[] {
  const raw: Interval[] = [];
  if (Array.isArray(input)) {
    for (let i = 0; i < input.length; i++) {
      raw.push(coerceSingleInterval(fnName, input[i]));
    }
  } else {
    raw.push(coerceSingleInterval(fnName, input));
  }
  return coalesceSorted(raw);
}

/** Sort a list of intervals by `(lo, hi)` and merge overlapping or touching components. */
function coalesceSorted(raw: Interval[]): Interval[] {
  if (raw.length <= 1) return raw.slice();
  const sorted = raw.slice().sort((a, b) => (a.lo !== b.lo ? a.lo - b.lo : a.hi - b.hi));
  const merged: Interval[] = [sorted[0]!];
  for (let i = 1; i < sorted.length; i++) {
    const next = sorted[i]!;
    const last = merged[merged.length - 1]!;
    if (next.lo <= last.hi) {
      if (next.hi > last.hi) {
        merged[merged.length - 1] = new Interval(last.lo, next.hi);
      }
    } else {
      merged.push(next);
    }
  }
  return merged;
}

/** Intersect two sorted, disjoint interval lists in `O(|a| + |b|)` time. */
function intersectTwoSets(a: readonly Interval[], b: readonly Interval[]): Interval[] {
  const out: Interval[] = [];
  let i = 0;
  let j = 0;
  while (i < a.length && j < b.length) {
    const ai = a[i]!;
    const bj = b[j]!;
    const lo = Math.max(ai.lo, bj.lo);
    const hi = Math.min(ai.hi, bj.hi);
    if (lo <= hi) {
      out.push(new Interval(lo, hi));
    }
    if (ai.hi < bj.hi) {
      i++;
    } else {
      j++;
    }
  }
  return out;
}

/**
 * Compute the coalesced set union of zero or more intervals (or interval sets).
 *
 * Overlapping and touching closed intervals (e.g. `[1, 2]` and `[2, 3]`) are
 * merged into a single component. Returns a sorted array of disjoint
 * {@link Interval} components (`[]` for empty input).
 *
 * Matches Wolfram Language `IntervalUnion[int1, int2, ...]`.
 *
 * @param intervals - Intervals, centered intervals, or arrays of intervals to unite
 * @returns Sorted, disjoint array of coalesced {@link Interval} components
 * @throws `TypeError` if any argument is not an interval or interval array
 */
export function intervalUnion(...intervals: IntervalInput[]): Interval[] {
  const raw: Interval[] = [];
  for (let i = 0; i < intervals.length; i++) {
    const arg = intervals[i];
    if (Array.isArray(arg)) {
      for (let j = 0; j < arg.length; j++) {
        raw.push(coerceSingleInterval('intervalUnion', arg[j]));
      }
    } else {
      raw.push(coerceSingleInterval('intervalUnion', arg));
    }
  }
  return coalesceSorted(raw);
}

/**
 * Compute the exact set intersection of intervals (or multi-interval union sets).
 *
 * Always returns a sorted, disjoint array of {@link Interval} components so
 * intersections of multi-interval unions compose directly with
 * {@link intervalUnion} and {@link intervalMemberQ}:
 * - Disjoint inputs (or zero arguments) return `[]` (empty set).
 * - Touching closed intervals `[1, 2]` and `[2, 3]` return `[Interval(2, 2)]`.
 * - Multi-interval unions yield all overlapping components in ascending order.
 *
 * Matches Wolfram Language `IntervalIntersection[int1, int2, ...]`.
 *
 * @param intervals - Intervals, centered intervals, or arrays of intervals to intersect
 * @returns Sorted, disjoint array of {@link Interval} components in the intersection (`[]` if empty)
 * @throws `TypeError` if any argument is not an interval or interval array
 */
export function intervalIntersection(...intervals: IntervalInput[]): Interval[] {
  if (intervals.length === 0) return [];
  let acc = normalizeIntervalSet('intervalIntersection', intervals[0]!);
  for (let i = 1; i < intervals.length; i++) {
    const next = normalizeIntervalSet('intervalIntersection', intervals[i]!);
    if (acc.length === 0 || next.length === 0) {
      acc = [];
    } else {
      acc = intersectTwoSets(acc, next);
    }
  }
  return acc;
}

/**
 * Test whether a real number `x` belongs to `iv`, or whether every point of a
 * sub-interval / interval union `x` is contained in `iv` (`x ⊆ iv`).
 *
 * Adjacent or overlapping components of `iv` are coalesced before testing
 * sub-interval containment, so `[1.5, 2.5]` is recognized as contained in
 * `[interval(1, 2), interval(2, 3)]`. Returns `false` when `x` is `NaN`, and
 * `true` when `x` is the empty interval set `[]`.
 *
 * Matches Wolfram Language `IntervalMemberQ[interval, x]`.
 *
 * @param iv - Target interval, centered interval, or interval union array
 * @param x - Real number or sub-interval (or interval union) to test for membership/containment
 * @returns `true` if `x` is a member/subset of `iv`, otherwise `false`
 * @throws `TypeError` if `iv` is not an interval/interval array, or `x` is neither a number nor an interval/interval array
 */
export function intervalMemberQ(iv: IntervalInput, x: number | IntervalInput): boolean {
  const host = normalizeIntervalSet('intervalMemberQ', iv);
  if (typeof x === 'number') {
    if (Number.isNaN(x)) return false;
    for (let i = 0; i < host.length; i++) {
      if (host[i]!.contains(x)) return true;
    }
    return false;
  }
  const sub = normalizeIntervalSet('intervalMemberQ', x);
  // Every component of sub must be contained in some coalesced component of host.
  for (let i = 0; i < sub.length; i++) {
    const part = sub[i]!;
    let covered = false;
    for (let j = 0; j < host.length; j++) {
      const h = host[j]!;
      if (h.lo <= part.lo && part.hi <= h.hi) {
        covered = true;
        break;
      }
    }
    if (!covered) return false;
  }
  return true;
}

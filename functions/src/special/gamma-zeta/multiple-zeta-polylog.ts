/**
 * Multiple polylogarithms and multiple zeta values (Wolfram `MultiplePolyLog`, `MultipleZeta`, #1631).
 *
 * @packageDocumentation
 */

import { Complex, isComplex } from '@danielsimonjr/mathts-core';
import {
  cxAbs,
  cxAdd,
  cxDiv,
  cxExp,
  cxMul,
  cxScale,
  cxSub,
  type Cx,
} from '@danielsimonjr/mathts-core/special';
import { assertLoopOrder } from '../../shared/limits.js';
import { readScalar } from '../special-args.js';

const ONE: Cx = { re: 1, im: 0 };
const ZERO: Cx = { re: 0, im: 0 };

/** Largest depth. */
const MAX_DEPTH = 1000;

/** Terms of the tail expansion. */
const TAIL_TERMS = 32;

/** Largest number of explicitly summed indices. */
const MAX_INDEX = 4_000_000;

/** `n^{-s}`. */
function negativePower(n: number, s: Cx): Cx {
  const ln = Math.log(n);
  if (s.im === 0) return { re: Math.exp(-s.re * ln), im: 0 };
  return cxExp({ re: -s.re * ln, im: -s.im * ln });
}

/**
 * `Σ_{n1 > n2 > … > nk > 0} Π z_j^{n_j} / n_j^{s_j}`.
 *
 * With `w_j = z_1 ⋯ z_j`, the scaled tails `B_j(n) = w_j^{-n} Σ_{m>n} z_j^m m^{-s_j} w_{j-1}^m B_{j-1}(m)` satisfy
 * `B_j(n-1) = w_j (B_j(n) + n^{-s_j} B_{j-1}(n))`, and the sum is `B_k(0)`. The recurrence starts at a
 * large index from the expansion `B_j(n) ~ n^{-e_j} Σ_i a_{j,i} n^{-i}`, whose coefficients follow from
 * the recurrence itself.
 */
function nestedSum(fn: string, s: readonly Cx[], z: readonly Cx[]): Cx {
  const depth = s.length;
  const w: Cx[] = [];
  const unit: boolean[] = [];
  const e: Cx[] = [];
  let weight = 0;
  let start = 40;
  for (let j = 0; j < depth; j++) {
    const product = j === 0 ? z[0] : cxMul(w[j - 1], z[j]);
    const size = cxAbs(product);
    if (size > 1 + 1e-14) {
      throw new RangeError(
        `${fn}: the series diverges: |z_1 ... z_${j + 1}| = ${size} must be at most 1`
      );
    }
    const gap = cxAbs(cxSub(product, ONE));
    unit.push(gap < 1e-13);
    w.push(unit[j] ? ONE : product);
    const below = j === 0 ? ZERO : e[j - 1];
    e.push(cxAdd(cxAdd(below, s[j]), { re: unit[j] ? -1 : 0, im: 0 }));
    if (size > 1 - 1e-13 && !(e[j].re > 0)) {
      throw new RangeError(
        `${fn}: the series diverges: the exponents s_1, ..., s_${j + 1} are too small for |z_1 ... z_${j + 1}| = 1`
      );
    }
    weight += cxAbs(s[j]);
    // The expansion needs n |1 - w_j| of some tens; a power |w_j|^n below 1e-17 needs no expansion.
    if (!unit[j]) start = Math.max(start, Math.min(40 / gap, size > 0 ? 40 / -Math.log(size) : 1));
  }
  start = Math.ceil(Math.max(start, 30 + 2 * weight));
  assertLoopOrder(fn, 'the number of terms', start, MAX_INDEX);

  // Coefficients a_{j,i} of B_j, from w_j^{-1} B_j(n-1) - B_j(n) = n^{-s_j} B_{j-1}(n).
  let previous: Cx[] = [ONE, ...new Array<Cx>(TAIL_TERMS - 1).fill(ZERO)];
  const tails: Cx[] = [];
  for (let j = 0; j < depth; j++) {
    const a: Cx[] = [];
    const inverse = cxAbs(w[j]) === 0 ? ZERO : cxDiv(ONE, w[j]);
    // Row i of the matching: Σ_{m} c(e+i-m, m) a_{i-m} w^{-1} - a_i = b_i, c(x, m) = (x)_m / m!.
    const lag = unit[j] ? 1 : 0;
    for (let i = 0; i < TAIL_TERMS; i++) {
      let rhs = previous[i];
      for (let l = 0; l < i; l++) {
        const m = i - l + lag;
        let c = ONE;
        for (let t = 0; t < m; t++) {
          c = cxScale(cxMul(c, cxAdd(e[j], { re: l + t, im: 0 })), 1 / (t + 1));
        }
        rhs = cxSub(rhs, cxMul(cxMul(c, a[l]), inverse));
      }
      const pivot = unit[j] ? cxAdd(e[j], { re: i, im: 0 }) : cxSub(inverse, ONE);
      a.push(cxDiv(rhs, pivot));
    }
    // The start index makes the terms decrease over the whole length of the expansion.
    let sum: Cx = ZERO;
    for (let i = TAIL_TERMS - 1; i >= 0; i--) sum = cxAdd(cxScale(sum, 1 / start), a[i]);
    tails.push(cxMul(sum, negativePower(start, e[j])));
    if (cxAbs(w[j]) === 0) tails[j] = ZERO;
    previous = a;
  }

  for (let n = start; n >= 1; n--) {
    // Downwards in j, so that B_{j-1}(n) is still the value at n.
    for (let j = depth - 1; j >= 0; j--) {
      const inner = j === 0 ? ONE : tails[j - 1];
      const added = cxAdd(tails[j], cxMul(negativePower(n, s[j]), inner));
      tails[j] = unit[j] ? added : cxMul(w[j], added);
    }
  }
  return tails[depth - 1];
}

function readList(fn: string, label: string, v: unknown): Cx[] {
  if (!Array.isArray(v)) throw new TypeError(`${fn}: ${label} must be an array of numbers`);
  assertLoopOrder(fn, 'depth', v.length, MAX_DEPTH);
  return v.map((x, i) => readScalar(fn, `${label}[${i}]`, x));
}

/**
 * Multiple polylogarithm `Li_{s1,…,sk}(z1, …, zk) = Σ_{n1 > n2 > … > nk > 0} Π_j z_j^{n_j} / n_j^{s_j}` (Wolfram
 * `MultiplePolyLog`), where its series converges: `|z_1 ⋯ z_j| <= 1` for every `j`.
 *
 * @param s - Exponents `s_1, …, s_k`
 * @param z - Arguments `z_1, …, z_k`
 *
 * @example
 * MultiplePolyLog([2], [0.5]) // 0.5822405264650125
 * MultiplePolyLog([1, 1], [0.5, 1]) // 0.2402265069591007 (= ln²(2)/2)
 */
export function MultiplePolyLog(s: readonly number[], z: readonly number[]): number;
export function MultiplePolyLog(
  s: readonly (number | Complex)[],
  z: readonly (number | Complex)[]
): number | Complex;
export function MultiplePolyLog(
  s: readonly (number | Complex)[],
  z: readonly (number | Complex)[]
): number | Complex {
  const fn = 'MultiplePolyLog';
  const exponents = readList(fn, 's', s);
  const points = readList(fn, 'z', z);
  if (exponents.length !== points.length) {
    throw new RangeError(
      `${fn}: s and z must have the same length, got ${exponents.length} and ${points.length}`
    );
  }
  if (exponents.length === 0) return 1;
  if ([...exponents, ...points].some((v) => Number.isNaN(v.re) || Number.isNaN(v.im))) return NaN;
  const v = nestedSum(fn, exponents, points);
  return [...s, ...z].some((x) => isComplex(x)) ? new Complex(v.re, v.im) : v.re;
}

/**
 * Multiple zeta function `ζ(s1, …, sk) = Σ_{n1 > n2 > … > nk > 0} Π_j n_j^{-s_j}` (Wolfram `MultipleZeta`), where
 * its series converges: `Re(s_1 + ⋯ + s_j) > j` for every `j`.
 *
 * @param s - Exponents `s_1, …, s_k` (`s_1` belongs to the largest index)
 *
 * @example
 * MultipleZeta([2, 1]) // 1.2020569031595942 (= ζ(3))
 */
export function MultipleZeta(s: readonly number[]): number;
export function MultipleZeta(s: readonly (number | Complex)[]): number | Complex;
export function MultipleZeta(s: readonly (number | Complex)[]): number | Complex {
  const fn = 'MultipleZeta';
  const exponents = readList(fn, 's', s);
  if (exponents.length === 0) return 1;
  if (exponents.some((v) => Number.isNaN(v.re) || Number.isNaN(v.im))) return NaN;
  const v = nestedSum(
    fn,
    exponents,
    exponents.map(() => ONE)
  );
  return s.some((x) => isComplex(x)) ? new Complex(v.re, v.im) : v.re;
}

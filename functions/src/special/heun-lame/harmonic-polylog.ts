/**
 * Harmonic polylogarithms (Remiddi and Vermaseren 2000; Wolfram Language `HarmonicPolyLog`).
 *
 * `H(a_1, ..., a_n; x)` is the iterated integral `∫_0^x f_{a_1}(t) H(a_2, ..., a_n; t) dt` with
 * `f_0 = 1/t`, `f_1 = 1/(1-t)` and `f_{-1} = 1/(1+t)`. All tails of the letter word are carried
 * together: near 0 by series in `x` and `ln x`, and from there by Taylor steps, in which every
 * kernel is a geometric series.
 *
 * @packageDocumentation
 */

import type { Complex } from '@danielsimonjr/mathts-core';
import {
  cxAbs,
  cxAdd,
  cxInv,
  cxIsFinite,
  cxIsNaN,
  cxLog,
  cxMul,
  cxScale,
  cxSub,
  type Cx,
} from '@danielsimonjr/mathts-core/special';
import { fromCx, toCx, type ScalarOrComplex } from '../elementwise-args.js';
import { distanceToSingular, pathAround, type SingularPoint } from './analytic-path.js';

const FN = 'HarmonicPolyLog';
const ZERO: Cx = { re: 0, im: 0 };
const ONE: Cx = { re: 1, im: 0 };
const MAX_WEIGHT = 40;
/** Radius of the series in `x` and `ln x` about 0. */
const START_RADIUS = 0.4;
/** Step length as a fraction of the distance to the nearest singular point. */
const STEP_FRACTION = 0.4;
/** Terms of a series whose ratio is at most 0.4. */
const TERMS = 44;
/** A walk to a singular point ends at this distance; the rest is below the rounding error. */
const END_DISTANCE = 1e-24;

type Letter = -1 | 0 | 1;

/**
 * The values of the tails `H(a_k, ..., a_n; x)`, `k = 0 ... n`, for `0 < |x| <= 0.4`.
 * Each tail is `Σ_j ln^j(x) Σ_i c_ij x^i`, integrated term by term with
 * `∫ x^{i-1} ln^j x = x^i ln^j x / i - (j/i) ∫ x^{i-1} ln^{j-1} x`.
 */
function startAtOrigin(word: readonly Letter[], x: Cx): Cx[] {
  const n = word.length;
  let tail: Float64Array[] = [new Float64Array(TERMS)];
  tail[0][0] = 1;
  const tails: Float64Array[][] = [tail];
  for (let k = n - 1; k >= 0; k--) {
    const integrand = tail.map((c) => {
      if (word[k] === 0) return c;
      // Multiply by x f(x) = x Σ (±x)^i; index i then stands for x^{i-1} dx.
      const out = new Float64Array(TERMS);
      for (let i = 1; i < TERMS; i++) out[i] = word[k] * out[i - 1] + c[i - 1];
      return out;
    });
    const next = Array.from({ length: tail.length + 1 }, () => new Float64Array(TERMS));
    for (let j = tail.length - 1; j >= 0; j--) {
      next[j + 1][0] += integrand[j][0] / (j + 1);
      for (let i = 1; i < TERMS; i++) {
        let c = integrand[j][i] / i;
        for (let l = j; l >= 0; l--) {
          next[l][i] += c;
          c *= -l / i;
        }
      }
    }
    while (next.length > 1 && next[next.length - 1].every((c) => c === 0)) next.pop();
    tail = next;
    tails.unshift(tail);
  }
  const log = cxLog(x);
  return tails.map((series) => {
    let value = ZERO;
    for (let j = series.length - 1; j >= 0; j--) {
      let inner = ZERO;
      for (let i = TERMS - 1; i >= 0; i--) {
        inner = cxAdd(cxMul(inner, x), { re: series[j][i], im: 0 });
      }
      value = cxAdd(cxMul(value, log), inner);
    }
    return value;
  });
}

/** One Taylor step of length `h` from the point `centre + offset`. */
function step(word: readonly Letter[], values: readonly Cx[], centre: Letter, offset: Cx, h: Cx) {
  // f_a(t) = 1/t, 1/(1-t), 1/(1+t): with the distance d(t), t f = Σ (± h/d)^i h/d.
  const ratio = (a: Letter): { first: Cx; ratio: Cx } => {
    if (a === 1) {
      const inverse = cxMul(h, cxInv({ re: 1 - centre - offset.re, im: -offset.im }));
      return { first: inverse, ratio: inverse };
    }
    const inverse = cxMul(
      h,
      cxInv({ re: (a === 0 ? centre : 1 + centre) + offset.re, im: offset.im })
    );
    return { first: inverse, ratio: cxScale(inverse, -1) };
  };
  const n = word.length;
  const out = values.slice();
  let tail: Cx[] = [ONE, ...new Array<Cx>(TERMS - 1).fill(ZERO)];
  for (let k = n - 1; k >= 0; k--) {
    const kernel = ratio(word[k]);
    const next: Cx[] = [values[k]];
    let convolution = ZERO;
    let sum = values[k];
    for (let i = 0; i < TERMS - 1; i++) {
      convolution = cxAdd(cxMul(convolution, kernel.ratio), cxMul(kernel.first, tail[i]));
      const c = cxScale(convolution, 1 / (i + 1));
      next.push(c);
      sum = cxAdd(sum, c);
    }
    out[k] = sum;
    tail = next;
  }
  return out;
}

/**
 * The singular points of the kernels of a word, passed on the side of the principal branch for
 * travel in `direction`.
 */
function singularPoints(word: readonly Letter[], direction: Cx): SingularPoint[] {
  const above = direction.re >= 0 ? 1 : -1;
  const points: SingularPoint[] = [
    { at: ZERO, side: above },
    { at: { re: -1, im: 0 }, side: above },
    { at: ONE, side: above === 1 ? -1 : 1 },
  ];
  return points.filter((s) => word.some((a) => a === s.at.re));
}

/** Carry the tails from `from` to `to`; a singular end point is approached to 1e-24. */
function walk(word: readonly Letter[], start: Cx[], from: Cx, to: Cx): Cx[] {
  const singular = singularPoints(word, cxSub(to, from));
  const end = singular.find((s) => cxAbs(cxSub(s.at, to)) === 0);
  const centre = (end?.at.re ?? 0) as Letter;
  const toLocal = (z: Cx): Cx => ({ re: z.re - centre, im: z.im });
  const local = singular.map((s) => ({ ...s, at: toLocal(s.at) }));
  let values = start;
  let z = toLocal(from);
  for (const target of pathAround(from, to, singular).map(toLocal)) {
    for (;;) {
      const rest = cxSub(target, z);
      const remaining = cxAbs(rest);
      const reach = STEP_FRACTION * distanceToSingular(z, local);
      if (remaining === 0 || reach < END_DISTANCE) break;
      const last = remaining <= reach;
      const h = last ? rest : cxScale(rest, reach / remaining);
      values = step(word, values, centre, z, h);
      z = last ? target : cxAdd(z, h);
      if (last) break;
    }
  }
  return values;
}

/** The value where the first letter is singular at `x = 1` or `x = -1`, or `null` when finite. */
function divergentValue(word: readonly Letter[], x: Cx): Cx | null {
  const isEnd = x.im === 0 && Math.abs(x.re) === 1;
  if (!isEnd || word[0] !== x.re) return null;
  let leading = 0;
  while (word[leading] === x.re) leading++;
  const rest = word.slice(leading);
  // ln^m(x) vanishes at x = 1 and compensates the pole. At -1 it does not vanish.
  if (x.re === 1 && rest.length > 0 && rest.every((a) => a === 0)) return null;
  // The leading letters give ln^k(1 ∓ x)/k!, times the value of the rest.
  const factor = rest.length === 0 ? ONE : fromOrigin(rest, x)[0];
  const sign = x.re === 1 || leading % 2 === 0 ? 1 : -1;
  const infinite = (v: number): number => (v === 0 ? 0 : sign * v * Infinity);
  return { re: infinite(factor.re), im: infinite(factor.im) };
}

/** The tails at `x`, with the regularised lower limit 0. */
function fromOrigin(word: readonly Letter[], x: Cx): Cx[] {
  const size = cxAbs(x);
  if (size <= START_RADIUS) return startAtOrigin(word, x);
  const from = cxScale(x, START_RADIUS / size);
  return walk(word, startAtOrigin(word, from), from, x);
}

/** The value at the origin: `ln^n(x)/n!` for a word of zeros, otherwise 0. */
function valueAtOrigin(word: readonly Letter[]): Cx {
  if (!word.every((a) => a === 0)) return ZERO;
  return { re: word.length % 2 === 0 ? Infinity : -Infinity, im: 0 };
}

/**
 * Harmonic polylogarithm `H(a_1, ..., a_n; x)` with the letters -1, 0 and 1 (Wolfram
 * `HarmonicPolyLog[{a_1, ..., a_n}, x]`).
 *
 * `H(; x) = 1`, `H(0, ..., 0; x) = ln^n(x)/n!`, and otherwise `H(a, w; x) = ∫_0^x f_a(t) H(w; t) dt`
 * with `f_0 = 1/t`, `f_1 = 1/(1-t)`, `f_{-1} = 1/(1+t)`. For example `H(1; x) = -ln(1-x)`,
 * `H(0, 1; x) = Li_2(x)` and `H(-1; x) = ln(1+x)`.
 *
 * On the cuts `(-∞, 0]` (a word that ends in 0), `(-∞, -1]` and `[1, ∞)` the value is that of the
 * principal logarithms `ln x`, `ln(1+x)` and `-ln(1-x)`.
 *
 * @param letters - The word, at most 40 letters from -1, 0 and 1
 * @param x - Argument, real or complex
 * @param x0 - Lower limit of every integral instead of the regularised 0; not a singular point
 * @returns A number for a real `x` when the value is real, otherwise a `Complex`; ±Infinity at a
 *   logarithmic singularity
 * @throws RangeError for another letter, a longer word, or a singular `x0`
 * @example
 * HarmonicPolyLog([0, 1], 0.5) // 0.5822405264650125 = Li_2(1/2)
 */
export function HarmonicPolyLog(
  letters: readonly number[],
  x: ScalarOrComplex,
  x0?: ScalarOrComplex
): number | Complex {
  if (!Array.isArray(letters)) throw new TypeError(`${FN}: letters must be an array`);
  if (letters.length > MAX_WEIGHT) {
    throw new RangeError(`${FN}: at most ${MAX_WEIGHT} letters are allowed, got ${letters.length}`);
  }
  const word = letters.map((a, i): Letter => {
    if (typeof a !== 'number') throw new TypeError(`${FN}: letters[${i}] must be a number`);
    if (a !== 0 && a !== 1 && a !== -1) {
      throw new RangeError(`${FN}: letters[${i}] must be -1, 0 or 1, got ${a}`);
    }
    return a === 0 ? 0 : a;
  });
  const xc = toCx(FN, 'x', x);
  const base = x0 === undefined ? null : toCx(FN, 'x0', x0);
  let r: Cx;
  if (cxIsNaN(xc) || (base !== null && cxIsNaN(base))) {
    r = { re: NaN, im: NaN };
  } else if (!cxIsFinite(xc) || (base !== null && !cxIsFinite(base))) {
    throw new RangeError(`${FN}: the arguments must be finite`);
  } else if (word.length === 0) {
    r = ONE;
  } else if (base !== null) {
    if (base.im === 0 && (base.re === 0 || Math.abs(base.re) === 1)) {
      throw new RangeError(`${FN}: x0 must not be -1, 0 or 1`);
    }
    if (xc.im === 0 && word[0] === xc.re) {
      throw new RangeError(`${FN}: the integral from x0 diverges at x = ${xc.re}`);
    }
    r = walk(word, [...word.map(() => ZERO), ONE], base, xc)[0];
  } else if (cxAbs(xc) === 0) {
    r = valueAtOrigin(word);
  } else {
    r = divergentValue(word, xc) ?? fromOrigin(word, xc)[0];
  }
  const real = typeof x === 'number' && (x0 === undefined || typeof x0 === 'number');
  return real && (r.im === 0 || Number.isNaN(r.re)) ? r.re : fromCx(r);
}

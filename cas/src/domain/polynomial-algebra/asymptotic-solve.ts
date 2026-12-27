/**
 * Series of the solutions of an equation in two variables: `AsymptoticSolve`.
 *
 * A polynomial equation is solved by the method of Newton and Puiseux: the edges of the Newton
 * polygon give the exponents, and the roots of the edge polynomials give the coefficients, as exact
 * algebraic numbers. Another equation is solved at a regular point by comparing coefficients.
 *
 * @packageDocumentation
 */

import { Fraction, FRACTION_ONE, FRACTION_ZERO } from '@danielsimonjr/mathts-core';
import { bigRat } from '../../../../functions/src/typed/algebra/expr-ast.js';
import {
  type Sx,
  sxAdd,
  sxDiv,
  sxExpand,
  sxFreeSymbols,
  sxMul,
  sxNeg,
  sxNum,
  sxPow,
  sxReplaceSymbol,
  sxSub,
  sxSym,
} from '../exact-expression/sx.js';
import { expandAt } from '../exact-expression/puiseux.js';
import { sxNumerDenom, sxSimplify } from '../exact-expression/sx-rational.js';
import {
  differentiateSx,
  parseEquationSx,
  printSx,
  requireVariable,
  sxIsZero,
  toSx,
} from '../exact-expression/sx-text.js';
import { AlgebraicTower, NotAlgebraicError } from '../number-fields/algebraic-tower.js';
import { elementToSx } from '../number-fields/element-text.js';
import {
  adjoinRoot,
  type EmbeddedField,
  factorOverField,
  type FieldElement,
  realRootsOver,
} from '../number-fields/embedded-field.js';
import { toFixedPoint } from '../../../../functions/src/special/extended-precision/fixed-point.js';
import { sparseTerms } from './coefficient-field.js';

/** One term `c*t^i*y^j`. */
interface PlaneTerm {
  readonly i: Fraction;
  readonly j: number;
  readonly c: Fraction[];
}

/** A solution that is known up to some order. */
interface Branch {
  readonly field: EmbeddedField;
  readonly terms: ReadonlyArray<{ e: Fraction; c: FieldElement }>;
}

/** The complex roots of a square-free polynomial with complex coefficients (Weierstrass). */
function complexRoots(
  c: ReadonlyArray<{ re: number; im: number }>
): Array<{ re: number; im: number }> {
  const n = c.length - 1;
  const mul = (a: { re: number; im: number }, b: { re: number; im: number }) => ({
    re: a.re * b.re - a.im * b.im,
    im: a.re * b.im + a.im * b.re,
  });
  const div = (a: { re: number; im: number }, b: { re: number; im: number }) => {
    const s = b.re * b.re + b.im * b.im;
    return { re: (a.re * b.re + a.im * b.im) / s, im: (a.im * b.re - a.re * b.im) / s };
  };
  const monic = c.map((v) => div(v, c[n]));
  // Fujiwara's bound for the size of the roots.
  const radius =
    2 *
    Math.max(...monic.slice(0, n).map((v, i) => Math.hypot(v.re, v.im) ** (1 / (n - i))), 1e-300);
  const z = Array.from({ length: n }, (_, k) => {
    const t = (2 * Math.PI * k) / n + 0.4;
    return { re: radius * 0.7 * Math.cos(t), im: radius * 0.7 * Math.sin(t) };
  });
  for (let step = 0; step < 2000; step++) {
    let move = 0;
    for (let k = 0; k < n; k++) {
      let p = { re: 1, im: 0 };
      for (let i = n - 1; i >= 0; i--) {
        const q = mul(p, z[k]);
        p = { re: q.re + monic[i].re, im: q.im + monic[i].im };
      }
      let d = { re: 1, im: 0 };
      z.forEach((w, i) => {
        if (i !== k) d = mul(d, { re: z[k].re - w.re, im: z[k].im - w.im });
      });
      const w = div(p, d);
      z[k] = { re: z[k].re - w.re, im: z[k].im - w.im };
      move = Math.max(move, Math.hypot(w.re, w.im));
    }
    if (move <= 1e-15 * radius) break;
  }
  return z;
}

/** Every root of a polynomial over `K`, each in the field that it generates. */
function rootsInExtensions(
  K: EmbeddedField,
  p: readonly Fraction[][]
): Array<{
  field: EmbeddedField;
  root: Fraction[];
  mult: number;
  lift: (a: FieldElement) => Fraction[];
}> {
  return factorOverField(K, p).flatMap(({ poly, mult }) => {
    if (poly.length === 2) {
      return [{ field: K, root: K.neg(poly[0]), mult, lift: (a: FieldElement) => [...a] }];
    }
    const isReal = K.real;
    const real = isReal ? realRootsOver(K, poly) : [];
    const places = complexRoots(poly.map((c) => K.toNumber(c)));
    // Drop as many approximate roots next to the real axis as there are real roots.
    const others = isReal
      ? [...places].sort((a, b) => Math.abs(a.im) - Math.abs(b.im)).slice(real.length)
      : places;
    others.sort((a, b) => a.re - b.re || a.im - b.im);
    return [
      ...real.map((r) => ({ ...adjoinRoot(K, poly, r.fixed(60), 60, true), mult })),
      ...others.map((v) => ({
        ...adjoinRoot(
          K,
          poly,
          { re: toFixedPoint(v.re, 60), im: toFixedPoint(v.im, 60) },
          60,
          false
        ),
        mult,
      })),
    ];
  });
}

const compare = (a: Fraction, b: Fraction): number => a.compareTo(b);

function collectTerms(K: EmbeddedField, terms: readonly PlaneTerm[]): PlaneTerm[] {
  const map = new Map<string, PlaneTerm>();
  for (const t of terms) {
    const key = `${t.i.numerator}/${t.i.denominator},${t.j}`;
    const old = map.get(key);
    map.set(key, old === undefined ? t : { ...t, c: K.add(old.c, t.c) });
  }
  return [...map.values()].filter((t) => t.c.length > 0);
}

/**
 * The edges of the lower hull of the points `(j, i)`: the exponent `gamma` that balances the terms,
 * for exponents above `after`.
 */
function newtonEdges(
  terms: readonly PlaneTerm[],
  after: Fraction | null
): Array<{ gamma: Fraction; weight: Fraction }> {
  const low = new Map<number, Fraction>();
  for (const t of terms) {
    const old = low.get(t.j);
    if (old === undefined || compare(t.i, old) < 0) low.set(t.j, t.i);
  }
  const points = [...low].sort((a, b) => a[0] - b[0]);
  const out: Array<{ gamma: Fraction; weight: Fraction }> = [];
  let k = 0;
  while (k < points.length - 1) {
    // The steepest descent from this point is the next edge.
    let best = k + 1;
    let slope = points[k][1].sub(points[best][1]).div(whole(points[best][0] - points[k][0]));
    for (let m = k + 2; m < points.length; m++) {
      const s = points[k][1].sub(points[m][1]).div(whole(points[m][0] - points[k][0]));
      if (compare(s, slope) >= 0) {
        slope = s;
        best = m;
      }
    }
    if (after === null || compare(slope, after) > 0) {
      out.push({ gamma: slope, weight: points[k][1].add(slope.mul(whole(points[k][0]))) });
    }
    k = best;
  }
  return out;
}

const whole = (n: number): Fraction => new Fraction(BigInt(n), 1n);

const binomial = (n: number, k: number): bigint => {
  let out = 1n;
  for (let i = 0; i < k; i++) out = (out * BigInt(n - i)) / BigInt(i + 1);
  return out;
};

/** Every solution `y(t)` of `sum c*t^i*y^j = 0` with exponents above `after`, up to `order`. */
function puiseuxBranches(
  K: EmbeddedField,
  input: readonly PlaneTerm[],
  known: Branch['terms'],
  after: Fraction | null,
  order: Fraction,
  budget: { left: number }
): Array<{ branch: Branch; mult: number }> {
  if (--budget.left < 0) throw new RangeError('AsymptoticSolve: the series has too many terms');
  const out: Array<{ branch: Branch; mult: number }> = [];
  // A factor y^m: the known terms solve the equation exactly, m times.
  const least = Math.min(...input.map((t) => t.j));
  const terms = least === 0 ? input : input.map((t) => ({ ...t, j: t.j - least }));
  if (least > 0) out.push({ branch: { field: K, terms: known }, mult: least });
  let unseen = 0;
  for (const { gamma, weight } of newtonEdges(terms, after)) {
    const edge = terms.filter((t) => compare(t.i.add(gamma.mul(whole(t.j))), weight) === 0);
    const degree = Math.max(...edge.map((t) => t.j));
    const bottom = Math.min(...edge.map((t) => t.j));
    if (compare(gamma, order) > 0) {
      // The next terms are above the wanted order: all these solutions look the same.
      unseen += degree - bottom;
      continue;
    }
    const p: Fraction[][] = Array.from({ length: degree - bottom + 1 }, () => []);
    for (const t of edge) p[t.j - bottom] = t.c;
    for (const { field, root, mult, lift } of rootsInExtensions(K, p)) {
      // y = t^gamma*(root + w): expand and divide by t^weight.
      const powers: Fraction[][] = [[FRACTION_ONE]];
      const top = Math.max(...terms.map((t) => t.j));
      for (let k = 1; k <= top; k++) powers.push(field.mul(powers[k - 1], root));
      const moved = collectTerms(
        field,
        terms.flatMap((t) => {
          const c = lift(t.c);
          const i = t.i.add(gamma.mul(whole(t.j)));
          return Array.from({ length: t.j + 1 }, (_, k) => ({
            i: i.add(gamma.mul(whole(-k))),
            j: k,
            c: field.mul(c, powers[t.j - k]).map((v) => v.mul(new Fraction(binomial(t.j, k), 1n))),
          }));
        })
      );
      const next = [...known.map((v) => ({ e: v.e, c: lift(v.c) })), { e: gamma, c: root }];
      const found = puiseuxBranches(field, moved, next, gamma, order, budget);
      const total = found.reduce((s, b) => s + b.mult, 0);
      if (total !== mult) throw new RangeError('AsymptoticSolve: a solution was lost');
      out.push(...found);
    }
  }
  if (unseen > 0) out.push({ branch: { field: K, terms: known }, mult: unseen });
  return out;
}

/** Options of {@link AsymptoticSolve}. */
export interface AsymptoticSolveOptions {
  /** `'Reals'` keeps the solutions with real coefficients; default `'Complexes'`. */
  domain?: 'Complexes' | 'Reals';
}

/** The solution of a smooth equation at a point where the derivative with respect to `y` is not 0. */
function regularSolution(F: Sx, y: string, b: Sx, t: string, order: number): Sx[] {
  const caller = 'AsymptoticSolve';
  const at = (e: Sx): Sx => sxSimplify(sxReplaceSymbol(sxReplaceSymbol(e, y, b), t, sxNum(0)));
  if (!sxIsZero(at(F))) {
    throw new RangeError(`${caller}: the equation does not hold at the given point`);
  }
  const slope = at(differentiateSx(F, y));
  if (sxIsZero(slope)) {
    throw new RangeError(
      `${caller}: the point is singular; only polynomial equations are supported there`
    );
  }
  const c = [b];
  for (let k = 1; k <= order; k++) {
    // The coefficient of t^k in F(t, y0 + ... + c_k t^k) is known + slope*c_k.
    const partial = sxAdd(...c.map((v, i) => sxMul(v, sxPow(sxSym(t, true), sxNum(i)))));
    const e = sxReplaceSymbol(sxReplaceSymbol(F, y, partial), t, sxSym(t, true));
    const { terms } = expandAt(e, t, bigRat(BigInt(k + 1), 1n));
    const own = terms.find((v) => v.e.num === BigInt(k) && v.e.den === 1n);
    c.push(own === undefined ? sxNum(0) : sxSimplify(sxNeg(sxDiv(own.c, slope))));
  }
  return c;
}

/**
 * Series of the solutions `y(x)` of an equation next to a point (Wolfram `AsymptoticSolve`).
 *
 * For a polynomial equation with algebraic numbers as coefficients, every solution is found, also at
 * a branch point, where the exponents are fractions, and at a pole. A coefficient of degree 3 or
 * more over the rationals is written as `Root([c0, c1, ...], k)`. Another equation, or one with
 * parameters, needs a value for `y` and a derivative with respect to `y` that is not 0 there.
 *
 * @param equation - Equation in `x` and `y`, or an expression that is set to zero
 * @param y - Name of the unknown for all solutions, or `[name, b]` for those with `y -> b`
 * @param range - `[x, a, n]`: the variable, the point (a number, an exact constant, or `Infinity`),
 *   and the largest power of `x - a` (of `1/x` at infinity)
 * @param options - `domain`: `'Reals'` keeps the solutions with real coefficients
 * @returns One record `{ y: series }` for each solution. A multiple solution, or solutions that
 *   agree up to this order, are listed once.
 *
 * @example
 * AsymptoticSolve('y^2 = 1 + x', 'y', ['x', 0, 2])
 * // => [{ y: '-x^2/8 + x/2 + 1' }, { y: 'x^2/8 - x/2 - 1' }]
 * AsymptoticSolve('y^2 = x^3', 'y', ['x', 0, 2]) // => [{ y: 'x^(3/2)' }, { y: '-x^(3/2)' }]
 */
export function AsymptoticSolve(
  equation: string,
  y: string | readonly [string, number | string],
  range: readonly [string, number | string, number],
  options: AsymptoticSolveOptions = {}
): Array<Record<string, string>> {
  const caller = 'AsymptoticSolve';
  const e = parseEquationSx(equation, caller);
  const [name, target] = typeof y === 'string' ? [y, undefined] : y;
  requireVariable(name, caller, 'the unknown');
  if (!Array.isArray(range) || range.length !== 3) {
    throw new TypeError(`${caller}: the range must be [variable, point, order]`);
  }
  const [x, point, order] = range as [string, number | string, number];
  requireVariable(x, caller);
  if (x === name) throw new RangeError(`${caller}: the unknown and the variable are the same`);
  if (!Number.isInteger(order) || order < 0 || order > 100) {
    throw new RangeError(`${caller}: the order must be an integer from 0 to 100`);
  }
  const { domain = 'Complexes' } = options;
  if (domain !== 'Complexes' && domain !== 'Reals') {
    throw new RangeError(`${caller}: domain must be 'Complexes' or 'Reals'`);
  }
  const infinite = point === Infinity || (typeof point === 'string' && point.trim() === 'Infinity');
  const a = infinite ? null : toSx(point, caller, 'the point');
  const b = target === undefined ? null : toSx(target, caller, 'the value of the unknown');
  const t = 't_local_';
  // x = a + t or x = 1/t, and y = b + w.
  const local = a === null ? sxPow(sxSym(t), sxNum(-1)) : sxAdd(a, sxSym(t));
  const shifted = sxNumerDenom(sxReplaceSymbol(e, x, local)).num;
  const back = a === null ? sxPow(sxSym(x, true), sxNum(-1)) : sxExpand(sxSub(sxSym(x), a));
  const write = (terms: ReadonlyArray<{ e: Fraction; c: Sx }>): Record<string, string> => ({
    [name]: printSx(
      sxAdd(...terms.map((v) => sxMul(v.c, sxPow(back, sxNum(v.e.numerator, v.e.denominator)))))
    ),
  });
  let plane: { tower: AlgebraicTower; terms: PlaneTerm[] } | null = null;
  try {
    const moved = b === null ? shifted : sxReplaceSymbol(shifted, name, sxAdd(b, sxSym(name)));
    const tower = new AlgebraicTower(caller);
    const read = sparseTerms(moved, [t, name], caller).map(({ powers, c }) => ({
      powers,
      held: tower.hold(tower.expression(c)),
    }));
    plane = {
      tower,
      terms: read
        .map(({ powers, held }) => ({
          i: new Fraction(BigInt(powers[0]), 1n),
          j: powers[1],
          c: held.value,
        }))
        .filter((v) => v.c.length > 0),
    };
  } catch (error) {
    // Not a polynomial, or parameters in the coefficients: only a regular point is left.
    if (!(error instanceof RangeError) || (b === null && !(error instanceof NotAlgebraicError))) {
      throw error;
    }
  }
  if (plane === null) {
    if (b === null) {
      throw new RangeError(`${caller}: an equation with parameters needs a value for ${name}`);
    }
    if (a !== null && [...sxFreeSymbols(a)].some((v) => v === x || v === name)) {
      throw new RangeError(`${caller}: the point must not hold ${x} or ${name}`);
    }
    const c = regularSolution(shifted, name, b, t, order);
    return [write(c.map((v, k) => ({ e: new Fraction(BigInt(k), 1n), c: v })))];
  }
  if (plane.terms.length === 0) {
    throw new RangeError(`${caller}: every value of ${name} solves the equation`);
  }
  if (plane.terms.every((v) => v.j === 0)) return [];
  const found = puiseuxBranches(
    plane.tower.field,
    plane.terms,
    [],
    b === null ? null : FRACTION_ZERO,
    new Fraction(BigInt(order), 1n),
    { left: 5000 }
  );
  return found
    .filter(
      ({ branch }) =>
        domain === 'Complexes' || branch.terms.every((v) => branch.field.isRealElement(v.c))
    )
    .map(({ branch }) => {
      const terms = branch.terms.map((v) => ({
        e: v.e,
        c: elementToSx(branch.field, v.c, caller),
      }));
      return write(b === null ? terms : [{ e: FRACTION_ZERO, c: b }, ...terms]);
    });
}

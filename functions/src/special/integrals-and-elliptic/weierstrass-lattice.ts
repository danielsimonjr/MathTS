/**
 * Weierstrass elliptic functions beyond `WeierstrassP` (#1632): `WeierstrassPPrime`,
 * `WeierstrassZeta`, `WeierstrassSigma`, the half-periods, the lattice roots, the values of zeta at
 * the half-periods and the invariants of a lattice (Wolfram names; DLMF chapter 23).
 *
 * The lattice of the half-periods is reduced to a basis with its ratio `tau` in the fundamental
 * domain of the modular group, so the nome is at most `exp(-pi sqrt(3)/2) = 0.066` and the
 * q-series of DLMF §23.8 need fewer than 20 terms.
 *
 * Conventions for the invariants `{g2, g3}` and the half-periods `w1, w2, w3` with
 * `w1 + w2 + w3 = 0` (DLMF §23.5):
 *
 * - Real invariants with `g2^3 > 27 g3^2`: `w1 > 0` and `w3` is positive imaginary (rectangular
 *   lattice), and `e1 > e2 > e3` are real.
 * - Real invariants with `g2^3 < 27 g3^2`: `w1 > 0` and `w3 = w1/2 + i y` with `y > 0` (rhombic
 *   lattice); `e1` is the real root, `e2` and `e3` are complex conjugates.
 * - Real invariants with `g2^3 = 27 g3^2` (to a relative 1e-14): the functions are elementary and at
 *   least one half-period is infinite.
 * - Complex invariants: a basis with `w3/w1` in the fundamental domain.
 *
 * Every lattice has infinitely many bases, so another program can return other half-periods of the
 * same lattice for the last two cases.
 *
 * @packageDocumentation
 */

import { Complex, isComplex } from '@danielsimonjr/mathts-core';
import {
  cxAdd,
  cxCos,
  cxDiv,
  cxExp,
  cxIsFinite,
  cxIsNaN,
  cxMul,
  cxNeg,
  cxScale,
  cxSin,
  cxSqrt,
  cxSub,
  type Cx,
} from '@danielsimonjr/mathts-core/special';
import { boxComplex, complexArgument } from '../broadcast-kernel.js';
import { ArithmeticGeometricMean, solveWeierstrassCubic } from './elliptic-extended.js';

/** A real or complex scalar. */
export type WeierstrassScalar = number | Complex;

/** The invariants `[g2, g3]` or the half-periods `[w1, w3]` of a lattice. */
export type WeierstrassPair = readonly [WeierstrassScalar, WeierstrassScalar];

const ZERO: Cx = { re: 0, im: 0 };
const ONE: Cx = { re: 1, im: 0 };
const NAN: Cx = { re: NaN, im: NaN };

// =============================================================================
// Lattices
// =============================================================================

/** A lattice with half-period basis `(w1, w3)`, `tau = w3 / w1` reduced, and its q-series data. */
interface ReducedLattice {
  w1: Cx;
  w3: Cx;
  tau: Cx;
  /** `q^(2n) / (1 - q^(2n))` for n = 1, 2, ... */
  lambert: Cx[];
  eta1: Cx;
  eta3: Cx;
}

function reduceLattice(first: Cx, second: Cx): ReducedLattice {
  let w1 = first;
  let w3 = second;
  let tau = cxDiv(w3, w1);
  if (tau.im < 0) {
    w3 = cxNeg(w3);
    tau = cxNeg(tau);
  }
  for (let i = 0; i < 200; i++) {
    const shift = Math.round(tau.re);
    if (shift !== 0) {
      w3 = cxSub(w3, cxScale(w1, shift));
      tau = cxDiv(w3, w1);
    }
    if (Math.hypot(tau.re, tau.im) >= 1 - 1e-13) break;
    [w1, w3] = [w3, cxNeg(w1)];
    tau = cxDiv(w3, w1);
  }
  const q2 = cxExp({ re: -2 * Math.PI * tau.im, im: 2 * Math.PI * tau.re });
  const lambert: Cx[] = [];
  let power = q2;
  // At the edge of the period cell sin(2 n v) grows like q^-n, so q^n has to become negligible.
  while (Math.hypot(power.re, power.im) > 1e-40 && lambert.length < 40) {
    lambert.push(cxDiv(power, cxSub(ONE, power)));
    power = cxMul(power, q2);
  }
  // eta1 = pi^2 / (12 w1) E_2(tau); Legendre: eta1 w3 - eta3 w1 = i pi / 2.
  const e2 = cxSub(ONE, cxScale(eisensteinSum(lambert, 1), 24));
  const eta1 = cxDiv(cxScale(e2, (Math.PI * Math.PI) / 12), w1);
  const eta3 = cxSub(cxMul(eta1, tau), cxDiv({ re: 0, im: Math.PI / 2 }, w1));
  return { w1, w3, tau, lambert, eta1, eta3 };
}

/** `sum_n n^power q^(2n) / (1 - q^(2n))`. */
function eisensteinSum(lambert: readonly Cx[], power: number): Cx {
  let sum = ZERO;
  for (let n = lambert.length; n >= 1; n--) {
    sum = cxAdd(sum, cxScale(lambert[n - 1], Math.pow(n, power)));
  }
  return sum;
}

/** `[g2, g3]` of a lattice from the Eisenstein series `E_4` and `E_6`. */
function latticeInvariants(lattice: ReducedLattice): [Cx, Cx] {
  const e4 = cxAdd(ONE, cxScale(eisensteinSum(lattice.lambert, 3), 240));
  const e6 = cxSub(ONE, cxScale(eisensteinSum(lattice.lambert, 5), 504));
  const u = cxDiv({ re: Math.PI / 2, im: 0 }, lattice.w1);
  const u2 = cxMul(u, u);
  const u4 = cxMul(u2, u2);
  return [cxScale(cxMul(u4, e4), 4 / 3), cxScale(cxMul(cxMul(u4, u2), e6), 8 / 27)];
}

/** The quasi-period `zeta(w)` at a half-period `w`; it is linear on the lattice. */
function quasiPeriod(lattice: ReducedLattice, w: Cx): Cx {
  const ratio = cxDiv(w, lattice.w1);
  const b = Math.round(ratio.im / lattice.tau.im);
  const a = Math.round(ratio.re - b * lattice.tau.re);
  return cxAdd(cxScale(lattice.eta1, a), cxScale(lattice.eta3, b));
}

/** Which function {@link evaluateLattice} returns. */
type WeierstrassKind = 'prime' | 'zeta' | 'sigma' | 'p';

/** P, P', zeta or sigma of a lattice at `z`, after a shift of `z` into the period cell around 0. */
function evaluateLattice(lattice: ReducedLattice, z: Cx, kind: WeierstrassKind): Cx {
  const { w1, w3, tau, lambert, eta1 } = lattice;
  const cell = cxDiv(z, cxScale(w1, 2));
  const n = Math.round(cell.im / tau.im);
  const m = Math.round(cell.re - n * tau.re);
  const shifted = m !== 0 || n !== 0;
  // z = r + 2 (m w1 + n w3)
  const half = cxAdd(cxScale(w1, m), cxScale(w3, n));
  const r = shifted ? cxSub(z, cxScale(half, 2)) : z;
  const u = cxDiv({ re: Math.PI / 2, im: 0 }, w1);
  const v = cxMul(u, r);
  const s = cxSin(v);
  if (kind === 'sigma') {
    let product = cxDiv(s, u);
    const wave = cxCos(cxScale(v, 2));
    for (const l of lambert) {
      // 1 - 2 q^(2n) cos(2v) / (1 - q^(2n)) ... : (1 - 2Q c + Q^2)/(1-Q)^2 = 1 + 2 L (1 + L) (1 - c)
      const factor = cxMul(cxMul(l, cxAdd(ONE, l)), cxSub(ONE, wave));
      product = cxMul(product, cxAdd(ONE, cxScale(factor, 2)));
    }
    const gauss = cxScale(cxDiv(cxMul(eta1, cxMul(r, r)), w1), 0.5);
    if (!shifted) return cxMul(product, cxExp(gauss));
    // sigma(r + 2w) = +-exp(2 eta (r + w)) sigma(r), minus unless m and n are both even.
    const eta = cxAdd(cxScale(eta1, m), cxScale(lattice.eta3, n));
    const lift = cxScale(cxMul(eta, cxAdd(r, half)), 2);
    const value = cxMul(product, cxExp(cxAdd(gauss, lift)));
    return (m * n + m + n) % 2 === 0 ? value : cxNeg(value);
  }
  const cos = cxCos(v);
  const ratio = cxDiv(cos, s);
  if (kind === 'zeta') {
    let sum = ZERO;
    lambert.forEach((l, i) => {
      sum = cxAdd(sum, cxMul(l, cxSin(cxScale(v, 2 * (i + 1)))));
    });
    const eta = cxAdd(cxScale(eta1, m), cxScale(lattice.eta3, n));
    const local = cxAdd(cxDiv(cxMul(eta1, r), w1), cxMul(u, cxAdd(ratio, cxScale(sum, 4))));
    return shifted ? cxAdd(local, cxScale(eta, 2)) : local;
  }
  const inverse = cxDiv(ONE, cxMul(s, s));
  const u2 = cxMul(u, u);
  let sum = ZERO;
  lambert.forEach((l, i) => {
    const k = i + 1;
    const angle = cxScale(v, 2 * k);
    const wave = kind === 'p' ? cxCos(angle) : cxSin(angle);
    sum = cxAdd(sum, cxScale(cxMul(l, wave), kind === 'p' ? k : k * k));
  });
  if (kind === 'p') {
    return cxSub(cxMul(u2, cxSub(inverse, cxScale(sum, 8))), cxDiv(eta1, w1));
  }
  // P' = u^3 (-2 cos v / sin^3 v + 16 sum k^2 L_k sin(2kv))
  return cxMul(cxMul(u2, u), cxAdd(cxScale(cxMul(ratio, inverse), -2), cxScale(sum, 16)));
}

// =============================================================================
// From the invariants to the lattice
// =============================================================================

/** The elementary case `g2 = 12 c^2`, `g3 = -+8 c^3` (`sign = +-1`) or `g2 = g3 = 0` (`sign = 0`). */
interface DegenerateLattice {
  kind: 'degenerate';
  c: number;
  sign: 0 | 1 | -1;
}

/** A proper lattice with the half-periods and lattice roots that the public functions report. */
interface ProperLattice {
  kind: 'real' | 'complex';
  w1: Cx;
  w3: Cx;
  /** The roots `[P(w1), P(w2), P(w3)]`. */
  roots: [Cx, Cx, Cx];
  reduced: ReducedLattice;
}

type LatticeOfInvariants = DegenerateLattice | ProperLattice | { kind: 'undefined' };

/** Real AGM of two positive numbers. */
function positiveAgm(a: number, b: number): number {
  return ArithmeticGeometricMean(a, b);
}

function realLattice(g2: number, g3: number): LatticeOfInvariants {
  const cubic = solveWeierstrassCubic(g2, g3);
  if (cubic.kind === 'degenerate') return cubic;
  if (cubic.kind === 'three-real') {
    const { e1, e2, e3 } = cubic;
    const wide = Math.sqrt(e1 - e3);
    const w1: Cx = { re: Math.PI / (2 * positiveAgm(wide, Math.sqrt(e1 - e2))), im: 0 };
    const w3: Cx = { re: 0, im: Math.PI / (2 * positiveAgm(wide, Math.sqrt(e2 - e3))) };
    return {
      kind: 'real',
      w1,
      w3,
      roots: [
        { re: e1, im: 0 },
        { re: e2, im: 0 },
        { re: e3, im: 0 },
      ],
      reduced: reduceLattice(w1, w3),
    };
  }
  // One real root r and the pair alpha +- i beta. The first AGM step of conjugate arguments is real:
  // agm(z, conj z) = agm(Re z, |z|) with z = sqrt(r - alpha + i beta).
  const { e2: r, alpha, beta } = cubic;
  const modulus = Math.sqrt(Math.hypot(r - alpha, beta));
  const along = positiveAgm(cxSqrt({ re: r - alpha, im: beta }).re, modulus);
  const across = positiveAgm(cxSqrt({ re: alpha - r, im: beta }).re, modulus);
  const w1: Cx = { re: Math.PI / (2 * along), im: 0 };
  const w3: Cx = { re: w1.re / 2, im: Math.PI / (4 * across) };
  const reduced = reduceLattice(w1, w3);
  const upper = evaluateLattice(reduced, w3, 'p').im > 0;
  const e3: Cx = { re: alpha, im: upper ? beta : -beta };
  return {
    kind: 'real',
    w1,
    w3,
    roots: [{ re: r, im: 0 }, { re: e3.re, im: -e3.im }, e3],
    reduced,
  };
}

/** Newton steps on `4 e^3 - g2 e - g3`. */
function polishRoot(start: Cx, g2: Cx, g3: Cx): Cx {
  let e = start;
  for (let i = 0; i < 6; i++) {
    const e2 = cxMul(e, e);
    const f = cxSub(cxSub(cxScale(cxMul(e2, e), 4), cxMul(g2, e)), g3);
    const df = cxSub(cxScale(e2, 12), g2);
    if (df.re === 0 && df.im === 0) break;
    const step = cxDiv(f, df);
    e = cxSub(e, step);
    if (Math.hypot(step.re, step.im) <= 1e-16 * Math.hypot(e.re, e.im)) break;
  }
  return e;
}

/** The three roots of `4 e^3 - g2 e - g3` by Durand–Kerner iteration and Newton steps. */
function complexRoots(g2: Cx, g3: Cx): [Cx, Cx, Cx] {
  const size = Math.max(Math.sqrt(Math.hypot(g2.re, g2.im)), Math.cbrt(Math.hypot(g3.re, g3.im)));
  const roots: [Cx, Cx, Cx] = [
    { re: size, im: 0.1 * size },
    { re: -0.4 * size, im: 0.9 * size },
    { re: -0.6 * size, im: -0.8 * size },
  ];
  for (let i = 0; i < 500; i++) {
    let change = 0;
    for (let k = 0; k < 3; k++) {
      const e = roots[k];
      const f = cxSub(cxSub(cxMul(cxMul(e, e), e), cxScale(cxMul(g2, e), 0.25)), cxScale(g3, 0.25));
      const other = cxMul(cxSub(e, roots[(k + 1) % 3]), cxSub(e, roots[(k + 2) % 3]));
      const step = cxDiv(f, other);
      roots[k] = cxSub(e, step);
      change = Math.max(change, Math.hypot(step.re, step.im));
    }
    if (change <= 1e-15 * size) break;
  }
  return [polishRoot(roots[0], g2, g3), polishRoot(roots[1], g2, g3), polishRoot(roots[2], g2, g3)];
}

const cxDistance = (a: Cx, b: Cx): number => Math.hypot(a.re - b.re, a.im - b.im);

/** Complex AGM with the right choice of each square root, times `2/pi`, inverted. */
function periodFromAgm(a: Cx, b: Cx): Cx {
  // The pair with |a - b| <= |a + b| gives the minimal period.
  const good = Math.hypot(a.re - b.re, a.im - b.im) <= Math.hypot(a.re + b.re, a.im + b.im);
  const mean = ArithmeticGeometricMean(boxComplex(a), boxComplex(good ? b : cxNeg(b)));
  return cxDiv({ re: Math.PI / 2, im: 0 }, { re: mean.re, im: mean.im });
}

function complexLattice(g2: Cx, g3: Cx): LatticeOfInvariants {
  // The discriminant g2^3 - 27 g3^2 against the size of its terms.
  const cube = cxMul(cxMul(g2, g2), g2);
  const square = cxScale(cxMul(g3, g3), 27);
  const scale = Math.max(Math.hypot(cube.re, cube.im), Math.hypot(square.re, square.im));
  if (cxDistance(cube, square) <= 1e-13 * scale) return { kind: 'undefined' };
  const e = complexRoots(g2, g3);
  const target = Math.max(1e-300, scale);
  // The two periods of the AGM pair generate the lattice for a suitable order of the roots; the
  // invariants of the candidate confirm it.
  let best: ReducedLattice | undefined;
  let bestError = Infinity;
  for (const [i, j, k] of [
    [0, 1, 2],
    [1, 2, 0],
    [2, 0, 1],
    [0, 2, 1],
    [1, 0, 2],
    [2, 1, 0],
  ]) {
    const a = cxSqrt(cxSub(e[i], e[k]));
    const w1 = periodFromAgm(a, cxSqrt(cxSub(e[i], e[j])));
    const w3 = cxMul({ re: 0, im: 1 }, periodFromAgm(a, cxSqrt(cxSub(e[j], e[k]))));
    const ratio = cxDiv(w3, w1);
    if (!cxIsFinite(ratio) || Math.abs(ratio.im) < 1e-9) continue;
    const lattice = reduceLattice(w1, w3);
    const [h2, h3] = latticeInvariants(lattice);
    const cubeError = cxDistance(cxMul(cxMul(h2, h2), h2), cube);
    const squareError = cxDistance(cxScale(cxMul(h3, h3), 27), square);
    const error = Math.max(cubeError, squareError, 27 * cxDistance(h3, g3) ** 2) / target;
    if (error < bestError) {
      best = lattice;
      bestError = error;
    }
  }
  if (best === undefined || bestError > 1e-8) {
    throw new RangeError('Weierstrass: the invariants are too close to a zero discriminant');
  }
  // w1 in the right half-plane, w3/w1 in the fundamental domain.
  let { w1, w3 } = best;
  if (w1.re < 0 || (w1.re === 0 && w1.im < 0)) {
    w1 = cxNeg(w1);
    w3 = cxNeg(w3);
  }
  const at = (w: Cx): Cx => polishRoot(evaluateLattice(best, w, 'p'), g2, g3);
  return {
    kind: 'complex',
    w1,
    w3,
    roots: [at(w1), at(cxAdd(w1, w3)), at(w3)],
    reduced: best,
  };
}

// =============================================================================
// Arguments and results
// =============================================================================

/** Read `(pair)` or `(first, second)` as two complex numbers. */
function readPair(
  name: string,
  labels: readonly [string, string],
  first: WeierstrassPair | WeierstrassScalar,
  second: WeierstrassScalar | undefined
): [Cx, Cx] {
  let values: readonly unknown[] = [first, second];
  if (Array.isArray(first)) {
    if (first.length !== 2 || second !== undefined) {
      throw new TypeError(`${name}: expected the pair [${labels[0]}, ${labels[1]}]`);
    }
    values = first;
  }
  return [complexArgument(name, labels[0], values[0]), complexArgument(name, labels[1], values[1])];
}

/** Read the invariants and find their lattice; NaN invariants give `undefined`. */
function latticeFor(
  name: string,
  first: WeierstrassPair | WeierstrassScalar,
  second: WeierstrassScalar | undefined
): LatticeOfInvariants {
  const [g2, g3] = readPair(name, ['g2', 'g3'], first, second);
  if (cxIsNaN(g2) || cxIsNaN(g3)) return { kind: 'undefined' };
  if (!cxIsFinite(g2) || !cxIsFinite(g3)) {
    throw new RangeError(`${name}: the invariants must be finite`);
  }
  if (g2.im === 0 && g3.im === 0) return realLattice(g2.re, g3.re);
  const lattice = complexLattice(g2, g3);
  if (lattice.kind === 'undefined') {
    throw new RangeError(`${name}: complex invariants with g2^3 = 27 g3^2 are not supported`);
  }
  return lattice;
}

/** A `Cx` with an imaginary part of exactly 0 as a number, any other as a `Complex`. */
function simplest(z: Cx): WeierstrassScalar {
  return z.im === 0 ? z.re : boxComplex(z);
}

/** P', zeta and sigma for a zero discriminant (DLMF §23.12 limits). */
function evaluateDegenerate(l: DegenerateLattice, z: Cx, kind: 'prime' | 'zeta' | 'sigma'): Cx {
  if (l.sign === 0) {
    if (kind === 'sigma') return z;
    const inverse = cxDiv(ONE, z);
    return kind === 'zeta' ? inverse : cxScale(cxMul(cxMul(inverse, inverse), inverse), -2);
  }
  // sign = -1 has the period of sin(s z); sign = +1 is the same with s -> i s and c -> -c.
  const size = Math.sqrt(3 * l.c);
  const s: Cx = l.sign === -1 ? { re: size, im: 0 } : { re: 0, im: size };
  const c = l.sign === -1 ? l.c : -l.c;
  const v = cxMul(s, z);
  const sine = cxSin(v);
  if (kind === 'sigma') {
    return cxMul(cxDiv(sine, s), cxExp(cxScale(cxMul(z, z), c / 2)));
  }
  // cot(v) without overflow far from the real axis of v.
  const far = Math.abs(v.im) > 300;
  const cot: Cx = far ? { re: 0, im: -Math.sign(v.im) } : cxDiv(cxCos(v), sine);
  if (kind === 'zeta') return cxAdd(cxScale(z, c), cxMul(s, cot));
  if (far) return ZERO;
  const inverse = cxDiv(s, sine);
  return cxScale(cxMul(cxMul(inverse, inverse), cxMul(s, cot)), -2);
}

function evaluateAt(
  name: string,
  kind: 'prime' | 'zeta' | 'sigma',
  z: WeierstrassScalar,
  first: WeierstrassPair | WeierstrassScalar,
  second: WeierstrassScalar | undefined
): WeierstrassScalar {
  const point = complexArgument(name, 'z', z);
  const lattice = latticeFor(name, first, second);
  const real = !isComplex(z) && lattice.kind !== 'complex';
  let value: Cx;
  if (lattice.kind === 'undefined' || !cxIsFinite(point)) {
    value = NAN;
  } else if (point.re === 0 && point.im === 0) {
    value = { re: kind === 'sigma' ? 0 : kind === 'zeta' ? Infinity : -Infinity, im: 0 };
  } else if (lattice.kind === 'degenerate') {
    value = evaluateDegenerate(lattice, point, kind);
  } else {
    value = evaluateLattice(lattice.reduced, point, kind);
  }
  return real ? value.re : boxComplex(value);
}

// =============================================================================
// Public functions
// =============================================================================

/** Call signatures of the functions of `z` and the invariants. */
export interface WeierstrassFunction {
  /** Real argument and real invariants: a number. */
  (z: number, invariants: readonly [number, number]): number;
  /** Real argument and real invariants as three arguments: a number. */
  (z: number, g2: number, g3: number): number;
  /** A complex argument or complex invariants: a `Complex`. */
  (z: WeierstrassScalar, invariants: WeierstrassPair): WeierstrassScalar;
  /** A complex argument or complex invariants, as three arguments: a `Complex`. */
  (z: WeierstrassScalar, g2: WeierstrassScalar, g3: WeierstrassScalar): WeierstrassScalar;
}

/** Call signatures of the scalar properties of a lattice given by its invariants. */
export interface WeierstrassLatticeProperty {
  (invariants: WeierstrassPair): WeierstrassScalar;
  (g2: WeierstrassScalar, g3: WeierstrassScalar): WeierstrassScalar;
}

function functionOfZ(name: string, kind: 'prime' | 'zeta' | 'sigma'): WeierstrassFunction {
  const f = (
    z: WeierstrassScalar,
    first: WeierstrassPair | WeierstrassScalar,
    second?: WeierstrassScalar
  ): WeierstrassScalar => evaluateAt(name, kind, z, first, second);
  Object.defineProperty(f, 'name', { value: name });
  return f as WeierstrassFunction;
}

/**
 * Derivative `P'(z; g2, g3)` of the Weierstrass elliptic function (Wolfram `WeierstrassPPrime`),
 * with `P'^2 = 4 P^3 - g2 P - g3`.
 *
 * Call it as `(z, [g2, g3])` or `(z, g2, g3)`. A real `z` with real invariants gives a number,
 * otherwise the result is a `Complex`. At `z = 0` the result is the limit from the right,
 * `-Infinity`.
 *
 * @param z - Real or complex argument
 * @param invariants - `[g2, g3]`, real or complex
 * @returns `P'(z)`
 * @throws TypeError if an argument has a wrong type
 * @throws RangeError if the invariants are not finite, or are complex with a zero discriminant
 *
 * @example
 * WeierstrassPPrime(0.5, [0, 0]) // -16
 */
export const WeierstrassPPrime: WeierstrassFunction = /* @__PURE__ */ functionOfZ(
  'WeierstrassPPrime',
  'prime'
);

/**
 * Weierstrass zeta function `zeta(z; g2, g3)` (Wolfram `WeierstrassZeta`): `zeta' = -P` and
 * `zeta(z) = 1/z + O(z^3)`. It is quasi-periodic: `zeta(z + 2 w_i) = zeta(z) + 2 eta_i`.
 *
 * The arguments and the result type are those of {@link WeierstrassPPrime}; `z = 0` gives
 * `Infinity`, the limit from the right.
 *
 * @param z - Real or complex argument
 * @param invariants - `[g2, g3]`, real or complex
 * @returns `zeta(z)`
 * @throws TypeError if an argument has a wrong type
 * @throws RangeError if the invariants are not finite, or are complex with a zero discriminant
 *
 * @example
 * WeierstrassZeta(0.5, [0, 0]) // 2
 */
export const WeierstrassZeta: WeierstrassFunction = /* @__PURE__ */ functionOfZ(
  'WeierstrassZeta',
  'zeta'
);

/**
 * Weierstrass sigma function `sigma(z; g2, g3)` (Wolfram `WeierstrassSigma`): the entire function
 * with `sigma'/sigma = zeta` and `sigma(z) = z + O(z^5)`. Its zeros are the lattice points.
 *
 * The arguments and the result type are those of {@link WeierstrassPPrime}.
 *
 * @param z - Real or complex argument
 * @param invariants - `[g2, g3]`, real or complex
 * @returns `sigma(z)`
 * @throws TypeError if an argument has a wrong type
 * @throws RangeError if the invariants are not finite, or are complex with a zero discriminant
 *
 * @example
 * WeierstrassSigma(0.5, [0, 0]) // 0.5
 */
export const WeierstrassSigma: WeierstrassFunction = /* @__PURE__ */ functionOfZ(
  'WeierstrassSigma',
  'sigma'
);

/** The half-period, root or quasi-period number `index` of the lattice of `[g2, g3]`. */
function latticeProperty(
  name: string,
  what: 'root' | 'halfPeriod' | 'eta',
  index: 1 | 2 | 3
): WeierstrassLatticeProperty {
  const f = (
    first: WeierstrassPair | WeierstrassScalar,
    second?: WeierstrassScalar
  ): WeierstrassScalar => {
    const lattice = latticeFor(name, first, second);
    if (lattice.kind === 'undefined') return NaN;
    if (lattice.kind === 'degenerate') return degenerateProperty(lattice, what, index);
    if (what === 'root') return simplest(lattice.roots[index - 1]);
    const { w1, w3 } = lattice;
    const w = index === 1 ? w1 : index === 3 ? w3 : cxNeg(cxAdd(w1, w3));
    if (what === 'halfPeriod') return simplest(w);
    const eta = quasiPeriod(lattice.reduced, w);
    // A real half-period of a real lattice has a real quasi-period.
    return lattice.kind === 'real' && index === 1 ? eta.re : boxComplex(eta);
  };
  Object.defineProperty(f, 'name', { value: name });
  return f;
}

function degenerateProperty(
  l: DegenerateLattice,
  what: 'root' | 'halfPeriod' | 'eta',
  index: 1 | 2 | 3
): WeierstrassScalar {
  if (what === 'root') {
    if (l.sign === 0) return 0;
    // sign = 1: e1 = e2 = c, e3 = -2c. sign = -1: e1 = 2c, e2 = e3 = -c.
    if (l.sign === 1) return index === 3 ? -2 * l.c : l.c;
    return index === 1 ? 2 * l.c : -l.c;
  }
  if (l.sign === 0) return what === 'eta' ? 0 : index === 2 ? -Infinity : Infinity;
  const w = Math.PI / (2 * Math.sqrt(3 * l.c));
  if (l.sign === 1) {
    // w1 = infinity, w3 = i w; eta3 = zeta(i w) = -c (i w).
    if (index === 3) return new Complex(0, what === 'halfPeriod' ? w : -l.c * w);
    const sign = (index === 1 ? 1 : -1) * (what === 'halfPeriod' ? 1 : -1);
    return sign * Infinity;
  }
  // w1 = w, w3 = i infinity; eta1 = zeta(w) = c w.
  if (index === 1) return what === 'halfPeriod' ? w : l.c * w;
  return new Complex(0, index === 3 ? Infinity : -Infinity);
}

/**
 * Lattice root `e1 = P(w1)` of the invariants (Wolfram `WeierstrassE1[{g2, g3}]`): a root of
 * `4 e^3 - g2 e - g3`. For real invariants it is the largest real root when the discriminant is
 * positive and the only real root when it is negative.
 *
 * @param invariants - `[g2, g3]` (or two arguments), real or complex
 * @returns A number when the value is real, otherwise a `Complex`
 * @throws TypeError if an argument has a wrong type
 * @throws RangeError if the invariants are not finite, or are complex with a zero discriminant
 *
 * @example
 * WeierstrassE1([4, 0]) // 1
 */
export const WeierstrassE1: WeierstrassLatticeProperty = /* @__PURE__ */ latticeProperty(
  'WeierstrassE1',
  'root',
  1
);

/**
 * Lattice root `e2 = P(w2)` of the invariants (Wolfram `WeierstrassE2[{g2, g3}]`), the middle root
 * for real invariants with a positive discriminant; see {@link WeierstrassE1}.
 *
 * @param invariants - `[g2, g3]` (or two arguments), real or complex
 * @returns A number when the value is real, otherwise a `Complex`
 * @throws TypeError if an argument has a wrong type
 * @throws RangeError if the invariants are not finite, or are complex with a zero discriminant
 *
 * @example
 * WeierstrassE2([4, 0]) // 0
 */
export const WeierstrassE2: WeierstrassLatticeProperty = /* @__PURE__ */ latticeProperty(
  'WeierstrassE2',
  'root',
  2
);

/**
 * Lattice root `e3 = P(w3)` of the invariants (Wolfram `WeierstrassE3[{g2, g3}]`), the smallest
 * root for real invariants with a positive discriminant; see {@link WeierstrassE1}.
 *
 * @param invariants - `[g2, g3]` (or two arguments), real or complex
 * @returns A number when the value is real, otherwise a `Complex`
 * @throws TypeError if an argument has a wrong type
 * @throws RangeError if the invariants are not finite, or are complex with a zero discriminant
 *
 * @example
 * WeierstrassE3([4, 0]) // -1
 */
export const WeierstrassE3: WeierstrassLatticeProperty = /* @__PURE__ */ latticeProperty(
  'WeierstrassE3',
  'root',
  3
);

/**
 * `eta1 = zeta(w1)`, the value of the Weierstrass zeta function at the first half-period (Wolfram
 * `WeierstrassEta1[{g2, g3}]`). `eta1 + eta2 + eta3 = 0`, and Legendre's relation is
 * `eta1 w3 - eta3 w1 = i pi / 2`.
 *
 * @param invariants - `[g2, g3]` (or two arguments), real or complex
 * @returns A number for real invariants, otherwise a `Complex`
 * @throws TypeError if an argument has a wrong type
 * @throws RangeError if the invariants are not finite, or are complex with a zero discriminant
 *
 * @example
 * WeierstrassEta1([4, 0]) // 0.599070117367796 (= pi / (4 w1))
 */
export const WeierstrassEta1: WeierstrassLatticeProperty = /* @__PURE__ */ latticeProperty(
  'WeierstrassEta1',
  'eta',
  1
);

/**
 * `eta2 = zeta(w2) = -eta1 - eta3` (Wolfram `WeierstrassEta2[{g2, g3}]`); see
 * {@link WeierstrassEta1}.
 *
 * @param invariants - `[g2, g3]` (or two arguments), real or complex
 * @returns The value as a `Complex` (a number for a zero discriminant when it is real)
 * @throws TypeError if an argument has a wrong type
 * @throws RangeError if the invariants are not finite, or are complex with a zero discriminant
 *
 * @example
 * WeierstrassEta2([4, 0]) // -0.599... + 0.599...i
 */
export const WeierstrassEta2: WeierstrassLatticeProperty = /* @__PURE__ */ latticeProperty(
  'WeierstrassEta2',
  'eta',
  2
);

/**
 * `eta3 = zeta(w3)` (Wolfram `WeierstrassEta3[{g2, g3}]`); see {@link WeierstrassEta1}.
 *
 * @param invariants - `[g2, g3]` (or two arguments), real or complex
 * @returns The value as a `Complex` (a number for a zero discriminant when it is real)
 * @throws TypeError if an argument has a wrong type
 * @throws RangeError if the invariants are not finite, or are complex with a zero discriminant
 *
 * @example
 * WeierstrassEta3([4, 0]) // -0.599...i
 */
export const WeierstrassEta3: WeierstrassLatticeProperty = /* @__PURE__ */ latticeProperty(
  'WeierstrassEta3',
  'eta',
  3
);

/**
 * First half-period `w1` for the invariants (Wolfram `WeierstrassHalfPeriodW1[{g2, g3}]`). For
 * real invariants it is the positive real half-period (`Infinity` when `P` has no real period).
 *
 * @param invariants - `[g2, g3]` (or two arguments), real or complex
 * @returns A number for real invariants, otherwise a `Complex`
 * @throws TypeError if an argument has a wrong type
 * @throws RangeError if the invariants are not finite, or are complex with a zero discriminant
 *
 * @example
 * WeierstrassHalfPeriodW1([4, 0]) // 1.3110287771460598
 */
export const WeierstrassHalfPeriodW1: WeierstrassLatticeProperty = /* @__PURE__ */ latticeProperty(
  'WeierstrassHalfPeriodW1',
  'halfPeriod',
  1
);

/**
 * Second half-period `w2 = -w1 - w3` for the invariants (Wolfram
 * `WeierstrassHalfPeriodW2[{g2, g3}]`).
 *
 * @param invariants - `[g2, g3]` (or two arguments), real or complex
 * @returns The half-period, a number when it is real
 * @throws TypeError if an argument has a wrong type
 * @throws RangeError if the invariants are not finite, or are complex with a zero discriminant
 *
 * @example
 * WeierstrassHalfPeriodW2([4, 0]) // -1.311... - 1.311...i
 */
export const WeierstrassHalfPeriodW2: WeierstrassLatticeProperty = /* @__PURE__ */ latticeProperty(
  'WeierstrassHalfPeriodW2',
  'halfPeriod',
  2
);

/**
 * Third half-period `w3` for the invariants (Wolfram `WeierstrassHalfPeriodW3[{g2, g3}]`), with
 * `Im(w3 / w1) > 0`. For real invariants it is positive imaginary, or `w1/2 + i y` when the
 * discriminant is negative.
 *
 * @param invariants - `[g2, g3]` (or two arguments), real or complex
 * @returns The half-period, a number when it is real
 * @throws TypeError if an argument has a wrong type
 * @throws RangeError if the invariants are not finite, or are complex with a zero discriminant
 *
 * @example
 * WeierstrassHalfPeriodW3([4, 0]) // 1.3110287771460598i
 */
export const WeierstrassHalfPeriodW3: WeierstrassLatticeProperty = /* @__PURE__ */ latticeProperty(
  'WeierstrassHalfPeriodW3',
  'halfPeriod',
  3
);

/**
 * The pair of half-periods `[w1, w3]` for the invariants (Wolfram
 * `WeierstrassHalfPeriods[{g2, g3}]`). The poles of `P(z; g2, g3)` are at `2 m w1 + 2 n w3`.
 *
 * @param g2OrPair - `[g2, g3]`, or `g2`
 * @param g3 - `g3` when the invariants are two arguments
 * @returns `[w1, w3]`; each is a number when it is real, otherwise a `Complex`
 * @throws TypeError if an argument has a wrong type
 * @throws RangeError if the invariants are not finite, or are complex with a zero discriminant
 *
 * @example
 * WeierstrassHalfPeriods([4, 0]) // [1.3110287771460598, 1.3110287771460598i]
 */
export function WeierstrassHalfPeriods(
  g2OrPair: WeierstrassPair | WeierstrassScalar,
  g3?: WeierstrassScalar
): [WeierstrassScalar, WeierstrassScalar] {
  const lattice = latticeFor('WeierstrassHalfPeriods', g2OrPair, g3);
  if (lattice.kind === 'undefined') return [NaN, NaN];
  if (lattice.kind === 'degenerate') {
    return [
      degenerateProperty(lattice, 'halfPeriod', 1),
      degenerateProperty(lattice, 'halfPeriod', 3),
    ];
  }
  return [simplest(lattice.w1), simplest(lattice.w3)];
}

/** `[g2, g3]` of the lattice with half-periods `[w1, w3]`. */
function invariantsOf(
  name: string,
  first: WeierstrassPair | WeierstrassScalar,
  second: WeierstrassScalar | undefined
): [WeierstrassScalar, WeierstrassScalar] {
  const [w1, w3] = readPair(name, ['w1', 'w3'], first, second);
  if (cxIsNaN(w1) || cxIsNaN(w3)) return [NaN, NaN];
  const ratio = cxDiv(w3, w1);
  if (!cxIsFinite(w1) || !cxIsFinite(w3) || !cxIsFinite(ratio) || ratio.im === 0) {
    throw new RangeError(`${name}: the half-periods must be finite with a non-real ratio`);
  }
  const lattice = reduceLattice(w1, w3);
  const [g2, g3] = latticeInvariants(lattice);
  // A lattice that complex conjugation maps to itself has real invariants.
  const real = [w1, w3].every((w) => {
    const c = cxDiv({ re: w.re, im: -w.im }, lattice.w1);
    const b = c.im / lattice.tau.im;
    const a = c.re - b * lattice.tau.re;
    const slack = 1e-14 * (1 + Math.abs(a) + Math.abs(b));
    return Math.abs(a - Math.round(a)) <= slack && Math.abs(b - Math.round(b)) <= slack;
  });
  return real ? [g2.re, g3.re] : [boxComplex(g2), boxComplex(g3)];
}

/**
 * The invariants `[g2, g3]` of the lattice with the half-periods `w1` and `w3` (Wolfram
 * `WeierstrassInvariants[{w1, w3}]`): `g2 = 60 S_4` and `g3 = 140 S_6` with
 * `S_k = sum (2 m w1 + 2 n w3)^-k` over `(m, n) != (0, 0)`. It inverts
 * {@link WeierstrassHalfPeriods}.
 *
 * @param w1OrPair - `[w1, w3]`, or `w1`
 * @param w3 - `w3` when the half-periods are two arguments
 * @returns `[g2, g3]`, numbers when the lattice is symmetric under complex conjugation
 * @throws TypeError if an argument has a wrong type
 * @throws RangeError if a half-period is not finite or `w3 / w1` is real
 *
 * @example
 * WeierstrassInvariants([1, new Complex(0, 1)]) // [11.817045008077116, 0] up to rounding
 */
export function WeierstrassInvariants(
  w1OrPair: WeierstrassPair | WeierstrassScalar,
  w3?: WeierstrassScalar
): [WeierstrassScalar, WeierstrassScalar] {
  return invariantsOf('WeierstrassInvariants', w1OrPair, w3);
}

/**
 * The invariant `g2` of the lattice with the half-periods `w1` and `w3` (Wolfram
 * `WeierstrassInvariantG2[{w1, w3}]`); see {@link WeierstrassInvariants}.
 *
 * @param w1OrPair - `[w1, w3]`, or `w1`
 * @param w3 - `w3` when the half-periods are two arguments
 * @returns `g2`, a number when the lattice is symmetric under complex conjugation
 * @throws TypeError if an argument has a wrong type
 * @throws RangeError if a half-period is not finite or `w3 / w1` is real
 *
 * @example
 * WeierstrassInvariantG2([1, new Complex(0, 1)]) // 11.817045008077116
 */
export function WeierstrassInvariantG2(
  w1OrPair: WeierstrassPair | WeierstrassScalar,
  w3?: WeierstrassScalar
): WeierstrassScalar {
  return invariantsOf('WeierstrassInvariantG2', w1OrPair, w3)[0];
}

/**
 * The invariant `g3` of the lattice with the half-periods `w1` and `w3` (Wolfram
 * `WeierstrassInvariantG3[{w1, w3}]`); see {@link WeierstrassInvariants}.
 *
 * @param w1OrPair - `[w1, w3]`, or `w1`
 * @param w3 - `w3` when the half-periods are two arguments
 * @returns `g3`, a number when the lattice is symmetric under complex conjugation
 * @throws TypeError if an argument has a wrong type
 * @throws RangeError if a half-period is not finite or `w3 / w1` is real
 *
 * @example
 * WeierstrassInvariantG3([1, new Complex(0, 2)]) // 4.443052044945949
 */
export function WeierstrassInvariantG3(
  w1OrPair: WeierstrassPair | WeierstrassScalar,
  w3?: WeierstrassScalar
): WeierstrassScalar {
  return invariantsOf('WeierstrassInvariantG3', w1OrPair, w3)[1];
}

/**
 * The five Heun functions of the Wolfram Language and their derivatives: general (`HeunG`),
 * confluent (`HeunC`), biconfluent (`HeunB`), double-confluent (`HeunD`) and triconfluent
 * (`HeunT`).
 *
 * Every function is the solution of its ODE (DLMF §31.2 and §31.12, with the parameters of the
 * Wolfram Language) that a condition at one point fixes. The power series there gives the value
 * near the point, and Taylor steps through the ODE carry it along the straight path to `z`. The
 * path does not cross a branch cut: the cuts run from each singular point away from the origin.
 * On a cut the value is the limit from the clockwise side, `z e^{-i0}`, as for
 * `Hypergeometric2F1`.
 *
 * @packageDocumentation
 */

import { Complex } from '@danielsimonjr/mathts-core';
import {
  cxAbs,
  cxAdd,
  cxDiv,
  cxIsFinite,
  cxIsNaN,
  cxMul,
  cxNeg,
  cxScale,
  cxSub,
  isNonPosInt,
  type Cx,
} from '@danielsimonjr/mathts-core/special';
import { fromCx, toCx, type ScalarOrComplex } from '../elementwise-args.js';
import type { SingularPoint } from './analytic-path.js';
import { continueSolution, type CxPoly, type HolonomicOde } from './holonomic-ode.js';

const ZERO: Cx = { re: 0, im: 0 };
const ONE: Cx = { re: 1, im: 0 };

/** An equation with the point where its function starts. */
interface HeunProblem extends HolonomicOde {
  readonly start: Cx;
  /** Exponent parameter of the regular singular point 0, or `undefined` at a regular point. */
  readonly gamma?: Cx;
  /** Finite singular points where the function has no value. */
  readonly excluded: readonly Cx[];
}

function polyAdd(...ps: CxPoly[]): Cx[] {
  const out: Cx[] = [];
  for (const p of ps) p.forEach((c, i) => (out[i] = cxAdd(out[i] ?? ZERO, c)));
  return out;
}

function polyMul(a: CxPoly, b: CxPoly): Cx[] {
  const out: Cx[] = new Array<Cx>(a.length + b.length - 1).fill(ZERO);
  a.forEach((x, i) => b.forEach((y, j) => (out[i + j] = cxAdd(out[i + j], cxMul(x, y)))));
  return out;
}

const polyScale = (a: CxPoly, s: Cx): Cx[] => a.map((c) => cxMul(c, s));

/**
 * `y` and `y'` at `z` by the power series at the regular singular point 0 with `y(0) = 1`. The
 * coefficient of `z^n` in the equation determines `c_{n+1}`, with the factor
 * `(n + 1)(P_2[1] n + P_1[0])`.
 */
function frobeniusStart(coefficients: readonly CxPoly[], z: Cx): Cx[] {
  const [p0, p1, p2] = coefficients;
  const terms: Cx[] = [ONE]; // c_n z^n
  let y = ONE;
  let slope = ZERO; // z y'
  let quiet = 0;
  const powers: Cx[] = [ONE];
  for (let i = 1; i < 6; i++) powers.push(cxMul(powers[i - 1], z));
  for (let n = 0; n < 2000 && quiet < 4; n++) {
    let rhs = ZERO;
    for (let j = 0; j <= n; j++) {
      const i = n - j; // index of the term that P_0[j] multiplies
      if (j < p0.length) rhs = cxAdd(rhs, cxMul(cxMul(p0[j], powers[j + 1]), terms[i]));
      if (j >= 1 && j < p1.length) {
        rhs = cxAdd(rhs, cxScale(cxMul(cxMul(p1[j], powers[j]), terms[i + 1]), i + 1));
      }
      if (j >= 2 && j < p2.length) {
        rhs = cxAdd(
          rhs,
          cxScale(cxMul(cxMul(p2[j], powers[j - 1]), terms[i + 2]), (i + 2) * (i + 1))
        );
      }
      if (j >= 4) break;
    }
    const lead = cxScale(cxAdd(cxScale(p2[1], n), p1[0]), n + 1);
    const next = cxDiv(cxNeg(rhs), lead);
    terms.push(next);
    const weighted = cxScale(next, n + 1);
    quiet = cxAbs(weighted) <= 1e-17 * Math.max(cxAbs(y), cxAbs(slope)) ? quiet + 1 : 0;
    y = cxAdd(y, next);
    slope = cxAdd(slope, weighted);
  }
  return [y, cxDiv(slope, z)];
}

/** Value (`derivative` 0) or slope (1) of the function of a problem. */
function evaluate(
  fn: string,
  problem: HeunProblem,
  z: ScalarOrComplex,
  derivative: 0 | 1,
  allReal: boolean
): number | Complex {
  const target = toCx(fn, 'z', z);
  const nan = [...problem.coefficients.flat(), target].some(cxIsNaN);
  let result: Cx;
  if (nan) {
    result = { re: NaN, im: NaN };
  } else {
    if (!cxIsFinite(target) || !problem.coefficients.flat().every(cxIsFinite)) {
      throw new RangeError(`${fn}: the arguments must be finite`);
    }
    for (const s of problem.excluded) {
      if (s.re === target.re && s.im === target.im) {
        throw new RangeError(
          `${fn}: z = ${fromCx(s).toString()} is a singular point of the equation`
        );
      }
    }
    if (problem.gamma !== undefined && isNonPosInt(problem.gamma, 0)) {
      throw new RangeError(`${fn}: gamma must not be 0 or a negative integer`);
    }
    result = solve(problem, target)[derivative];
  }
  const realResult =
    allReal && typeof z === 'number' && (result.im === 0 || Number.isNaN(result.re));
  return realResult ? result.re : fromCx(result);
}

/** `[y, y']` at `z`. */
function solve(problem: HeunProblem, z: Cx): Cx[] {
  let from = problem.start;
  let state: Cx[] = [ONE, ZERO];
  if (problem.gamma !== undefined) {
    const [p0, p1] = problem.coefficients;
    if (z.re === 0 && z.im === 0) return [ONE, cxDiv(cxNeg(p0[0]), p1[0])];
    // The series at 0 converges to the nearest other singular point; keep it short in any case.
    const others = problem.singular.filter((s) => cxAbs(s.at) > 0);
    const radius = Math.min(0.5, ...others.map((s) => 0.4 * cxAbs(s.at)));
    const size = cxAbs(z);
    from = size <= radius ? z : cxScale(z, radius / size);
    state = frobeniusStart(problem.coefficients, from);
  }
  return continueSolution(problem, state, from, z);
}

/** Convert the parameters; report whether all are real numbers. */
function parameters(fn: string, named: Record<string, ScalarOrComplex>): [Cx[], boolean] {
  const values = Object.entries(named).map(([label, v]) => toCx(fn, label, v));
  return [values, Object.values(named).every((v) => typeof v === 'number')];
}

const clockwise = (at: Cx): SingularPoint => ({ at, side: -1 });

function heunG(
  fn: string,
  derivative: 0 | 1,
  a: ScalarOrComplex,
  q: ScalarOrComplex,
  alpha: ScalarOrComplex,
  beta: ScalarOrComplex,
  gamma: ScalarOrComplex,
  delta: ScalarOrComplex,
  z: ScalarOrComplex
): number | Complex {
  const [[ac, qc, al, be, ga, de], real] = parameters(fn, { a, q, alpha, beta, gamma, delta });
  if (cxAbs(ac) === 0) throw new RangeError(`${fn}: a must not be 0`);
  const epsilon = cxSub(cxSub(cxAdd(cxAdd(al, be), ONE), ga), de);
  const zMinusOne: CxPoly = [cxNeg(ONE), ONE];
  const zMinusA: CxPoly = [cxNeg(ac), ONE];
  const identity: CxPoly = [ZERO, ONE];
  const problem: HeunProblem = {
    coefficients: [
      [cxNeg(qc), cxMul(al, be)],
      polyAdd(
        polyScale(polyMul(zMinusOne, zMinusA), ga),
        polyScale(polyMul(identity, zMinusA), de),
        polyScale(polyMul(identity, zMinusOne), epsilon)
      ),
      polyMul(identity, polyMul(zMinusOne, zMinusA)),
    ],
    singular: [clockwise(ZERO), clockwise(ONE), clockwise(ac)],
    start: ZERO,
    gamma: ga,
    excluded: [ONE, ac],
  };
  return evaluate(fn, problem, z, derivative, real);
}

function heunC(
  fn: string,
  derivative: 0 | 1,
  q: ScalarOrComplex,
  alpha: ScalarOrComplex,
  gamma: ScalarOrComplex,
  delta: ScalarOrComplex,
  epsilon: ScalarOrComplex,
  z: ScalarOrComplex
): number | Complex {
  const [[qc, al, ga, de, ep], real] = parameters(fn, { q, alpha, gamma, delta, epsilon });
  const problem: HeunProblem = {
    coefficients: [
      [cxNeg(qc), al],
      [cxNeg(ga), cxSub(cxAdd(ga, de), ep), ep],
      [ZERO, cxNeg(ONE), ONE],
    ],
    singular: [clockwise(ZERO), clockwise(ONE)],
    start: ZERO,
    gamma: ga,
    excluded: [ONE],
  };
  return evaluate(fn, problem, z, derivative, real);
}

function heunB(
  fn: string,
  derivative: 0 | 1,
  q: ScalarOrComplex,
  alpha: ScalarOrComplex,
  gamma: ScalarOrComplex,
  delta: ScalarOrComplex,
  epsilon: ScalarOrComplex,
  z: ScalarOrComplex
): number | Complex {
  const [[qc, al, ga, de, ep], real] = parameters(fn, { q, alpha, gamma, delta, epsilon });
  const problem: HeunProblem = {
    coefficients: [
      [cxNeg(qc), al],
      [ga, de, ep],
      [ZERO, ONE],
    ],
    singular: [clockwise(ZERO)],
    start: ZERO,
    gamma: ga,
    excluded: [],
  };
  return evaluate(fn, problem, z, derivative, real);
}

function heunD(
  fn: string,
  derivative: 0 | 1,
  q: ScalarOrComplex,
  alpha: ScalarOrComplex,
  gamma: ScalarOrComplex,
  delta: ScalarOrComplex,
  epsilon: ScalarOrComplex,
  z: ScalarOrComplex
): number | Complex {
  const [[qc, al, ga, de, ep], real] = parameters(fn, { q, alpha, gamma, delta, epsilon });
  const problem: HeunProblem = {
    coefficients: [
      [cxNeg(qc), al],
      [ga, de, ep],
      [ZERO, ZERO, ONE],
    ],
    // The path runs from 1 to the left, so its right side is the upper half plane: arg z = π.
    singular: [clockwise(ZERO)],
    start: ONE,
    excluded: [ZERO],
  };
  return evaluate(fn, problem, z, derivative, real);
}

function heunT(
  fn: string,
  derivative: 0 | 1,
  q: ScalarOrComplex,
  alpha: ScalarOrComplex,
  gamma: ScalarOrComplex,
  delta: ScalarOrComplex,
  epsilon: ScalarOrComplex,
  z: ScalarOrComplex
): number | Complex {
  const [[qc, al, ga, de, ep], real] = parameters(fn, { q, alpha, gamma, delta, epsilon });
  const problem: HeunProblem = {
    coefficients: [[cxNeg(qc), al], [ga, de, ep], [ONE]],
    singular: [],
    start: ZERO,
    excluded: [],
  };
  return evaluate(fn, problem, z, derivative, real);
}

/**
 * Biconfluent Heun function (Wolfram `HeunB`): the solution of
 * `y'' + (γ/z + δ + εz) y' + (αz - q)/z y = 0`
 * with `y(0) = 1`, regular at 0, so `y'(0) = q/γ`. Entire in `z`.
 *
 * @param q - Accessory parameter, real or complex
 * @param alpha - Parameter `α`, real or complex
 * @param gamma - Parameter `γ`, real or complex
 * @param delta - Parameter `δ`, real or complex
 * @param epsilon - Parameter `ε`, real or complex
 * @param z - Argument, real or complex
 * @returns A number for real arguments off the branch cuts, otherwise a `Complex`
 * @throws RangeError if `gamma` is 0 or a negative integer
 */
export function HeunB(
  q: ScalarOrComplex,
  alpha: ScalarOrComplex,
  gamma: ScalarOrComplex,
  delta: ScalarOrComplex,
  epsilon: ScalarOrComplex,
  z: ScalarOrComplex
): number | Complex {
  return heunB('HeunB', 0, q, alpha, gamma, delta, epsilon, z);
}

/**
 * Derivative with respect to `z` of the biconfluent Heun function {@link HeunB} (Wolfram `HeunBPrime`).
 *
 * @param q - Accessory parameter, real or complex
 * @param alpha - Parameter `α`, real or complex
 * @param gamma - Parameter `γ`, real or complex
 * @param delta - Parameter `δ`, real or complex
 * @param epsilon - Parameter `ε`, real or complex
 * @param z - Argument, real or complex
 * @returns A number for real arguments off the branch cuts, otherwise a `Complex`
 * @throws RangeError if `gamma` is 0 or a negative integer
 */
export function HeunBPrime(
  q: ScalarOrComplex,
  alpha: ScalarOrComplex,
  gamma: ScalarOrComplex,
  delta: ScalarOrComplex,
  epsilon: ScalarOrComplex,
  z: ScalarOrComplex
): number | Complex {
  return heunB('HeunBPrime', 1, q, alpha, gamma, delta, epsilon, z);
}

/**
 * Confluent Heun function (Wolfram `HeunC`): the solution of
 * `y'' + (γ/z + δ/(z-1) + ε) y' + (αz - q)/(z(z-1)) y = 0`
 * with `y(0) = 1`, regular at 0, so `y'(0) = -q/γ`. Branch cut `[1, ∞)`.
 *
 * @param q - Accessory parameter, real or complex
 * @param alpha - Parameter `α`, real or complex
 * @param gamma - Parameter `γ`, real or complex
 * @param delta - Parameter `δ`, real or complex
 * @param epsilon - Parameter `ε`, real or complex
 * @param z - Argument, real or complex
 * @returns A number for real arguments off the branch cuts, otherwise a `Complex`
 * @throws RangeError if `gamma` is 0 or a negative integer, or if `z` is 1
 */
export function HeunC(
  q: ScalarOrComplex,
  alpha: ScalarOrComplex,
  gamma: ScalarOrComplex,
  delta: ScalarOrComplex,
  epsilon: ScalarOrComplex,
  z: ScalarOrComplex
): number | Complex {
  return heunC('HeunC', 0, q, alpha, gamma, delta, epsilon, z);
}

/**
 * Derivative with respect to `z` of the confluent Heun function {@link HeunC} (Wolfram `HeunCPrime`).
 *
 * @param q - Accessory parameter, real or complex
 * @param alpha - Parameter `α`, real or complex
 * @param gamma - Parameter `γ`, real or complex
 * @param delta - Parameter `δ`, real or complex
 * @param epsilon - Parameter `ε`, real or complex
 * @param z - Argument, real or complex
 * @returns A number for real arguments off the branch cuts, otherwise a `Complex`
 * @throws RangeError if `gamma` is 0 or a negative integer, or if `z` is 1
 */
export function HeunCPrime(
  q: ScalarOrComplex,
  alpha: ScalarOrComplex,
  gamma: ScalarOrComplex,
  delta: ScalarOrComplex,
  epsilon: ScalarOrComplex,
  z: ScalarOrComplex
): number | Complex {
  return heunC('HeunCPrime', 1, q, alpha, gamma, delta, epsilon, z);
}

/**
 * Double-confluent Heun function (Wolfram `HeunD`): the solution of
 * `z² y'' + (γ + δz + εz²) y' + (αz - q) y = 0`
 * with `y(1) = 1` and `y'(1) = 0`; the origin is an irregular singular point. Branch cut `(-∞, 0]`, with the value of the upper side.
 *
 * @param q - Accessory parameter, real or complex
 * @param alpha - Parameter `α`, real or complex
 * @param gamma - Parameter `γ`, real or complex
 * @param delta - Parameter `δ`, real or complex
 * @param epsilon - Parameter `ε`, real or complex
 * @param z - Argument, real or complex
 * @returns A number for real arguments off the branch cuts, otherwise a `Complex`
 * @throws RangeError if `z` is 0
 */
export function HeunD(
  q: ScalarOrComplex,
  alpha: ScalarOrComplex,
  gamma: ScalarOrComplex,
  delta: ScalarOrComplex,
  epsilon: ScalarOrComplex,
  z: ScalarOrComplex
): number | Complex {
  return heunD('HeunD', 0, q, alpha, gamma, delta, epsilon, z);
}

/**
 * Derivative with respect to `z` of the double-confluent Heun function {@link HeunD} (Wolfram `HeunDPrime`).
 *
 * @param q - Accessory parameter, real or complex
 * @param alpha - Parameter `α`, real or complex
 * @param gamma - Parameter `γ`, real or complex
 * @param delta - Parameter `δ`, real or complex
 * @param epsilon - Parameter `ε`, real or complex
 * @param z - Argument, real or complex
 * @returns A number for real arguments off the branch cuts, otherwise a `Complex`
 * @throws RangeError if `z` is 0
 */
export function HeunDPrime(
  q: ScalarOrComplex,
  alpha: ScalarOrComplex,
  gamma: ScalarOrComplex,
  delta: ScalarOrComplex,
  epsilon: ScalarOrComplex,
  z: ScalarOrComplex
): number | Complex {
  return heunD('HeunDPrime', 1, q, alpha, gamma, delta, epsilon, z);
}

/**
 * General Heun function (Wolfram `HeunG`): the solution of
 * `y'' + (γ/z + δ/(z-1) + ε/(z-a)) y' + (αβz - q)/(z(z-1)(z-a)) y = 0`, `ε = α + β + 1 - γ - δ`
 * with `y(0) = 1`, regular at 0, so `y'(0) = q/(γa)`. Branch cuts from 1 and from `a` away from the origin.
 *
 * @param a - Singular point besides 0 and 1, real or complex
 * @param q - Accessory parameter, real or complex
 * @param alpha - Parameter `α`, real or complex
 * @param beta - Parameter `β`, real or complex
 * @param gamma - Parameter `γ`, real or complex
 * @param delta - Parameter `δ`, real or complex
 * @param z - Argument, real or complex
 * @returns A number for real arguments off the branch cuts, otherwise a `Complex`
 * @throws RangeError if `a = 0`, if `gamma` is 0 or a negative integer, or if `z` is 1 or `a`
 */
export function HeunG(
  a: ScalarOrComplex,
  q: ScalarOrComplex,
  alpha: ScalarOrComplex,
  beta: ScalarOrComplex,
  gamma: ScalarOrComplex,
  delta: ScalarOrComplex,
  z: ScalarOrComplex
): number | Complex {
  return heunG('HeunG', 0, a, q, alpha, beta, gamma, delta, z);
}

/**
 * Derivative with respect to `z` of the general Heun function {@link HeunG} (Wolfram `HeunGPrime`).
 *
 * @param a - Singular point besides 0 and 1, real or complex
 * @param q - Accessory parameter, real or complex
 * @param alpha - Parameter `α`, real or complex
 * @param beta - Parameter `β`, real or complex
 * @param gamma - Parameter `γ`, real or complex
 * @param delta - Parameter `δ`, real or complex
 * @param z - Argument, real or complex
 * @returns A number for real arguments off the branch cuts, otherwise a `Complex`
 * @throws RangeError if `a = 0`, if `gamma` is 0 or a negative integer, or if `z` is 1 or `a`
 */
export function HeunGPrime(
  a: ScalarOrComplex,
  q: ScalarOrComplex,
  alpha: ScalarOrComplex,
  beta: ScalarOrComplex,
  gamma: ScalarOrComplex,
  delta: ScalarOrComplex,
  z: ScalarOrComplex
): number | Complex {
  return heunG('HeunGPrime', 1, a, q, alpha, beta, gamma, delta, z);
}

/**
 * Triconfluent Heun function (Wolfram `HeunT`): the solution of
 * `y'' + (γ + δz + εz²) y' + (αz - q) y = 0`
 * with `y(0) = 1` and `y'(0) = 0`. Entire in `z`.
 *
 * @param q - Accessory parameter, real or complex
 * @param alpha - Parameter `α`, real or complex
 * @param gamma - Parameter `γ`, real or complex
 * @param delta - Parameter `δ`, real or complex
 * @param epsilon - Parameter `ε`, real or complex
 * @param z - Argument, real or complex
 * @returns A number for real arguments off the branch cuts, otherwise a `Complex`
 */
export function HeunT(
  q: ScalarOrComplex,
  alpha: ScalarOrComplex,
  gamma: ScalarOrComplex,
  delta: ScalarOrComplex,
  epsilon: ScalarOrComplex,
  z: ScalarOrComplex
): number | Complex {
  return heunT('HeunT', 0, q, alpha, gamma, delta, epsilon, z);
}

/**
 * Derivative with respect to `z` of the triconfluent Heun function {@link HeunT} (Wolfram `HeunTPrime`).
 *
 * @param q - Accessory parameter, real or complex
 * @param alpha - Parameter `α`, real or complex
 * @param gamma - Parameter `γ`, real or complex
 * @param delta - Parameter `δ`, real or complex
 * @param epsilon - Parameter `ε`, real or complex
 * @param z - Argument, real or complex
 * @returns A number for real arguments off the branch cuts, otherwise a `Complex`
 */
export function HeunTPrime(
  q: ScalarOrComplex,
  alpha: ScalarOrComplex,
  gamma: ScalarOrComplex,
  delta: ScalarOrComplex,
  epsilon: ScalarOrComplex,
  z: ScalarOrComplex
): number | Complex {
  return heunT('HeunTPrime', 1, q, alpha, gamma, delta, epsilon, z);
}

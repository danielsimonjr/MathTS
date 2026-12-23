/**
 * Convolutions and z-transforms of sequences written as text (Wolfram `DiscreteConvolve`,
 * `BilateralZTransform` and related functions).
 *
 * @packageDocumentation
 */

import { Complex } from '@danielsimonjr/mathts-core';
import {
  SX_I,
  SX_ONE,
  SX_ZERO,
  type Sx,
  sxAdd,
  sxCall,
  sxDiv,
  sxExpand,
  sxFreeSymbols,
  sxHas,
  sxInteger,
  sxMapChildren,
  sxMul,
  sxNeg,
  sxNum,
  sxPow,
  sxSub,
  sxSym,
} from '../exact-expression/sx.js';
import { expandAt } from '../exact-expression/puiseux.js';
import {
  differentiateSx,
  evaluateSx,
  printSx,
  requireVariable,
  sxIsZero,
  toSx,
} from '../exact-expression/sx-text.js';
import { polarPower, polarSx, splitParts } from '../exact-expression/sx-polar.js';
import { sxCoefficients, sxNumerDenom, sxSimplify } from '../exact-expression/sx-rational.js';
import { oneSidedLimit } from '../exact-expression/gruntz.js';
import { polynomialRadicals } from '../equation-solving/polynomial-radicals.js';
import { convolveSequences, readSequence, transformSequence } from './sequence-pieces.js';

/**
 * The unit step of integers and real numbers (Wolfram `UnitStep`): 1 when every argument is at
 * least 0, else 0. It is 1 at 0, unlike `heaviside`.
 *
 * @example
 * UnitStep(0); // => 1
 */
export function UnitStep(...x: number[]): number {
  if (!x.every((v) => typeof v === 'number')) throw new TypeError('UnitStep: give numbers');
  return x.some(Number.isNaN) ? NaN : Number(x.every((v) => v >= 0));
}

/**
 * The discrete delta (Wolfram `DiscreteDelta`): 1 when every argument is 0, else 0.
 *
 * @example
 * DiscreteDelta(0, 0); // => 1
 * DiscreteDelta(0, 2); // => 0
 */
export function DiscreteDelta(...n: number[]): number {
  if (!n.every((v) => typeof v === 'number')) throw new TypeError('DiscreteDelta: give numbers');
  return n.some(Number.isNaN) ? NaN : Number(n.every((v) => v === 0));
}

function convolve(
  f: string,
  g: string,
  n: string,
  m: string,
  unilateral: boolean,
  caller: string
): string {
  const index = requireVariable(n, caller, 'index');
  const out = requireVariable(m, caller, 'output variable');
  if (index === out) throw new RangeError(`${caller}: use two different variables`);
  const [a, b] = [f, g].map((e) => readSequence(toSx(e, caller), index, caller));
  return printSx(convolveSequences(a, b, sxSym(out), unilateral, caller));
}

/**
 * The convolution `sum f(k)*g(m - k)` over all integers `k` (Wolfram `DiscreteConvolve`).
 *
 * @param f - A sequence in `n`: sums of polynomials times powers, sines and cosines, with the
 *   factors `UnitStep(n - a)` and `DiscreteDelta(n - a)`; `abs(n)` is allowed
 * @param g - A sequence of the same kind
 * @param n - The index of `f` and `g`
 * @param m - The variable of the result
 * @returns Text in `m`, with `UnitStep` and `DiscreteDelta`
 * @throws RangeError when the sum diverges or a factor has another form
 *
 * @example
 * DiscreteConvolve('2^(-n)*UnitStep(n)', 'UnitStep(n)', 'n', 'm');
 * // => 'UnitStep(m)*(2 - 1/2^m)'
 */
export function DiscreteConvolve(f: string, g: string, n: string, m: string): string {
  return convolve(f, g, n, m, false, 'DiscreteConvolve');
}

/**
 * The one-sided convolution `sum f(k)*g(m - k)` for `k = 0..m` (Wolfram
 * `UnilateralDiscreteConvolve`), for `m >= 0`.
 *
 * @param f - A sequence in `n`, as for `DiscreteConvolve`
 * @param g - A sequence of the same kind
 * @param n - The index of `f` and `g`
 * @param m - The variable of the result
 *
 * @example
 * UnilateralDiscreteConvolve('n', '1', 'n', 'm'); // => 'm*(m + 1)/2'
 */
export function UnilateralDiscreteConvolve(f: string, g: string, n: string, m: string): string {
  return convolve(f, g, n, m, true, 'UnilateralDiscreteConvolve');
}

/** The result of {@link BilateralZTransform}. */
export interface BilateralZTransformResult {
  /** The transform as text. */
  readonly expression: string;
  /** The sum converges for `inner < |z| < outer`; `outer` can be `'Infinity'`. */
  readonly inner: string;
  readonly outer: string;
}

/**
 * The bilateral z-transform `sum f(n)*z^(-n)` over all integers `n` (Wolfram
 * `BilateralZTransform`).
 *
 * @param f - A sequence in `n`, as for `DiscreteConvolve`
 * @param n - The index
 * @param z - The variable of the transform
 * @returns The transform and the ring of `|z|` where the sum converges
 * @throws RangeError when the sum converges for no `z`, such as for `f = '1'`
 *
 * @example
 * BilateralZTransform('(1/2)^abs(n)', 'n', 'z');
 * // => { expression: '-3*z/(2*z^2 - 5*z + 2)', inner: '1/2', outer: '2' }
 */
export function BilateralZTransform(f: string, n: string, z: string): BilateralZTransformResult {
  const caller = 'BilateralZTransform';
  const index = requireVariable(n, caller, 'index');
  const out = requireVariable(z, caller, 'output variable');
  if (index === out) throw new RangeError(`${caller}: use two different variables`);
  const form = transformSequence(readSequence(toSx(f, caller), index, caller), out, caller);
  return {
    expression: printSx(form.e),
    inner: printSx(form.inner),
    outer: form.outer === null ? 'Infinity' : printSx(form.outer),
  };
}

/** Terms of a sequence: right-sided values carry a unit step. */
interface InverseParts {
  readonly right: Sx[];
  readonly left: Sx[];
  readonly points: Map<number, Sx>;
}

/**
 * The sequence of a rational function of `z`. `isRight` tells whether a pole belongs to the part
 * for `n >= 0`.
 */
function inverseRational(
  F: Sx,
  z: string,
  n: Sx,
  isRight: (pole: Sx) => boolean,
  caller: string
): InverseParts {
  const out: InverseParts = { right: [], left: [], points: new Map() };
  const point = (at: number, v: Sx): void => {
    out.points.set(at, sxAdd(out.points.get(at) ?? SX_ZERO, v));
  };
  // F/z = polynomial + principal parts; c*z/(z - p)^k belongs to c*binomial(n, k-1)*p^(n-k+1).
  const { num, den } = sxNumerDenom(sxSimplify(F));
  const top = sxCoefficients(num, z);
  const bottom = sxCoefficients(sxExpand(sxMul(den, sxSym(z))), z);
  if (top === null || bottom === null) {
    throw new RangeError(`${caller}: ${printSx(F)} is not a rational function of ${z}`);
  }
  // Polynomial part by long division.
  let rest = [...top];
  const lead = bottom[bottom.length - 1];
  while (rest.length >= bottom.length) {
    const k = rest.length - bottom.length;
    const c = sxSimplify(sxDiv(rest[rest.length - 1], lead));
    if (!sxIsZero(c)) point(-(k + 1), c);
    rest = rest.slice(0, -1).map((v, j) => (j >= k ? sxSub(v, sxMul(c, bottom[j - k])) : v));
  }
  const found = polynomialRadicals(bottom);
  if (found.unresolved.length > 0) {
    throw new RangeError(`${caller}: the poles have no radical form`);
  }
  const t = 't_pole_';
  for (const { value: p, mult } of found.roots) {
    // The other linear factors, evaluated as a series at the pole.
    const others = found.roots.filter((q) => q !== found.roots.find((r) => r.value.key === p.key));
    const moved = sxMul(
      sxAdd(...top.map((c, j) => sxMul(c, sxPow(sxAdd(p, sxSym(t)), sxNum(j))))),
      sxPow(lead, sxNum(-1)),
      ...others.map((q) => sxPow(sxAdd(sxSym(t), sxExpand(sxSub(p, q.value))), sxNum(-q.mult)))
    );
    const series = expandAt(moved, t, { num: BigInt(mult), den: 1n }).terms;
    const [re, im] = splitParts(p);
    const complex = !sxIsZero(im);
    if (complex && sxFreeSymbols(im).size === 0 && evaluateSx(im).re < 0) continue;
    const right = isRight(p);
    for (const { e, c } of series) {
      const k = mult - Number(e.num);
      if (k < 1) continue;
      if (sxIsZero(p)) {
        point(k - 1, sxSimplify(c));
        continue;
      }
      let binomial: Sx = SX_ONE;
      for (let j = 0; j < k - 1; j++)
        binomial = sxMul(binomial, sxSub(n, sxNum(j)), sxNum(1, j + 1));
      const scaled = sxDiv(c, sxPow(p, sxNum(k - 1)));
      let term: Sx;
      if (complex) {
        // A conjugate pair: 2*Re(c*p^n).
        const [u, v] = splitParts(scaled);
        const [cos, sin] = polarPower(polarSx(sxAdd(re, sxMul(SX_I, im))), n);
        term = sxMul(sxNum(2), sxSub(sxMul(u, cos), sxMul(v, sin)));
      } else term = sxMul(sxSimplify(scaled), sxPow(p, n));
      (right ? out.right : out.left).push(sxMul(binomial, right ? term : sxNeg(term)));
    }
  }
  return out;
}

/** The sequence of `F(z)`: rational functions, `exp(c/z)` and logarithms of rational functions. */
function inverseSequence(
  F: Sx,
  z: string,
  n: string,
  isRight: (pole: Sx) => boolean,
  caller: string
): Sx {
  const N = sxSym(n);
  const show = (p: InverseParts): Sx => {
    const right = sxSimplify(sxAdd(...p.right));
    const left = sxSimplify(sxAdd(...p.left));
    return sxAdd(
      sxMul(right, sxCall('UnitStep', N)),
      sxMul(left, sxCall('UnitStep', sxSub(sxNeg(N), SX_ONE))),
      ...[...p.points].map(([at, v]) =>
        sxMul(sxSimplify(v), sxCall('DiscreteDelta', sxSub(N, sxNum(at))))
      )
    );
  };
  const plain: Sx[] = [];
  const special: Sx[] = [];
  const rational = (e: Sx): boolean => {
    const { num, den } = sxNumerDenom(e);
    return sxCoefficients(num, z) !== null && sxCoefficients(den, z) !== null;
  };
  const wide = rational(F) ? F : sxExpand(F);
  for (const term of wide.kind === 'add' ? wide.terms : [wide]) {
    if (rational(term)) {
      plain.push(term);
      continue;
    }
    // c*z^(-j)*exp(a/z): a^(n-j)/(n-j)!
    const factors = term.kind === 'mul' ? term.factors : [term];
    const exp = factors.find((f) => f.kind === 'call' && f.fn === 'exp' && sxHas(f, z));
    if (exp?.kind === 'call') {
      const a = sxSimplify(sxMul(exp.args[0], sxSym(z)));
      const rest = sxSimplify(sxDiv(term, exp));
      const c = sxHas(rest, z) ? null : rest;
      const power = ((): number | null => {
        if (c !== null) return 0;
        const slope = sxSimplify(sxDiv(sxMul(sxSym(z), differentiateSx(rest, z)), rest));
        return sxInteger(slope);
      })();
      if (!sxHas(a, z) && power !== null) {
        const j = -power;
        const u = sxSub(N, sxNum(j));
        const scale = sxSimplify(sxMul(rest, sxPow(sxSym(z), sxNum(j))));
        special.push(
          sxMul(scale, sxPow(a, u), sxPow(sxCall('factorial', u), sxNum(-1)), sxCall('UnitStep', u))
        );
        continue;
      }
    }
    // -z*F'(z) belongs to n*x(n).
    const slope = sxSimplify(sxMul(sxNum(-1), sxSym(z), differentiateSx(term, z)));
    if (!rational(slope)) {
      throw new RangeError(`${caller}: no rule for ${printSx(term)}`);
    }
    const p = inverseRational(slope, z, N, isRight, caller);
    if (p.left.length > 0)
      throw new RangeError(`${caller}: no rule for ${printSx(term)} in this ring`);
    const start = oneSidedLimit(term, z, 1);
    if (start.kind !== 'finite') {
      throw new RangeError(`${caller}: ${printSx(term)} has no limit for large ${z}`);
    }
    special.push(sxMul(start.value, sxCall('DiscreteDelta', N)));
    special.push(
      sxMul(
        sxSimplify(sxAdd(...p.right)),
        sxPow(N, sxNum(-1)),
        sxCall('UnitStep', sxSub(N, SX_ONE))
      )
    );
    for (const [at, v] of p.points) {
      if (at !== 0) {
        special.push(sxMul(v, sxNum(1, at), sxCall('DiscreteDelta', sxSub(N, sxNum(at)))));
      }
    }
  }
  const sum = sxAdd(...plain);
  const main = sxIsZero(sum) ? SX_ZERO : show(inverseRational(sum, z, N, isRight, caller));
  return sxAdd(main, ...special);
}

/** Options of {@link InverseBilateralZTransform}. */
export interface InverseBilateralZTransformOptions {
  /**
   * A value of `|z|` inside the ring where the sum converges. Poles below it belong to `n >= 0`,
   * poles above it to `n < 0`. Default: outside all poles, so the sequence is right-sided.
   */
  radius?: number;
}

/**
 * The sequence `f(n)` on all integers whose bilateral z-transform is `F(z)` (Wolfram
 * `InverseBilateralZTransform`).
 *
 * @param F - A rational function of `z`, `exp(c/z)`, or the logarithm of a rational function
 * @param z - The variable of the transform
 * @param n - The index
 * @param options - `radius` selects the ring; with symbolic poles leave it out
 * @returns Text in `n`, with `UnitStep` and `DiscreteDelta`
 *
 * @example
 * InverseBilateralZTransform('z/(z - 2)', 'z', 'n');                // => 'UnitStep(n)*2^n'
 * InverseBilateralZTransform('z/(z - 2)', 'z', 'n', { radius: 1 }); // => '-UnitStep(-n - 1)*2^n'
 */
export function InverseBilateralZTransform(
  F: string,
  z: string,
  n: string,
  options: InverseBilateralZTransformOptions = {}
): string {
  const caller = 'InverseBilateralZTransform';
  const from = requireVariable(z, caller);
  const to = requireVariable(n, caller, 'index');
  if (from === to) throw new RangeError(`${caller}: use two different variables`);
  const { radius } = options;
  if (radius !== undefined && !(typeof radius === 'number' && radius > 0)) {
    throw new RangeError(`${caller}: the radius must be a positive number`);
  }
  const isRight = (p: Sx): boolean => {
    if (radius === undefined) return true;
    if (sxFreeSymbols(p).size > 0) {
      throw new RangeError(`${caller}: the size of the pole ${printSx(p)} is unknown`);
    }
    const v = evaluateSx(p);
    const size = Math.hypot(v.re, v.im);
    if (Math.abs(size - radius) < 1e-12 * radius) {
      throw new RangeError(`${caller}: the pole ${printSx(p)} lies on the circle |z| = ${radius}`);
    }
    return size < radius;
  };
  return printSx(inverseSequence(toSx(F, caller), from, to, isRight, caller));
}

/**
 * The sequence `f(n)` with `F(w) = sum f(n)*exp(-i*w*n)` (Wolfram
 * `InverseFourierSequenceTransform`).
 *
 * @param F - A rational function of `cos(k*w)`, `sin(k*w)` and `exp(i*k*w)` with integers `k`
 * @param w - The frequency
 * @param n - The index
 * @returns Text in `n`, with `UnitStep` and `DiscreteDelta`. A pole at a symbol, such as `a` in
 *   `1/(1 - a*exp(-i*w))`, counts as inside the unit circle (`|a| < 1`).
 *
 * @example
 * InverseFourierSequenceTransform('1/(1 - exp(-i*w)/2)', 'w', 'n'); // => 'UnitStep(n)/2^n'
 * InverseFourierSequenceTransform('cos(w)', 'w', 'n');
 * // => 'DiscreteDelta(n - 1)/2 + DiscreteDelta(n + 1)/2'
 */
export function InverseFourierSequenceTransform(F: string, w: string, n: string): string {
  const caller = 'InverseFourierSequenceTransform';
  const from = requireVariable(w, caller, 'frequency');
  const to = requireVariable(n, caller, 'index');
  if (from === to) throw new RangeError(`${caller}: use two different variables`);
  const z = 'z_circle_';
  const Z = sxSym(z);
  const order = (u: Sx): number => {
    const c = sxCoefficients(u, from);
    const k = c === null || c.length !== 2 || !sxIsZero(c[0]) ? null : sxInteger(c[1]);
    if (k === null)
      throw new RangeError(`${caller}: ${printSx(u)} is not an integer times ${from}`);
    return k;
  };
  const swap = (e: Sx): Sx => {
    if (!sxHas(e, from)) return e;
    if (e.kind === 'call' && e.args.length === 1) {
      if (e.fn === 'exp') {
        const [re, im] = splitParts(e.args[0]);
        const c = sxCoefficients(im, from);
        if (sxHas(re, from) || c === null || c.length !== 2) {
          throw new RangeError(`${caller}: ${printSx(e)} is not periodic in ${from}`);
        }
        const phase = sxCall('exp', sxAdd(re, sxMul(SX_I, c[0])));
        return sxMul(phase, sxPow(Z, sxNum(order(sxSub(im, c[0])))));
      }
      if (e.fn === 'cos' || e.fn === 'sin') {
        const k = order(e.args[0]);
        const up = sxPow(Z, sxNum(k));
        const down = sxPow(Z, sxNum(-k));
        return e.fn === 'cos'
          ? sxMul(sxNum(1, 2), sxAdd(up, down))
          : sxMul(sxNum(-1, 2), SX_I, sxSub(up, down));
      }
      if (e.fn === 'tan')
        return sxDiv(swap(sxCall('sin', e.args[0])), swap(sxCall('cos', e.args[0])));
      throw new RangeError(`${caller}: no rule for ${printSx(e)}`);
    }
    if (e.kind === 'sym')
      throw new RangeError(`${caller}: ${from} must stand in a periodic function`);
    return sxMapChildren(e, swap);
  };
  const isRight = (p: Sx): boolean => {
    if (sxFreeSymbols(p).size > 0) {
      // 1/a lies outside the circle when a lies inside.
      const { num, den } = sxNumerDenom(p);
      return !(sxFreeSymbols(den).size > 0 && sxFreeSymbols(num).size === 0);
    }
    const v = evaluateSx(p);
    const size = Math.hypot(v.re, v.im);
    if (Math.abs(size - 1) < 1e-12) {
      throw new RangeError(`${caller}: the function has a pole at a real frequency`);
    }
    return size < 1;
  };
  return printSx(inverseSequence(swap(toSx(F, caller)), z, to, isRight, caller));
}

/** Coefficients of {@link ListZTransform}. */
export type ListZTransformEntry = number | string;

/**
 * The z-transform `x_0 + x_1/z + x_2/z^2 + ...` of a list (Wolfram `ListZTransform`).
 *
 * @param list - Numbers, or expressions as text
 * @param z - A variable name for text output, or a number or Complex at which to evaluate
 * @param start - The index of the first element (default 0)
 * @returns Text for a name; a number or Complex for a value
 *
 * @example
 * ListZTransform([1, 2, 3], 'z'); // => '2/z + 3/z^2 + 1'
 * ListZTransform([1, 2, 3], 2);   // => 2.75
 */
export function ListZTransform(
  list: readonly ListZTransformEntry[],
  z: string,
  start?: number
): string;
export function ListZTransform(list: readonly number[], z: number, start?: number): number;
export function ListZTransform(list: readonly number[], z: Complex, start?: number): Complex;
export function ListZTransform(
  list: readonly ListZTransformEntry[],
  z: string | number | Complex,
  start = 0
): string | number | Complex {
  const caller = 'ListZTransform';
  if (!Array.isArray(list)) throw new TypeError(`${caller}: the first argument must be a list`);
  if (!Number.isInteger(start))
    throw new RangeError(`${caller}: the start index must be an integer`);
  if (typeof z === 'string') {
    const Z = sxSym(requireVariable(z, caller));
    return printSx(
      sxAdd(...list.map((x, k) => sxMul(toSx(x, caller, 'entry'), sxPow(Z, sxNum(-(k + start))))))
    );
  }
  if (!list.every((x) => typeof x === 'number')) {
    throw new TypeError(`${caller}: a numeric z needs a list of numbers`);
  }
  const zero = typeof z === 'number' ? z === 0 : z instanceof Complex && z.re === 0 && z.im === 0;
  if (zero && list.some((x, k) => x !== 0 && k + start > 0)) {
    throw new RangeError(`${caller}: the sum has a pole at z = 0`);
  }
  if (zero) {
    const at = -start < list.length && start <= 0 ? (list[-start] as number) : 0;
    return typeof z === 'number' ? at : new Complex(at, 0);
  }
  if (typeof z === 'number') {
    const w = 1 / z;
    let sum = 0;
    for (let k = list.length - 1; k >= 0; k--) sum = sum * w + (list[k] as number);
    return start === 0 ? sum : sum * w ** start;
  }
  if (!(z instanceof Complex))
    throw new TypeError(`${caller}: z must be a name, a number or a Complex`);
  const w = z.inverse();
  let sum = new Complex(0, 0);
  for (let k = list.length - 1; k >= 0; k--) {
    sum = sum.multiply(w).add(new Complex(list[k] as number, 0));
  }
  return start === 0 ? sum : sum.multiply(w.pow(start));
}

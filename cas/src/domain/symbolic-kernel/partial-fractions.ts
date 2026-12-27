/**
 * Exact partial fractions of a rational function with symbolic coefficients, over the complex
 * numbers (#1622). The transform engines read the poles, their orders and the coefficients.
 *
 * @packageDocumentation
 */

import { factorUnivariateZ } from '../../../../functions/src/typed/factorization/zassenhaus.js';
import { NoClosedFormError } from '../symbolic-core/no-closed-form.js';
import {
  type Kx,
  SX_HALF as HALF,
  SX_I as I,
  SX_ONE as ONE,
  SX_PI as PI,
  SX_ZERO as ZERO,
  containsSym,
  intValue,
  isZeroNode,
  ratValue,
  signOf,
  kxAdd as add,
  kxDiv as div,
  kxFn as fn,
  kxMul as mul,
  kxNeg as neg,
  kxNum as num,
  kxPow as pow,
  kxPowi as powi,
  kxSqrt as sqrt,
  kxSub as sub,
  kxSym as sym,
} from './nodes.js';
import {
  complexParts,
  fromPolynomial,
  replaceNode,
  realValue,
  kxExpand,
  kxPolynomial,
} from './ops.js';
import { isZeroKx, quotientParts, kxSimplify } from './ratio.js';

/** A pole `re + i*im` of a rational function. `im` is zero for a real pole. */
export interface Pole {
  readonly re: Kx;
  readonly im: Kx;
  /** The order of the pole. */
  readonly order: number;
}

/** The pole as one node. */
export function poleNode(p: Pole): Kx {
  return add(p.re, mul(I, p.im));
}

/** A rational function `lead * numerator / product of (v - pole)^order`. */
export interface RationalForm {
  readonly numerator: readonly Kx[];
  readonly poles: readonly Pole[];
}

/** `polynomial + sum of coefficients[k - 1] / (v - pole)^k`. */
export interface PartialFractionForm {
  readonly polynomial: readonly Kx[];
  readonly parts: ReadonlyArray<{ readonly pole: Pole; readonly coefficients: readonly Kx[] }>;
}

/** Real sign of a node: by its structure, or by its value when it has no free symbol. */
export function decideSign(x: Kx): 1 | -1 | 0 | null {
  const s = signOf(x);
  if (s !== null) return s;
  const y = kxSimplify(x);
  const t = signOf(y);
  if (t !== null) return t;
  const v = realValue(y);
  if (v === null) return signOverSquares(y);
  if (Math.abs(v) < 1e-12) return null;
  return v > 0 ? 1 : -1;
}

/** The sign of `a + b*cos(u)^2`: it is linear in the square, so the ends 0 and 1 decide. */
function signOverSquares(x: Kx): 1 | -1 | null {
  const square = findSquare(x);
  if (square === null) return null;
  const name = '__c';
  const swapped = replaceNode(x, square.key, sym(name));
  const c = kxPolynomial(swapped, name);
  if (c === null || c.length !== 2 || swapped.key === x.key) return null;
  const low = decideSign(c[0]);
  const high = decideSign(add(c[0], c[1]));
  return low !== null && low !== 0 && low === high ? low : null;
}

function findSquare(x: Kx): Kx | null {
  if (x.kind === 'num' || x.kind === 'sym' || x.kind === 'fn') return null;
  if (x.kind === 'pow') {
    const trig = x.base.kind === 'fn' && (x.base.name === 'cos' || x.base.name === 'sin');
    return trig && intValue(x.exp) === 2 ? x : null;
  }
  for (const a of x.args) {
    const found = findSquare(a);
    if (found !== null) return found;
  }
  return null;
}

/** A square root of `x`, of either sign: `q*(1 - cos(u)^2)` gives `sqrt(q)*sin(u)`. */
function sineRoot(x: Kx): Kx {
  const square = findSquare(x);
  if (square?.kind === 'pow' && square.base.kind === 'fn' && square.base.name === 'cos') {
    const name = '__c';
    const c = kxPolynomial(replaceNode(x, square.key, sym(name)), name);
    if (c !== null && c.length === 2 && isZeroKx(add(c[0], c[1]))) {
      return mul(sqrt(c[0]), fn('sin', square.base.args[0]));
    }
  }
  return sqrt(x);
}

/** The two roots of the monic quadratic `v^2 + b*v + c`. */
function quadraticPoles(b: Kx, c: Kx, order: number): Pole[] {
  const centre = mul(num(-1n, 2n), b);
  const inside = kxSimplify(sub(powi(centre, 2), c));
  const sign = decideSign(inside);
  if (sign === 0) return [{ re: centre, im: ZERO, order: 2 * order }];
  if (sign === 1) {
    const r = sqrt(inside);
    return [
      { re: kxSimplify(add(centre, r)), im: ZERO, order },
      { re: kxSimplify(sub(centre, r)), im: ZERO, order },
    ];
  }
  // A negative or undecided radicand: the oscillating form. It holds for both signs, because
  // cos and sin of an imaginary argument are the hyperbolic functions.
  const im = sineRoot(kxSimplify(neg(inside)));
  return [
    { re: centre, im, order },
    { re: centre, im: neg(im), order },
  ];
}

/** The roots of `v^n = value` for a real value of known sign. */
function binomialPoles(n: number, value: Kx, order: number): Pole[] | null {
  const sign = decideSign(value);
  if (sign === null || sign === 0) return null;
  const size = pow(sign > 0 ? value : neg(value), num(1n, n));
  const out: Pole[] = [];
  for (let k = 0; k < n; k++) {
    const angle = mul(num(sign > 0 ? 2 * k : 2 * k + 1, n), PI);
    out.push({
      re: kxExpand(mul(size, fn('cos', angle))),
      im: kxExpand(mul(size, fn('sin', angle))),
      order,
    });
  }
  return out;
}

/** The roots of `v^4 + p*v^2 + q`. */
function biquadraticPoles(p: Kx, q: Kx, order: number): Pole[] | null {
  const out: Pole[] = [];
  for (const z of quadraticPoles(p, q, order)) {
    if (isZeroNode(z.im)) {
      const pair = binomialPoles(2, z.re, z.order);
      if (pair === null) return null;
      out.push(...pair);
      continue;
    }
    if (decideSign(z.im) !== 1) continue;
    // sqrt(x + iy) = sqrt((r + x)/2) + i sqrt((r - x)/2) with r = |x + iy|; the four signs give
    // the roots of both conjugate values of z.
    const r = sqrt(kxSimplify(add(powi(z.re, 2), powi(z.im, 2))));
    const x = sqrt(kxSimplify(mul(HALF, add(r, z.re))));
    const y = sqrt(kxSimplify(mul(HALF, sub(r, z.re))));
    for (const a of [x, neg(x)])
      for (const b of [y, neg(y)]) out.push({ re: a, im: b, order: z.order });
  }
  return out;
}

/** The poles of `1/p^order` for a polynomial with node coefficients, or null. */
function polynomialPoles(c: readonly Kx[], order: number): Pole[] | null {
  let low = 0;
  while (isZeroNode(c[low])) low++;
  const out: Pole[] = low > 0 ? [{ re: ZERO, im: ZERO, order: low * order }] : [];
  const rest = c.slice(low);
  const degree = rest.length - 1;
  if (degree === 0) return out;
  const rational = rest.map(ratValue);
  if (degree > 2 && rational.every((q) => q !== null)) {
    let common = 1n;
    for (const q of rational) common *= q.d;
    const { factors } = factorUnivariateZ(rational.map((q) => (q.n * common) / q.d));
    if (factors.length > 1 || factors[0].mult > 1) {
      for (const { poly, mult } of factors) {
        const part = polynomialPoles(
          poly.map((v) => num(v)),
          mult * order
        );
        if (part === null) return null;
        out.push(...part);
      }
      return out;
    }
  }
  const lead = rest[degree];
  const monic = rest.map((a) => kxSimplify(div(a, lead)));
  let more: Pole[] | null = null;
  if (degree === 1) more = [{ re: neg(monic[0]), im: ZERO, order }];
  else if (degree === 2) more = quadraticPoles(monic[1], monic[0], order);
  else if (monic.slice(1, degree).every(isZeroNode))
    more = binomialPoles(degree, neg(monic[0]), order);
  else if (degree === 4 && isZeroNode(monic[1]) && isZeroNode(monic[3])) {
    more = biquadraticPoles(monic[2], monic[0], order);
  }
  if (more === null) return null;
  const normal = more.map(normalPole);
  return normal.includes(null) ? null : [...out, ...normal.filter((p) => p !== null)];
}

/** A pole with real `re` and `im`: complex coefficients leave `i` in both. */
function normalPole(p: Pole): Pole | null {
  if (!containsSym(p.re, 'i') && !containsSym(p.im, 'i')) return p;
  const parts = complexParts(poleNode(p));
  if (parts === null) return null;
  return { re: kxSimplify(parts.re), im: kxSimplify(parts.im), order: p.order };
}

/** Read `x` as a rational function of `v` with all its poles in closed form, or null. */
export function rationalForm(x: Kx, v: string): RationalForm | null {
  if (!containsSym(x, v)) return { numerator: [x], poles: [] };
  if (x.kind === 'add') {
    const { n, d } = quotientParts(x);
    const whole = mul(n, powi(d, -1));
    return whole.kind === 'add' ? polynomialForm(whole, v) : rationalForm(whole, v);
  }
  let top: Kx = ONE;
  let lead: Kx = ONE;
  const poles: Pole[] = [];
  for (const f of x.kind === 'mul' ? x.args : [x]) {
    const k = f.kind === 'pow' ? intValue(f.exp) : 1;
    if (f.kind !== 'pow' || k === null || k > 0) {
      top = mul(top, f);
      continue;
    }
    if (!containsSym(f.base, v)) {
      top = mul(top, f);
      continue;
    }
    const c = kxPolynomial(f.base, v);
    if (c === null) return null;
    const found = polynomialPoles(c, -k);
    if (found === null) return null;
    poles.push(...found);
    lead = mul(lead, powi(c[c.length - 1], k));
  }
  const numerator = kxPolynomial(top, v);
  if (numerator === null) return null;
  return { numerator: numerator.map((a) => kxExpand(mul(a, lead))), poles: mergePoles(poles) };
}

function polynomialForm(x: Kx, v: string): RationalForm | null {
  const c = kxPolynomial(x, v);
  return c === null ? null : { numerator: c, poles: [] };
}

function mergePoles(poles: readonly Pole[]): Pole[] {
  const out: Pole[] = [];
  for (const p of poles) {
    const at = out.findIndex((o) => isZeroKx(sub(o.re, p.re)) && isZeroKx(sub(o.im, p.im)));
    if (at < 0) out.push(p);
    else out[at] = { ...out[at], order: out[at].order + p.order };
  }
  return out;
}

/** Truncated product of two series. */
function seriesProduct(a: readonly Kx[], b: readonly Kx[], n: number): Kx[] {
  return Array.from({ length: n }, (_, k) =>
    kxExpand(add(...Array.from({ length: k + 1 }, (_, j) => mul(a[j] ?? ZERO, b[k - j] ?? ZERO))))
  );
}

/** The Taylor coefficients of a polynomial at a node. */
function shiftPolynomial(c: readonly Kx[], at: Kx, count: number): Kx[] {
  const out: Kx[] = [];
  let rest = [...c];
  for (let j = 0; j < count; j++) {
    if (rest.length === 0) {
      out.push(ZERO);
      continue;
    }
    // Synthetic division by (v - at): the remainder is the next coefficient.
    const quotient: Kx[] = [];
    let carry: Kx = ZERO;
    for (let i = rest.length - 1; i >= 1; i--) {
      carry = kxExpand(add(rest[i], mul(carry, at)));
      quotient[i - 1] = carry;
    }
    out.push(kxExpand(add(rest[0], mul(carry, at))));
    rest = quotient;
  }
  return out;
}

/** Decompose a rational form. The coefficients are simplified nodes. */
export function partialFractionForm(form: RationalForm): PartialFractionForm {
  const degree = form.poles.reduce((s, p) => s + p.order, 0);
  let numerator = [...form.numerator];
  const polynomial: Kx[] = [];
  if (numerator.length - 1 >= degree) {
    let d: Kx[] = [ONE];
    for (const p of form.poles) {
      for (let i = 0; i < p.order; i++) {
        const root = neg(poleNode(p));
        d = Array.from({ length: d.length + 1 }, (_, k) =>
          kxExpand(add(k > 0 ? d[k - 1] : ZERO, k < d.length ? mul(d[k], root) : ZERO))
        );
      }
    }
    d = d.map(kxSimplify);
    for (let k = numerator.length - 1 - degree; k >= 0; k--) {
      const q = kxSimplify(numerator[k + degree] ?? ZERO);
      polynomial[k] = q;
      if (isZeroNode(q)) continue;
      for (let j = 0; j <= degree; j++) {
        numerator[k + j] = kxExpand(sub(numerator[k + j], mul(q, d[j])));
      }
    }
    numerator = numerator.slice(0, degree);
  }
  if (numerator.length === 0) numerator = [ZERO];
  const parts = form.poles.map((pole, at) => {
    const m = pole.order;
    const here = poleNode(pole);
    let g = shiftPolynomial(numerator, here, m);
    form.poles.forEach((other, j) => {
      if (j === at) return;
      const gap = kxSimplify(sub(here, poleNode(other)));
      if (isZeroNode(gap)) throw new NoClosedFormError('two poles of the fraction coincide');
      const inverse = kxSimplify(powi(gap, -1));
      let coefficient = kxExpand(powi(inverse, other.order));
      const factor: Kx[] = [];
      for (let r = 0; r < m; r++) {
        factor.push(coefficient);
        coefficient = kxExpand(mul(coefficient, inverse, num(-(other.order + r), r + 1)));
      }
      g = seriesProduct(g, factor, m);
    });
    // g[j] belongs to 1/(v - p)^(m - j).
    return { pole, coefficients: g.reverse().map(kxSimplify) };
  });
  return { polynomial, parts };
}

/** `x` as partial fractions in `v`, or null when it is no rational function with known poles. */
export function partialFractionsOf(x: Kx, v: string): PartialFractionForm | null {
  const form = rationalForm(x, v);
  return form === null ? null : partialFractionForm(form);
}

/** The value of the polynomial part at `v`. */
export function polynomialPartNode(form: PartialFractionForm, v: Kx): Kx {
  return fromPolynomial(form.polynomial, v);
}

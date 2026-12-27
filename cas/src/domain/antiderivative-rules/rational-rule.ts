/**
 * Integration of rational functions with kernel coefficients (#1619).
 *
 * The denominator splits into linear and quadratic factors with exact coefficients: over the
 * rationals (complete factorization), and with square roots for quadratics and for biquadratics
 * such as `x^4 + 1`. Partial fractions then give a rational part, logarithms and arctangents.
 * An irreducible factor of degree 3 or more without that shape has no closed form in roots of
 * rationals here; the numeric-root formula of `integrateRationalFunction` handles it.
 *
 * @packageDocumentation
 */
import { factorUnivariateZ } from '../../../../functions/src/typed/factorization/zassenhaus.js';
import {
  exCancel,
  exFromCoeffs,
  exIsZero,
  exNumDen,
  exPolyCoeffs,
  exSign,
  exTransform,
} from '../calculus-kernel/ex-calculus.js';
import { exParse, exText } from '../calculus-kernel/ex-text.js';
import {
  EX_HALF,
  EX_NEG_ONE,
  EX_ONE,
  EX_TWO,
  EX_ZERO,
  exAdd,
  exCoeff,
  exDiv,
  exFactors,
  exFn,
  exHas,
  exInt,
  exIs,
  exIsNonNegative,
  exIsPositive,
  exLog,
  exMul,
  exNeg,
  exPow,
  exRat,
  exSqrt,
  exSub,
  exSym,
  exSymbols,
  type Ex,
} from '../calculus-kernel/ex.js';
import { integrateRationalFunction } from '../integration/rational-integrate.js';
import { lcmBig } from '../symbolic-polynomial/exact-mpoly.js';
import {
  degPoly,
  diffPolyEx,
  divPolyEx,
  fieldNormal,
  integratePolyEx,
  mulPolyEx,
  partialFractionsEx,
  powPolyEx,
  scalePolyEx,
  trimExPoly,
  type ExPoly,
} from './poly-field.js';

/** `log(abs(u))`, or `log(u)` for a positive `u`. */
export function exLogAbs(u: Ex): Ex {
  return exLog(exIsPositive(u) ? u : exFn('abs', u));
}

/** A factor of a denominator. */
export interface DenominatorFactor {
  factor: Ex[];
  power: number;
}
type Factor = DenominatorFactor;

/** `r` with `r^2 = k`, without `abs` around a parameter: every use is even in `r`. */
export function evenRoot(k: Ex): Ex {
  return exTransform(exSqrt(exCancel(k)), (n) =>
    n.k === 'fn' && n.name === 'abs' ? n.args[0] : n
  );
}

/** The sign that decides between arctangent and logarithm; an undecided parameter counts as positive. */
export function branchSign(k: Ex): 1 | -1 | 0 {
  const s = exSign(k);
  if (s === 0) return 0;
  if (s !== null) return s > 0 ? 1 : -1;
  if (exIsNonNegative(k)) return 1;
  if (exIsNonNegative(exNeg(k))) return -1;
  return exFactors(k).every((f) => f.k !== 'num' || f.n > 0n) ? 1 : -1;
}

/** The square-free factors of a polynomial with rational coefficients, over the rationals. */
function factorOverQ(p: ExPoly): Factor[] | null {
  let den = 1n;
  for (const c of p) {
    if (c.k !== 'num') return null;
    den = lcmBig(den, c.d);
  }
  const ints = p.map((c) => (c.k === 'num' ? (c.n * den) / c.d : 0n));
  return factorUnivariateZ(ints).factors.map((f) => ({
    factor: f.poly.map((c) => exRat(c)),
    power: f.mult,
  }));
}

/** Split `x^4 + p*x^2 + q` (up to a factor) into two quadratics with square roots. */
function splitBiquadratic(f: ExPoly): Ex[][] | null {
  if (degPoly(f) !== 4 || !exIs(f[1], 0) || !exIs(f[3], 0)) return null;
  const p = fieldNormal(exDiv(f[2], f[4]));
  const q = fieldNormal(exDiv(f[0], f[4]));
  const disc = fieldNormal(exSub(exPow(p, EX_TWO), exMul(exRat(4), q)));
  const lead = [f[4]];
  if (branchSign(disc) >= 0 && exSymbols(disc).length === 0) {
    const root = exSqrt(disc);
    const quadratic = (s: number): Ex[] => [
      fieldNormal(exMul(EX_HALF, exAdd(p, exMul(exRat(s), root)))),
      EX_ZERO,
      EX_ONE,
    ];
    return [mulPolyEx(lead, quadratic(1)), quadratic(-1)];
  }
  // (x^2 + b*x + c)*(x^2 - b*x + c), c = sqrt(q), b^2 = 2c - p
  if (branchSign(q) <= 0) return null;
  const c = evenRoot(q);
  const b2 = fieldNormal(exSub(exMul(EX_TWO, c), p));
  if (branchSign(b2) <= 0) return null;
  const b = evenRoot(b2);
  return [mulPolyEx(lead, [c, b, EX_ONE]), [c, exNeg(b), EX_ONE]];
}

/** The factors of the denominator `d`, each linear or quadratic, or null. */
export function denominatorFactors(d: Ex, x: string): Factor[] | null {
  const out: Factor[] = [];
  const push = (p: Ex[], power: number): boolean => {
    if (degPoly(p) <= 2) {
      out.push({ factor: p, power });
      return true;
    }
    const halves = splitBiquadratic(p);
    if (halves === null) return false;
    halves.forEach((h) => out.push({ factor: h, power }));
    return true;
  };
  for (const f of exFactors(d)) {
    if (!exHas(f, x)) continue;
    const [base, power] = f.k === 'pow' ? [f.base, exInt(f.exp)] : [f, 1];
    const p = exPolyCoeffs(base, x);
    if (p === null || power === null || power < 1) return null;
    const poly = trimExPoly(p);
    if (degPoly(poly) < 1) return null;
    const overQ = degPoly(poly) > 1 ? factorOverQ(poly) : null;
    if (overQ) {
      if (!overQ.every((q) => push(q.factor, q.power * power))) return null;
    } else if (!push(poly, power)) return null;
  }
  // The factors must be pairwise coprime: join equal ones.
  const joined: Factor[] = [];
  for (const f of out) {
    const same = joined.find((g) => proportional(g.factor, f.factor));
    if (same) same.power += f.power;
    else joined.push({ ...f });
  }
  return joined;
}

function proportional(p: ExPoly, q: ExPoly): boolean {
  if (p.length !== q.length) return false;
  const lead = [p[p.length - 1], q[q.length - 1]];
  return p.every((c, i) => exIsZero(exSub(exMul(c, lead[1]), exMul(q[i], lead[0]))));
}

/** `∫ (B*x + C) / (a*x^2 + b*x + c)^k dx`. */
function quadraticTerm(numer: ExPoly, q: ExPoly, k: number, x: string): Ex {
  const [c, b, a] = q;
  const C = numer[0] ?? EX_ZERO;
  const B = numer[1] ?? EX_ZERO;
  const X = exSym(x);
  const Q = exFromCoeffs(q, x);
  const twoA = exMul(EX_TWO, a);
  // B*x + C = (B/2a)*Q' + rest
  const lead = fieldNormal(exDiv(B, twoA));
  const rest = fieldNormal(exSub(C, exMul(lead, b)));
  const parts: Ex[] = [];
  if (!exIs(lead, 0)) {
    parts.push(
      k === 1 ? exMul(lead, exLogAbs(Q)) : exMul(lead, exRat(1, 1 - k), exPow(Q, exRat(1 - k)))
    );
  }
  if (exIs(rest, 0)) return exAdd(...parts);
  // disc = 4ac - b^2; J_k = ∫ dx/Q^k
  const disc = fieldNormal(exSub(exMul(exRat(4), a, c), exPow(b, EX_TWO)));
  const dQ = exAdd(exMul(twoA, X), b);
  let scale = rest;
  for (let m = k; m > 1; m--) {
    // J_m = Q'/((m-1)*disc*Q^(m-1)) + 2a(2m-3)/((m-1)*disc) * J_(m-1)
    const step = exDiv(scale, exMul(exRat(m - 1), disc));
    parts.push(exMul(step, dQ, exPow(Q, exRat(1 - m))));
    scale = fieldNormal(exMul(step, EX_TWO, a, exRat(2 * m - 3)));
  }
  parts.push(exMul(scale, reciprocalQuadratic(a, b, disc, x)));
  return exAdd(...parts);
}

/** `∫ dx / (a*x^2 + b*x + c)` with `disc = 4ac - b^2` not zero. */
function reciprocalQuadratic(a: Ex, b: Ex, disc: Ex, x: string): Ex {
  const X = exSym(x);
  const dQ = exAdd(exMul(EX_TWO, a, X), b);
  if (branchSign(disc) > 0) {
    const r = evenRoot(disc);
    return exMul(EX_TWO, exPow(r, EX_NEG_ONE), exFn('atan', cleanRatio(dQ, r)));
  }
  const r = evenRoot(exNeg(disc));
  const [n, d] = [exSub(dQ, r), exAdd(dQ, r)];
  return exDiv(exSub(exLogAbs(primitive(n)), exLogAbs(primitive(d))), r);
}

/** `u / v` with the numeric factors of `u` and `v` cancelled. */
export function cleanRatio(u: Ex, v: Ex): Ex {
  const [n, d] = exNumDen(exDiv(u, v));
  return exDiv(n, d);
}

/** `u` without its numeric content: a constant inside a logarithm only shifts the antiderivative. */
export function primitive(u: Ex): Ex {
  const inverse = exPow(u, EX_NEG_ONE);
  const [, rest] = exCoeff(inverse);
  return exPow(rest, EX_NEG_ONE);
}

/**
 * The antiderivative of `f`, a rational function of `x` whose coefficients can hold parameters,
 * or null when `f` is not rational in `x` or its denominator does not split.
 */
export function integrateRationalEx(f: Ex, x: string): Ex | null {
  const [n, d] = exNumDen(f);
  const p = exPolyCoeffs(n, x);
  const q = exPolyCoeffs(d, x);
  if (p === null || q === null) return null;
  const top = trimExPoly(p);
  const bottom = trimExPoly(q);
  if (degPoly(bottom) === 0) {
    return exFromCoeffs(integratePolyEx(scalePolyEx(top, exPow(bottom[0], EX_NEG_ONE))), x);
  }
  const { quotient, remainder } = divPolyEx(top, bottom);
  const polynomial = exFromCoeffs(integratePolyEx(quotient), x);
  if (remainder.length === 0) return polynomial;
  const proper = integrateProper(remainder, bottom, structuredDenominator(f, d, x), x);
  return proper === null ? null : exAdd(polynomial, proper);
}

/** The denominator with the factors that the author wrote, when they multiply to `d`. */
export function structuredDenominator(f: Ex, d: Ex, x: string): Ex {
  const written = exFactors(f)
    .filter((g) => g.k === 'pow' && g.exp.k === 'num' && g.exp.n < 0n)
    .map((g) => exPow(g, EX_NEG_ONE));
  const product = exMul(...written);
  const a = exPolyCoeffs(product, x);
  const b = exPolyCoeffs(d, x);
  return a && b && proportional(trimExPoly(a), trimExPoly(b)) ? product : d;
}

function integrateProper(numer: Ex[], denom: Ex[], written: Ex, x: string): Ex | null {
  let split = denominatorFactors(written, x);
  if (split === null) split = parameterFactors(denom);
  if (split === null) return numericRoots(numer, denom, x);
  let product: Ex[] = [EX_ONE];
  for (const f of split) product = mulPolyEx(product, powPolyEx(f.factor, f.power));
  // The factors are primitive: put the constant that they lost back.
  const scale = exDiv(product[product.length - 1], denom[denom.length - 1]);
  const parts: Ex[] = [];
  for (const t of partialFractionsEx(scalePolyEx(numer, fieldNormal(scale)), split)) {
    if (degPoly(t.factor) === 2) {
      parts.push(quadraticTerm(t.numer, t.factor, t.power, x));
      continue;
    }
    const u = exFromCoeffs(t.factor, x);
    const c = exDiv(t.numer[0], t.factor[1]);
    parts.push(
      t.power === 1
        ? exMul(c, exLogAbs(primitive(u)))
        : exMul(c, exRat(1, 1 - t.power), exPow(u, exRat(1 - t.power)))
    );
  }
  return exAdd(...parts);
}

/** Split a square-free denominator with parameters by its repeated part (`p / gcd(p, p')`). */
function parameterFactors(p: ExPoly): Factor[] | null {
  if (degPoly(p) <= 2) return [{ factor: [...p], power: 1 }];
  const g = gcdPolyEx(p, diffPolyEx(p));
  if (degPoly(g) < 1) return null;
  const free = divPolyEx(p, g).quotient;
  const power = degPoly(p) / degPoly(free);
  return degPoly(free) <= 2 && Number.isInteger(power) ? [{ factor: free, power }] : null;
}

function gcdPolyEx(a: ExPoly, b: ExPoly): Ex[] {
  let r0 = trimExPoly(a);
  let r1 = trimExPoly(b);
  while (r1.length > 0) [r0, r1] = [r1, divPolyEx(r0, r1).remainder];
  return r0;
}

/** Denominators with irreducible factors of degree 3 or more: the residue formula with numeric roots. */
function numericRoots(numer: Ex[], denom: Ex[], x: string): Ex | null {
  const f = exDiv(exFromCoeffs(numer, x), exFromCoeffs(denom, x));
  if (exSymbols(f).some((s) => s !== x) || [...numer, ...denom].some((c) => c.k !== 'num')) {
    return null;
  }
  const text = integrateRationalFunction(exText(f), x);
  return text === null ? null : exParse(text, 'symbolicIntegral');
}

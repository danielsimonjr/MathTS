/**
 * The form `a + b*i` of a complex expression (`rectangular`).
 *
 * @packageDocumentation
 */

import {
  type Sx,
  SX_HALF,
  SX_I,
  SX_ONE,
  SX_PI,
  SX_ZERO,
  sxAdd,
  sxCall,
  sxDiv,
  sxFreeSymbols,
  sxHas,
  sxInteger,
  sxIsZeroNum,
  sxMul,
  sxNeg,
  sxNum,
  sxPow,
  sxSub,
} from '../exact-expression/sx.js';
import { sxSimplify } from '../exact-expression/sx-rational.js';
import { evaluateSx, printSx, sxIsZero } from '../exact-expression/sx-text.js';
import { readEntry } from '../symbolic-matrix/exact-rows.js';
import type { SymInput } from '../symbolic-toolbox/sym-core.js';

/** The real and the imaginary part. */
type Parts = readonly [Sx, Sx];

const REAL_ONE: Parts = [SX_ONE, SX_ZERO];
const TWO = /* @__PURE__ */ sxNum(2);

const isReal = (z: Parts): boolean => sxIsZeroNum(z[1]);
const product = ([a, b]: Parts, [c, d]: Parts): Parts => [
  sxSub(sxMul(a, c), sxMul(b, d)),
  sxAdd(sxMul(a, d), sxMul(b, c)),
];
const size2 = ([a, b]: Parts): Sx => sxSimplify(sxAdd(sxPow(a, TWO), sxPow(b, TWO)));

function quotient(z: Parts, w: Parts): Parts {
  if (isReal(w)) return [sxDiv(z[0], w[0]), sxDiv(z[1], w[0])];
  const s = size2(w);
  const [re, im] = product(z, [w[0], sxNeg(w[1])]);
  return [sxDiv(re, s), sxDiv(im, s)];
}

/** Whether an expression is a negative number. */
function isNegative(e: Sx): boolean {
  return sxFreeSymbols(e).size === 0 && evaluateSx(e).re < 0;
}

/** The angle of a number, as a rational multiple of `pi` when it is one with a small denominator. */
function angle([a, b]: Parts): Sx {
  if (sxIsZeroNum(b)) return isNegative(a) ? SX_PI : SX_ZERO;
  if (sxFreeSymbols(a).size === 0 && sxFreeSymbols(b).size === 0) {
    const t = Math.atan2(evaluateSx(b).re, evaluateSx(a).re) / Math.PI;
    for (const d of [1, 2, 3, 4, 5, 6, 8, 10, 12, 24]) {
      const n = Math.round(t * d);
      if (Math.abs(t * d - n) > 1e-9) continue;
      const at = sxMul(sxNum(n, d), SX_PI);
      if (sxIsZero(sxSub(sxMul(b, sxCall('cos', at)), sxMul(a, sxCall('sin', at))))) return at;
    }
  }
  return sxCall('atan2', b, a);
}

const exponential = ([a, b]: Parts): Parts => {
  const r = sxCall('exp', a);
  return isReal([a, b]) ? [r, SX_ZERO] : [sxMul(r, sxCall('cos', b)), sxMul(r, sxCall('sin', b))];
};
const logarithm = (z: Parts): Parts =>
  isReal(z)
    ? isNegative(z[0])
      ? [sxCall('log', sxNeg(z[0])), SX_PI]
      : [sxCall('log', z[0]), SX_ZERO]
    : [sxMul(SX_HALF, sxCall('log', size2(z))), angle(z)];

function sine([a, b]: Parts): Parts {
  return [sxMul(sxCall('sin', a), sxCall('cosh', b)), sxMul(sxCall('cos', a), sxCall('sinh', b))];
}
function cosine([a, b]: Parts): Parts {
  return [
    sxMul(sxCall('cos', a), sxCall('cosh', b)),
    sxNeg(sxMul(sxCall('sin', a), sxCall('sinh', b))),
  ];
}
/** `i*z` and `-i*z`. */
const turn = ([a, b]: Parts): Parts => [sxNeg(b), a];
const back = ([a, b]: Parts): Parts => [b, sxNeg(a)];
const sineH = (z: Parts): Parts => back(sine(turn(z)));
const cosineH = (z: Parts): Parts => cosine(turn(z));

/** `tan(a + b*i) = (sin(2a) + i*sinh(2b))/(cos(2a) + cosh(2b))`. */
function tangent([a, b]: Parts): Parts {
  const [u, v] = [sxMul(TWO, a), sxMul(TWO, b)];
  const d = sxAdd(sxCall('cos', u), sxCall('cosh', v));
  return [sxDiv(sxCall('sin', u), d), sxDiv(sxCall('sinh', v), d)];
}
const tangentH = (z: Parts): Parts => back(tangent(turn(z)));

const FUNCTIONS: Readonly<Record<string, (z: Parts) => Parts>> = {
  exp: exponential,
  log: logarithm,
  sin: sine,
  cos: cosine,
  tan: tangent,
  sec: (z) => quotient(REAL_ONE, cosine(z)),
  csc: (z) => quotient(REAL_ONE, sine(z)),
  cot: (z) => quotient(REAL_ONE, tangent(z)),
  sinh: sineH,
  cosh: cosineH,
  tanh: tangentH,
  sech: (z) => quotient(REAL_ONE, cosineH(z)),
  csch: (z) => quotient(REAL_ONE, sineH(z)),
  coth: (z) => quotient(REAL_ONE, tangentH(z)),
  conj: ([a, b]) => [a, sxNeg(b)],
  re: ([a]) => [a, SX_ZERO],
  im: ([, b]) => [b, SX_ZERO],
  arg: (z) => [angle(z), SX_ZERO],
  abs: (z) => [sxPow(size2(z), SX_HALF), SX_ZERO],
};

function power(z: Parts, e: Sx): Parts {
  const w = split(e);
  const n = sxInteger(e);
  if (n !== null && Math.abs(n) <= 64) {
    let out: Parts = REAL_ONE;
    for (let k = 0; k < Math.abs(n); k++) {
      out = product(out, z);
      out = [sxSimplify(out[0]), sxSimplify(out[1])];
    }
    return n < 0 ? quotient(REAL_ONE, out) : out;
  }
  if (isReal(z) && isReal(w) && !isNegative(z[0])) return [sxPow(z[0], w[0]), SX_ZERO];
  // z^w = exp(w*log(z)) with log(z) = log(r) + i*t.
  const t = angle(z);
  if (isReal(w)) {
    const r = isReal(z) ? sxPow(sxNeg(z[0]), e) : sxPow(size2(z), sxMul(SX_HALF, e));
    const turnBy = sxSimplify(sxMul(e, t));
    return [sxMul(r, sxCall('cos', turnBy)), sxMul(r, sxCall('sin', turnBy))];
  }
  return exponential(product(w, logarithm(z)));
}

function split(e: Sx): Parts {
  if (e.kind === 'sym') return e.name === 'i' ? [SX_ZERO, SX_ONE] : [e, SX_ZERO];
  // A power or a logarithm of a negative number has no i in its text.
  if (e.kind === 'num') return [e, SX_ZERO];
  if (e.kind === 'add') {
    const parts = e.terms.map(split);
    return [sxAdd(...parts.map((p) => p[0])), sxAdd(...parts.map((p) => p[1]))];
  }
  if (e.kind === 'mul') return e.factors.map(split).reduce(product, REAL_ONE);
  if (e.kind === 'pow') return power(split(e.base), e.exp);
  const args = e.args.map(split);
  if (e.fn !== 'log' && args.every(isReal))
    return [sxCall(e.fn, ...args.map((a) => a[0])), SX_ZERO];
  if (args.length === 1 && Object.hasOwn(FUNCTIONS, e.fn)) return FUNCTIONS[e.fn](args[0]);
  throw new RangeError(`rectangular: no rule for ${e.fn} of a complex argument`);
}

/**
 * Write a complex expression as `a + b*i` with real `a` and `b` (Mathcad `rectangular`).
 *
 * Symbols stand for real numbers, and for positive numbers under a root or a logarithm. Roots, powers
 * and logarithms have their principal value.
 *
 * @throws RangeError for a function of a complex argument that has no rule here
 *
 * @example
 * rectangular('exp(2 + i*pi/4)') // => 'sqrt(2)*exp(2)*i/2 + sqrt(2)*exp(2)/2'
 * rectangular('1/(x + i*y)')     // => 'x/(x^2 + y^2) - i*y/(x^2 + y^2)'
 * rectangular('(-8)^(1/3)')      // => '1 + sqrt(3)*i'
 */
export function rectangular(expr: SymInput): string {
  const e = readEntry(expr, 'rectangular', 'expression');
  const [a, b] = split(e).map(sxSimplify);
  if (sxHas(a, 'i') || sxHas(b, 'i')) throw new RangeError('rectangular: a part is not real');
  return printSx(sxAdd(a, sxMul(b, SX_I)));
}

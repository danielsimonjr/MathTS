import { Complex } from '@danielsimonjr/mathts-core';
import { euclidSnap } from '@danielsimonjr/mathts-arithmetic/internal';
import { casFactorial as factorial, formatCoeff, evalAt, compileAt } from './helpers.js';
import { unwrapParens } from './calculus.js';
import { parse } from '../../../../functions/src/support/evaluate.js';
import {
  type AstNode,
  containsSymbol,
  constantValue,
  operatorName,
  callName,
  parseTree,
} from './syntax-tree.js';
import { NoClosedFormError } from './no-closed-form.js';
import { readPolynomial, sturmRoots, polishRoot } from './solver.js';
import { type ParsedNode as MathNode } from './helpers.js';
import { ilaplace, LaplaceTransform } from '../integral-transforms/laplace-transforms.js';
import { ztrans } from '../symbolic-sums/sequence-transforms.js';

/** Double-precision numeric value used by the CAS. */
type f64 = number;

/**
 * The answer of the general transform engine, or null. The engine reads variable names that are
 * identifiers only.
 */
function engineResult(names: readonly string[], run: () => string): string | null {
  if (!names.every((name) => /^[A-Za-z_]\w*$/.test(name))) return null;
  try {
    return run();
  } catch {
    // The caller reports the failure with its own error.
    return null;
  }
}

// =============================================================================
// TRANSFORMS (4 functions)
// =============================================================================

/**
 * Laplace transform lookup table.
 * Maps time-domain patterns to s-domain expressions.
 */
interface LaplaceEntry {
  pattern: RegExp;
  transform: (match: RegExpMatchArray, t: string, s: string) => string;
}

const laplaceTable: LaplaceEntry[] = [
  // 1 -> 1/s
  {
    pattern: /^1$/,
    transform: (_m, _t, s) => `1/${s}`,
  },
  // t -> 1/s^2
  {
    pattern: /^__VAR__$/,
    transform: (_m, _t, s) => `1/${s}^2`,
  },
  // t^n -> n!/s^(n+1)
  {
    pattern: /^__VAR__\^(\d+)$/,
    transform: (m, _t, s) => {
      const n = parseInt(m[1]);
      return `${factorial(n)}/${s}^${n + 1}`;
    },
  },
  // exp(-a*t) or exp(a*t)
  {
    pattern: /^exp\((-?[\d.]+)\*__VAR__\)$/,
    transform: (m, _t, s) => {
      const a = parseFloat(m[1]);
      return `1/(${s} - ${formatCoeff(a)})`;
    },
  },
  // sin(a*t)
  {
    pattern: /^sin\(([\d.]+)\*__VAR__\)$/,
    transform: (m, _t, s) => {
      const a = parseFloat(m[1]);
      return `${formatCoeff(a)}/(${s}^2 + ${formatCoeff(a * a)})`;
    },
  },
  // cos(a*t)
  {
    pattern: /^cos\(([\d.]+)\*__VAR__\)$/,
    transform: (m, _t, s) => {
      const a = parseFloat(m[1]);
      return `${s}/(${s}^2 + ${formatCoeff(a * a)})`;
    },
  },
  // sin(t)
  {
    pattern: /^sin\(__VAR__\)$/,
    transform: (_m, _t, s) => `1/(${s}^2 + 1)`,
  },
  // cos(t)
  {
    pattern: /^cos\(__VAR__\)$/,
    transform: (_m, _t, s) => `${s}/(${s}^2 + 1)`,
  },
  // exp(t) or exp(-t)
  {
    pattern: /^exp\(__VAR__\)$/,
    transform: (_m, _t, s) => `1/(${s} - 1)`,
  },
  {
    pattern: /^exp\(-__VAR__\)$/,
    transform: (_m, _t, s) => `1/(${s} + 1)`,
  },
];

type TransformTableEntry = {
  pattern: RegExp;
  transform: (match: RegExpMatchArray, a: string, b: string) => string;
};

/**
 * Walk a transform lookup table: substitute {@code patternVar} into each
 * anchored pattern and return the first matching transform result.
 */
function firstTransformHit(
  trimmed: string,
  patternVar: string,
  table: TransformTableEntry[],
  argA: string,
  argB: string
): string | undefined {
  const escapedVar = patternVar.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  for (const entry of table) {
    const patternStr = entry.pattern.source.replace(/__VAR__/g, escapedVar);
    const regex = new RegExp(`^${patternStr}$`);
    const match = trimmed.match(regex);
    if (match) {
      return entry.transform(match, argA, argB);
    }
  }
  return undefined;
}

/** One term `c * t^n * exp(alpha*t) * [sin|cos](b*t)` of a time-domain sum. */
interface LaplaceTerm {
  c: f64;
  n: number;
  alpha: f64;
  trig: { fn: 'sin' | 'cos'; b: f64 } | null;
}

/** The highest power of `t` that {@link laplace} reads in one term (its factorial stays finite). */
const LAPLACE_MAX_POWER = 170;

/** `u = a*t + q`: the slope and the offset of the text `u` as a linear function of `t`, or null. */
function linearIn(u: string, t: string): { a: f64; q: f64 } | null {
  try {
    const q = evalAt(u, t, 0);
    const a = evalAt(u, t, 1) - q;
    const scale = Math.max(1, Math.abs(a), Math.abs(q));
    for (const x of [2, 5]) {
      if (!(Math.abs(evalAt(u, t, x) - q - x * a) <= 1e-9 * scale)) return null;
    }
    return Number.isFinite(a) && Number.isFinite(q) ? { a, q } : null;
  } catch {
    return null;
  }
}

/** Multiply `term` by the factor in `node`; false when the factor is outside the supported forms. */
function readLaplaceFactor(node: AstNode, t: string, term: LaplaceTerm): boolean {
  if (!containsSymbol(node, t)) {
    const v = constantValue(node);
    if (v === null) return false;
    term.c *= v;
    return true;
  }
  if (node.type === 'ParenthesisNode') {
    return node.content !== undefined && readLaplaceFactor(node.content, t, term);
  }
  if (node.type === 'SymbolNode') {
    term.n += 1; // the node holds `t`, and no other symbol (see the test above)
    return true;
  }
  const op = operatorName(node);
  const args = node.args ?? [];
  if (op === 'multiply' && args.length === 2) {
    return readLaplaceFactor(args[0], t, term) && readLaplaceFactor(args[1], t, term);
  }
  if (op === 'divide' && args.length === 2 && !containsSymbol(args[1], t)) {
    const divisor = constantValue(args[1]);
    if (divisor === null || divisor === 0) return false;
    term.c /= divisor;
    return readLaplaceFactor(args[0], t, term);
  }
  if ((op === 'unaryMinus' || op === 'unaryPlus') && args.length === 1) {
    if (op === 'unaryMinus') term.c = -term.c;
    return readLaplaceFactor(args[0], t, term);
  }
  if (op === 'pow' && args.length === 2 && !containsSymbol(args[1], t)) {
    const base = unwrapParens(args[0]);
    const e = constantValue(args[1]);
    if (base.type !== 'SymbolNode' || base.name !== t || e === null) return false;
    if (!Number.isInteger(e) || e < 0) return false;
    term.n += e;
    return true;
  }
  const name = callName(node);
  if (name !== null && node.args?.length === 1) {
    const lin = linearIn(node.args[0].toString(), t);
    if (lin === null) return false;
    if (name === 'exp') {
      term.alpha += lin.a;
      term.c *= Math.exp(lin.q);
      return true;
    }
    if ((name === 'sin' || name === 'cos') && term.trig === null && lin.q === 0 && lin.a !== 0) {
      if (name === 'sin' && lin.a < 0) term.c = -term.c;
      term.trig = { fn: name, b: Math.abs(lin.a) };
      return true;
    }
  }
  return false;
}

/** Split `node` over `+` and `-` into terms (with the sign) and read each; false on any miss. */
function readLaplaceTerms(node: AstNode, t: string, sign: number, out: LaplaceTerm[]): boolean {
  if (node.type === 'ParenthesisNode') {
    return node.content !== undefined && readLaplaceTerms(node.content, t, sign, out);
  }
  const op = operatorName(node);
  const args = node.args ?? [];
  if (op === 'add' && args.length === 2) {
    return readLaplaceTerms(args[0], t, sign, out) && readLaplaceTerms(args[1], t, sign, out);
  }
  if (op === 'subtract' && args.length === 2) {
    return readLaplaceTerms(args[0], t, sign, out) && readLaplaceTerms(args[1], t, -sign, out);
  }
  if (op === 'unaryMinus' && args.length === 1) {
    return readLaplaceTerms(args[0], t, -sign, out);
  }
  const term: LaplaceTerm = { c: sign, n: 0, alpha: 0, trig: null };
  if (!readLaplaceFactor(node, t, term) || term.n > LAPLACE_MAX_POWER) return false;
  out.push(term);
  return true;
}

/**
 * The text of the Laplace transform of one term, or `''` for a zero term, or null when the term
 * has no rule. With `a = alpha`: `c*n!/(s - a)^(n+1)`, `c*b/((s - a)^2 + b^2)` for `sin(b*t)` and
 * `c*(s - a)/((s - a)^2 + b^2)` for `cos(b*t)`; a power of `t` with a `sin` or `cos` has no rule.
 */
function laplaceTermText(term: LaplaceTerm, s: string): string | null {
  const shift =
    term.alpha === 0
      ? s
      : term.alpha < 0
        ? `(${s} + ${formatPrecise(-term.alpha)})`
        : `(${s} - ${formatPrecise(term.alpha)})`;
  if (term.trig === null) {
    const coeff = formatPrecise(term.c * factorial(term.n));
    if (coeff === '0') return '';
    return `${coeff}/${term.n === 0 ? shift : `${shift}^${term.n + 1}`}`;
  }
  if (term.n !== 0) return null;
  const { fn, b } = term.trig;
  const den = `(${term.alpha === 0 ? `${s}^2` : `${shift}^2`} + ${formatPrecise(b * b)})`;
  if (fn === 'sin') {
    const coeff = formatPrecise(term.c * b);
    return coeff === '0' ? '' : `${coeff}/${den}`;
  }
  const coeff = formatPrecise(term.c);
  if (coeff === '0') return '';
  return `${coeff === '1' ? '' : coeff === '-1' ? '-' : `${coeff}*`}${shift}/${den}`;
}

/** Join the texts of the terms of a sum: skip the empty ones, and write `+ -` as `-`. */
function joinTerms(texts: string[]): string {
  const kept = texts.filter((text) => text !== '');
  return kept.length === 0 ? '0' : kept.join(' + ').replace(/\+ -/g, '- ');
}

/**
 * The Laplace transform of a sum of terms `c * t^n * exp(alpha*t) * [sin|cos](b*t)`, by linearity,
 * the shift theorem and `L{t^n} = n!/s^(n+1)`. Null when any term is outside these forms.
 */
function laplaceOfTerms(trimmed: string, t: string, s: string): string | null {
  const tree = parseTree(trimmed);
  if (tree === null) return null;
  const terms: LaplaceTerm[] = [];
  if (!readLaplaceTerms(tree, t, 1, terms)) return null;
  const texts: string[] = [];
  for (const term of terms) {
    const text = laplaceTermText(term, s);
    if (text === null) return null;
    texts.push(text);
  }
  return joinTerms(texts);
}

/**
 * Compute the Laplace transform of an expression.
 *
 * A table gives the common single forms (constants, `t^n`, `exp(a*t)`, `sin(a*t)`, `cos(a*t)`) in
 * a fixed text. Any other sum of terms `c * t^n * exp(alpha*t)`, `c * exp(alpha*t) * sin(b*t)` and
 * `c * exp(alpha*t) * cos(b*t)` has its transform by linearity and the shift theorem (`n` an integer
 * of 0 or more; `n` must be 0 for `sin` and `cos`). Any other input goes to the rules of
 * `LaplaceTransform`. An input that they do not cover, such as `1/t`, throws a
 * {@link NoClosedFormError}.
 *
 * @param expr - Time-domain expression string
 * @param t - Time variable name
 * @param s - Frequency variable name
 * @returns Laplace transform as an expression string
 * @throws NoClosedFormError When the input is outside these forms
 *
 * @example
 * laplace('1', 't', 's')           // => '1/s'
 * laplace('t^2', 't', 's')         // => '2/s^3'
 * laplace('sin(t)', 't', 's')      // => '1/(s^2 + 1)'
 * laplace('exp(-t)', 't', 's')     // => '1/(s + 1)'
 * laplace('t*exp(-t)', 't', 's')   // => '1/(s + 1)^2'
 * laplace('exp(-2*t)*sin(3*t)', 't', 's') // => '3/((s + 2)^2 + 9)'
 */
export function laplace(expr: string, t: string, s: string): string {
  const trimmed = expr.trim();

  const hit = firstTransformHit(trimmed, t, laplaceTable, t, s);
  if (hit !== undefined) {
    return hit;
  }

  // Constant (no t variable)
  if (!trimmed.includes(t)) {
    return `${trimmed}/${s}`;
  }

  const text =
    laplaceOfTerms(trimmed, t, s) ?? engineResult([t, s], () => LaplaceTransform(trimmed, t, s));
  if (text === null) throw new NoClosedFormError(`laplace: no closed form for ${trimmed}`);
  return text;
}

/**
 * Inverse Laplace transform lookup table.
 */
interface InverseLaplaceEntry {
  pattern: RegExp;
  transform: (match: RegExpMatchArray, s: string, t: string) => string;
}

const inverseLaplaceTable: InverseLaplaceEntry[] = [
  // 1/s -> 1
  {
    pattern: /^1\/__VAR__$/,
    transform: (_m, _s, _t) => '1',
  },
  // 1/s^2 -> t
  {
    pattern: /^1\/__VAR__\^2$/,
    transform: (_m, _s, t) => t,
  },
  // 1/s^n -> t^(n-1)/(n-1)!
  {
    pattern: /^1\/__VAR__\^(\d+)$/,
    transform: (m, _s, t) => {
      const n = parseInt(m[1]);
      return `${t}^${n - 1}/${factorial(n - 1)}`;
    },
  },
  // 1/(s + a) -> exp(-a*t)
  {
    pattern: /^1\/\(__VAR__ \+ ([\d.]+)\)$/,
    transform: (m, _s, t) => `exp(-${m[1]}*${t})`,
  },
  // 1/(s - a) -> exp(a*t)
  {
    pattern: /^1\/\(__VAR__ - ([\d.]+)\)$/,
    transform: (m, _s, t) => `exp(${m[1]}*${t})`,
  },
  // s/(s^2 + a) -> cos(sqrt(a)*t)
  {
    pattern: /^__VAR__\/\(__VAR__\^2 \+ ([\d.]+)\)$/,
    transform: (m, _s, t) => {
      const a = parseFloat(m[1]);
      const w = Math.sqrt(a);
      return `cos(${formatCoeff(w)}*${t})`;
    },
  },
  // a/(s^2 + a^2) form -> sin(w*t) where a = w
  {
    pattern: /^([\d.]+)\/\(__VAR__\^2 \+ ([\d.]+)\)$/,
    transform: (m, _s, t) => {
      const num = parseFloat(m[1]);
      const den = parseFloat(m[2]);
      const w = Math.sqrt(den);
      // If num == w, this is sin(w*t)
      if (Math.abs(num - w) < 1e-10) {
        return `sin(${formatCoeff(w)}*${t})`;
      }
      return `${formatCoeff(num / w)}*sin(${formatCoeff(w)}*${t})`;
    },
  },
];

/** The highest degree of the denominator that {@link inverseLaplace} inverts as a rational function. */
const INVERSE_LAPLACE_MAX_DEGREE = 4;

/**
 * A number as text with 15 significant digits (an integer without a decimal point), `'0'` for a
 * value that is rounding noise. {@link formatCoeff} keeps 10 digits, which is too few for a pole or
 * a frequency inside `exp(...)` and `cos(...)`: an error of 1e-10 in the argument shows at once.
 */
function formatPrecise(c: f64): string {
  if (Math.abs(c) < 1e-12) return '0';
  if (Math.abs(c - Math.round(c)) <= 1e-13 * Math.max(1, Math.abs(c))) return String(Math.round(c));
  return String(Number(c.toPrecision(15)));
}

/** Divide the dense ascending polynomial `p` by `(s - r)`: the quotient and the remainder `p(r)`. */
function divideByRoot(p: readonly f64[], r: f64): { quotient: f64[]; remainder: f64 } {
  const quotient: f64[] = new Array(Math.max(p.length - 1, 0));
  let carry = 0;
  for (let i = p.length - 1; i >= 1; i--) {
    carry = p[i] + carry * r;
    quotient[i - 1] = carry;
  }
  return { quotient, remainder: p[0] + carry * r };
}

/** The first `count` Taylor coefficients `p^(j)(r)/j!` of the dense ascending polynomial `p`. */
function taylorAt(p: readonly f64[], r: f64, count: number): f64[] {
  const out: f64[] = [];
  let rest: f64[] = [...p];
  for (let j = 0; j < count; j++) {
    if (rest.length === 0) {
      out.push(0);
      continue;
    }
    const { quotient, remainder } = divideByRoot(rest, r);
    out.push(remainder);
    rest = quotient;
  }
  return out;
}

/** `sum |p_i| |r|^i`: the size of the terms that Horner's rule adds for `p(r)`. */
function termMagnitude(p: readonly f64[], r: f64): f64 {
  let total = 0;
  for (let i = p.length - 1; i >= 0; i--) total = total * Math.abs(r) + Math.abs(p[i]);
  return total;
}

/** The value of the dense ascending polynomial `p` at the complex point `re + im*i`. */
function complexHorner(p: readonly f64[], re: f64, im: f64): [f64, f64] {
  let vr = 0;
  let vi = 0;
  for (let i = p.length - 1; i >= 0; i--) {
    const nextRe = vr * re - vi * im + p[i];
    vi = vr * im + vi * re;
    vr = nextRe;
  }
  return [vr, vi];
}

/** The dense ascending coefficients of `node` as a polynomial in `s`, or null. */
function densePolynomialIn(node: AstNode, s: string): f64[] | null {
  try {
    return readPolynomial(node.toString(), s);
  } catch {
    return null;
  }
}

/** A coefficient times a product of factors, as text; `''` when the coefficient is noise. */
function productText(c: f64, factors: string[]): string {
  const coeff = formatPrecise(c);
  if (coeff === '0') return '';
  if (factors.length === 0) return coeff;
  const product = factors.join('*');
  return coeff === '1' ? product : coeff === '-1' ? `-${product}` : `${coeff}*${product}`;
}

/** One term `coef/(s - pole)^k` of a partial fraction. */
interface PoleTerm {
  pole: f64;
  k: number;
  coef: f64;
}

/**
 * The inverse Laplace transform of `sign * N(s)/D(s)`, for polynomials `N` and `D` in `s` with
 * `deg N < deg D <= 4`, as the text of a function of `t`; null when the fraction is outside that
 * form (see {@link inverseLaplace}).
 *
 * `D` splits into its real roots with their multiplicities and at most one conjugate pair of simple
 * complex roots. A real root `r` of multiplicity `m` gives `sum_k A_k t^(k-1)/(k-1)! e^(r t)`,
 * where `A_k` is the `(m - k)`-th Taylor coefficient at `r` of `N/Q` and `Q = D/(s - r)^m` (dense
 * polynomial arithmetic, no sampling). A simple pair `a +- b*i` with residue `R` at `a + b*i` gives
 * `2 e^(a t) (Re R cos(b t) - Im R sin(b t))`. The partial fractions are checked against `N/D`
 * at three points, so a multiplicity that the root finder got wrong gives null, never a wrong text.
 */
/** True when `node` is `N/D` with `N` and `D` polynomials in `s` (finite real coefficients). */
function isPolynomialQuotient(node: AstNode, s: string): boolean {
  const root = unwrapParens(node);
  if (operatorName(root) !== 'divide' || root.args?.length !== 2) return false;
  return densePolynomialIn(root.args[0], s) !== null && densePolynomialIn(root.args[1], s) !== null;
}

/** Two real poles closer than this fraction of max(1, |pole|) are too close to separate. */
const INVERSE_LAPLACE_ROOT_SEPARATION = 1e-6;

/**
 * The distinct real roots of the polynomial `coefficients` (constant first), or null when the
 * Sturm sequence fails or two roots are closer than {@link INVERSE_LAPLACE_ROOT_SEPARATION}.
 */
function separatedRealRoots(coefficients: f64[]): f64[] | null {
  let distinct: f64[];
  try {
    distinct = sturmRoots(coefficients);
  } catch {
    return null;
  }
  const sorted = [...distinct].sort((a, b) => a - b);
  for (let i = 1; i < sorted.length; i++) {
    const size = Math.max(Math.abs(sorted[i]), Math.abs(sorted[i - 1]), 1);
    if (sorted[i] - sorted[i - 1] <= INVERSE_LAPLACE_ROOT_SEPARATION * size) return null;
  }
  return distinct;
}

/**
 * True when `node` is a quotient of two polynomials in `s` whose denominator has two real poles
 * too close to separate. The sampled table of {@link inverseLaplaceTransform} cannot see such a
 * pair: at its sample points `1/(s^2-1e-14)` equals `1/s^2` to 15 digits.
 */
export function hasInseparablePoles(node: AstNode, s: string): boolean {
  if (!isPolynomialQuotient(node, s)) return false;
  const denominator = densePolynomialIn(unwrapParens(node).args![1], s);
  return denominator !== null && denominator.length > 2 && separatedRealRoots(denominator) === null;
}

function inverseLaplaceRational(node: AstNode, s: string, t: string, sign: number): string | null {
  const root = unwrapParens(node);
  if (operatorName(root) !== 'divide' || root.args?.length !== 2) return null;
  const numerator = densePolynomialIn(root.args[0], s);
  const denominator = densePolynomialIn(root.args[1], s);
  if (numerator === null || denominator === null) return null;
  const degree = denominator.length - 1;
  if (degree < 1 || degree > INVERSE_LAPLACE_MAX_DEGREE || numerator.length - 1 >= degree) {
    return null;
  }
  if (numerator.every((c) => c === 0)) return '0';
  const lead = denominator[degree];
  const D = denominator.map((c) => c / lead);
  const N = numerator.map((c) => (sign * c) / lead);

  // The real roots that the Sturm sequence separates, each with its multiplicity. Two of them
  // closer than INVERSE_LAPLACE_ROOT_SEPARATION (relative to their size) are past the accuracy of
  // the multiplicity test, so the transform keeps its marker: merging them read the two poles
  // +-1e-7 of 1/(s^2-1e-14) as one.
  const distinct = separatedRealRoots(denominator);
  if (distinct === null) return null;
  let probe: f64[] = [...D];
  const real: Array<{ r: f64; m: number }> = [];
  for (const found of distinct) {
    let m = 0;
    for (;;) {
      const { quotient, remainder } = divideByRoot(probe, found);
      if (probe.length < 2 || !(Math.abs(remainder) <= 1e-9 * termMagnitude(probe, found))) break;
      probe = quotient;
      m++;
    }
    if (m === 0) return null;
    // A root of multiplicity m is only good to about eps^(1/m) in D, but it is a simple root of the
    // (m-1)-th derivative of D: polish it there.
    let flat: f64[] = D;
    for (let i = 1; i < m; i++) flat = flat.slice(1).map((c, j) => c * (j + 1));
    real.push({ r: m === 1 ? found : polishRoot(flat, found), m });
  }
  let rest: f64[] = [...D];
  for (const { r, m } of real) {
    for (let i = 0; i < m; i++) rest = divideByRoot(rest, r).quotient;
  }
  // What is left after the real roots: a constant, or one quadratic with a negative discriminant.
  let pair: { re: f64; im: f64 } | null = null;
  if (rest.length === 3) {
    const discriminant = rest[1] * rest[1] - 4 * rest[2] * rest[0];
    if (!(discriminant < -1e-12 * (rest[1] * rest[1] + Math.abs(4 * rest[2] * rest[0]))))
      return null;
    pair = { re: -rest[1] / (2 * rest[2]), im: Math.sqrt(-discriminant) / (2 * rest[2]) };
  } else if (rest.length !== 1) {
    return null;
  }

  // Partial fractions.
  const terms: PoleTerm[] = [];
  for (const { r, m } of real) {
    let Q: f64[] = [...D];
    for (let i = 0; i < m; i++) Q = divideByRoot(Q, r).quotient;
    const nT = taylorAt(N, r, m);
    const qT = taylorAt(Q, r, m);
    if (!(Math.abs(qT[0]) > 1e-12 * termMagnitude(Q, r))) return null;
    const g: f64[] = [];
    for (let j = 0; j < m; j++) {
      let acc = nT[j];
      for (let i = 1; i <= j; i++) acc -= qT[i] * g[j - i];
      g.push(acc / qT[0]);
    }
    for (let k = 1; k <= m; k++) terms.push({ pole: r, k, coef: g[m - k] });
  }
  let residue: [f64, f64] | null = null;
  if (pair !== null) {
    const slope = D.slice(1).map((c, i) => c * (i + 1));
    const [nr, ni] = complexHorner(N, pair.re, pair.im);
    const [dr, di] = complexHorner(slope, pair.re, pair.im);
    if (!(dr * dr + di * di > 0)) return null;
    const q = new Complex(nr, ni).divide(new Complex(dr, di));
    residue = [q.re, q.im];
  }

  // Check: the partial fractions must equal N/D at three real points to the right of every pole.
  const rightmost = Math.max(pair?.re ?? -Infinity, ...real.map((p) => p.r));
  for (const offset of [1.5, 2.5, 4.1]) {
    const x = rightmost + offset;
    const want = polynomialValue(N, x) / polynomialValue(D, x);
    let got = 0;
    let size = Math.abs(want);
    for (const { pole, k, coef } of terms) {
      const term = coef / (x - pole) ** k;
      got += term;
      size += Math.abs(term);
    }
    if (pair !== null && residue !== null) {
      const dx = x - pair.re;
      const term = (2 * (residue[0] * dx - residue[1] * pair.im)) / (dx * dx + pair.im * pair.im);
      got += term;
      size += Math.abs(term);
    }
    if (!(Math.abs(got - want) <= 1e-8 * size)) return null;
  }

  // The time-domain text.
  const texts: string[] = [];
  for (const { pole, k, coef } of terms) {
    const factors: string[] = [];
    if (k === 2) factors.push(t);
    else if (k > 2) factors.push(`${t}^${k - 1}`);
    if (pole !== 0) factors.push(`exp(${formatPrecise(pole)}*${t})`);
    texts.push(productText(coef / factorial(k - 1), factors));
  }
  if (pair !== null && residue !== null) {
    const grow = pair.re === 0 ? [] : [`exp(${formatPrecise(pair.re)}*${t})`];
    const angle = formatPrecise(pair.im);
    texts.push(productText(2 * residue[0], [...grow, `cos(${angle}*${t})`]));
    texts.push(productText(-2 * residue[1], [...grow, `sin(${angle}*${t})`]));
  }
  return joinTerms(texts);
}

/** The value of the dense ascending polynomial `p` at `x`. */
function polynomialValue(p: readonly f64[], x: f64): f64 {
  let v = 0;
  for (let i = p.length - 1; i >= 0; i--) v = v * x + p[i];
  return v;
}

/** Split `node` over `+` and `-`, and invert each fraction; false when one is outside the form. */
function inverseLaplaceSum(
  node: AstNode,
  s: string,
  t: string,
  sign: number,
  out: string[]
): boolean {
  if (node.type === 'ParenthesisNode') {
    return node.content !== undefined && inverseLaplaceSum(node.content, s, t, sign, out);
  }
  const op = operatorName(node);
  const args = node.args ?? [];
  if (op === 'add' && args.length === 2) {
    return (
      inverseLaplaceSum(args[0], s, t, sign, out) && inverseLaplaceSum(args[1], s, t, sign, out)
    );
  }
  if (op === 'subtract' && args.length === 2) {
    return (
      inverseLaplaceSum(args[0], s, t, sign, out) && inverseLaplaceSum(args[1], s, t, -sign, out)
    );
  }
  if (op === 'unaryMinus' && args.length === 1) return inverseLaplaceSum(args[0], s, t, -sign, out);
  const text = inverseLaplaceRational(node, s, t, sign);
  if (text === null) return false;
  out.push(text);
  return true;
}

/**
 * Compute the inverse Laplace transform of an expression.
 *
 * Three steps, in this order. (1) A table gives the common fractions in a fixed text (`1/s`,
 * `1/(s + a)`, `1/(s - a)`, `s/(s^2 + a)`, ...), written with the spacing shown. (2) A sum of
 * fractions `N(s)/D(s)` with polynomials `N` and `D` of `deg N < deg D <= 4` is inverted by partial
 * fractions: `D` may have any real roots, repeated ones included, and one simple pair of complex
 * roots (`1/(s+1)^2` gives `t*exp(-1*t)`, `1/(s^2 + 2*s + 5)` gives `0.5*exp(-1*t)*sin(2*t)`). A
 * repeated complex pair (`1/(s^2+1)^2`) is outside this step. (3) The exact rules of `ilaplace`.
 * (4) The lookup table of {@link inverseLaplaceTransform} gives the other forms it knows. Any
 * other input throws a {@link NoClosedFormError}.
 *
 * @param expr - Frequency-domain expression string
 * @param s - Frequency variable name
 * @param t - Time variable name
 * @returns Inverse Laplace transform as an expression string
 * @throws NoClosedFormError When no step gives a closed form
 *
 * @example
 * inverseLaplace('1/s', 's', 't')         // => '1'
 * inverseLaplace('1/(s + 1)', 's', 't')   // => 'exp(-1*t)'
 * inverseLaplace('1/(s+1)^2', 's', 't')   // => 't*exp(-1*t)'
 */
export function inverseLaplace(expr: string, s: string, t: string): string {
  const trimmed = expr.trim();

  const hit = firstTransformHit(trimmed, s, inverseLaplaceTable, s, t);
  if (hit !== undefined) {
    return hit;
  }

  const tree = parseTree(trimmed);
  if (tree !== null) {
    const texts: string[] = [];
    if (inverseLaplaceSum(tree, s, t, 1, texts)) return joinTerms(texts);
    const exact = engineResult([s, t], () => ilaplace(trimmed, s, t));
    if (exact !== null) return exact;
    // A quotient of two polynomials in `s` belongs to the exact reader. When it refuses (poles
    // too close to separate), the sampled table must not answer: it reads 1/(s^2-1e-14) as 1/s^2.
    if (isPolynomialQuotient(tree, s)) throw noInverse(trimmed);
  }

  try {
    return inverseLaplaceTransform(trimmed, s, t);
  } catch {
    // Not in the lookup table either.
  }

  throw noInverse(trimmed);
}

/** The error of `inverseLaplace` for an input that no step inverts. */
function noInverse(expr: string): NoClosedFormError {
  return new NoClosedFormError(`inverseLaplace: no closed form for ${expr}`);
}

/**
 * Compute Fourier series coefficients of a periodic function.
 *
 * Computes a0, an, bn coefficients for the Fourier series representation:
 * f(x) ~ a0/2 + sum_{k=1}^{n} [a_k cos(k*x) + b_k sin(k*x)]
 *
 * Assumes period 2*pi. Coefficients computed numerically.
 *
 * @param expr - Expression string (function of varName)
 * @param varName - Variable name
 * @param n - Number of harmonics
 * @returns Object with a0, an[], bn[] coefficients
 *
 * @example
 * fourierSeries('x', 'x', 3)
 * // => { a0: 0, an: [0, 0, 0], bn: [-2, 1, -0.667] } (approx)
 */
export function fourierSeries(
  expr: string,
  varName: string,
  n: number
): { a0: f64; an: f64[]; bn: f64[] } {
  const N = 1000; // integration points
  const dx = (2 * Math.PI) / N;

  // Sample f once; every harmonic reuses the same N values.
  const f = compileAt(expr, varName);
  const xs = new Float64Array(N);
  const fs = new Float64Array(N);
  for (let i = 0; i < N; i++) {
    xs[i] = -Math.PI + i * dx;
    fs[i] = f(xs[i]);
  }

  // a0 = (1/pi) * integral from -pi to pi of f(x) dx
  let a0Sum: f64 = 0;
  for (let i = 0; i < N; i++) a0Sum += fs[i];
  const a0 = (a0Sum * dx) / Math.PI;

  const an: f64[] = [];
  const bn: f64[] = [];

  for (let k = 1; k <= n; k++) {
    let akSum: f64 = 0;
    let bkSum: f64 = 0;
    for (let i = 0; i < N; i++) {
      akSum += fs[i] * Math.cos(k * xs[i]);
      bkSum += fs[i] * Math.sin(k * xs[i]);
    }
    an.push((akSum * dx) / Math.PI);
    bn.push((bkSum * dx) / Math.PI);
  }

  return { a0, an, bn };
}

/** Return the other operand of an exact product with the index, in either order. */
function indexMultiplier(node: AstNode, n: string): string | null {
  const arg = unwrapParens(node);
  if (arg.type === 'SymbolNode' && arg.name === n) return '1';
  if (operatorName(arg) !== 'multiply' || !arg.args) return null;
  const [a, b] = arg.args.map(unwrapParens);
  for (const [index, factor] of [
    [a, b],
    [b, a],
  ]) {
    if (index.type === 'SymbolNode' && index.name === n && !containsSymbol(factor, n)) {
      return factor.toString();
    }
  }
  return null;
}

/** Read the base of a geometric sequence. Parentheses keep a negative base intact. */
function geometricBase(node: AstNode, n: string): string | null {
  const power = unwrapParens(node);
  if (operatorName(power) !== 'pow' || !power.args) return null;
  const [base, exponent] = power.args.map(unwrapParens);
  if (exponent.type !== 'SymbolNode' || exponent.name !== n || containsSymbol(base, n)) return null;
  if (base.type === 'SymbolNode' || base.type === 'ConstantNode') return base.toString();
  return '(' + base.toString() + ')';
}

/** Render the transform of a^n times a polynomial with ascending coefficients. */
function polynomialZ(coeffs: number[], a: string, z: string): string {
  // The Eulerian numbers in row k sum to k!. Keep that sum finite in f64.
  if (coeffs.length > 171) throw new RangeError('zTransform: polynomial degree exceeds 170');
  const pole = '(' + z + ' - ' + a + ')';
  const terms: string[] = [];
  let row = [1n];
  for (const [k, c] of coeffs.entries()) {
    // Applying -z*d/dz to the previous transform gives the Eulerian recurrence.
    // For k >= 1 the numerator is z * sum_j A(k,j) * a^(j+1) * z^(k-1-j).
    if (k > 1) {
      const prev = row;
      row = Array.from(
        { length: k },
        (_, j) => BigInt(j + 1) * (prev[j] ?? 0n) + BigInt(k - j) * (prev[j - 1] ?? 0n)
      );
    }
    if (c === 0) continue;
    let term = z + '/' + pole;
    if (k > 0) {
      const parts = row.map((v, j) => {
        const factors = [];
        if (v !== 1n) factors.push(String(v));
        if (a !== '1') factors.push(j === 0 ? a : a + '^' + (j + 1));
        const power = k - 1 - j;
        if (power > 0) factors.push(power === 1 ? z : z + '^' + power);
        return factors.join('*') || '1';
      });
      const poly = k === 1 ? a : '(' + parts.join(' + ') + ')';
      term = (poly === '1' ? z : z + '*' + poly) + '/' + pole + '^' + (k + 1);
    }
    terms.push(c === 1 ? term : c === -1 ? '-' + term : c + '*' + term);
  }
  return terms.join(' + ').replace(/\+ -/g, '- ') || '0';
}

/**
 * Compute the one-sided Z-transform of a polynomial, a geometric sequence
 * times a polynomial, or a sine or cosine with argument w*n. Any other sequence goes to the rules
 * of `ztrans`.
 *
 * @param expr - Expression in terms of the sequence index
 * @param n - Sequence index variable
 * @param z - Z-domain variable
 * @returns Z-transform as an expression string
 * @throws RangeError for unsupported expressions or polynomial degrees above 170.
 *
 * @example
 * zTransform('n^2', 'n', 'z') // 'z*(z + 1)/(z - 1)^3'
 */
export function zTransform(expr: string, n: string, z: string): string {
  const tree = parseTree(expr);
  const text = tree === null ? null : tableZ(tree, n, z);
  const result = text ?? engineResult([n, z], () => ztrans(expr, n, z));
  if (result === null) throw new RangeError('zTransform: unsupported expression ' + expr);
  return result;
}

/** The fixed forms of {@link zTransform}, or null. */
function tableZ(tree: AstNode, n: string, z: string): string | null {
  const root = unwrapParens(tree);
  const fn = callName(root);
  if ((fn === 'sin' || fn === 'cos') && root.args?.length === 1) {
    const w = indexMultiplier(root.args[0], n);
    if (w === null) return null;
    const cosine = 'cos(' + w + ')';
    const numerator = fn === 'sin' ? z + '*sin(' + w + ')' : z + '*(' + z + ' - ' + cosine + ')';
    return numerator + '/(' + z + '^2 - 2*' + z + '*' + cosine + ' + 1)';
  }
  const base = geometricBase(root, n);
  if (base !== null) return polynomialZ([1], base, z);
  if (operatorName(root) === 'multiply' && root.args) {
    const [a, b] = root.args;
    for (const [factor, rest] of [
      [a, b],
      [b, a],
    ]) {
      const geometric = geometricBase(factor, n);
      if (geometric !== null) {
        const coeffs = densePolynomialIn(rest, n);
        if (!coeffs) return null;
        return polynomialZ(coeffs, geometric, z);
      }
    }
  }
  const coeffs = densePolynomialIn(root, n);
  if (!coeffs) return null;
  return polynomialZ(coeffs, '1', z);
}

// =============================================================================
// inverseLaplaceTransform — ported from mathjs v15.2.0 (commit 6f4171662)
// Numerical pattern-matching against known Laplace transform pairs.
// =============================================================================

function iltEvalAt(node: MathNode, sVar: string, val: f64): f64 | null {
  try {
    const result = node.evaluate({ [sVar]: val });
    if (typeof result === 'number' && isFinite(result)) return result;
    return null;
  } catch {
    return null;
  }
}

function iltMatchPattern(node: MathNode, sVar: string, pattern: string): boolean {
  const checkNode = parse(pattern.replace(/s/g, sVar));
  const testPoints = [2, 3, 5, 7, 11];
  for (const p of testPoints) {
    const v1 = iltEvalAt(node, sVar, p);
    const v2 = iltEvalAt(checkNode, sVar, p);
    if (v1 === null || v2 === null) return false;
    // Relative to the values: an absolute 1e-9 read 1/(s - 1e-9) as 1/s.
    if (Math.abs(v1 - v2) > 1e-12 * Math.max(Math.abs(v1), Math.abs(v2))) return false;
  }
  return true;
}

function iltGcd(a: number, b: number): number {
  return euclidSnap(a, b, Math.round);
}

function iltNiceNumber(val: f64): string {
  // The sampled value has an error of a few units in the last place.
  const tolerance = 1e-12 * Math.max(1, Math.abs(val));
  const rounded = Math.round(val);
  if (Math.abs(val - rounded) < tolerance) return String(rounded);
  for (let den = 2; den <= 12; den++) {
    const num = Math.round(val * den);
    if (Math.abs(val - num / den) < tolerance) {
      const g = iltGcd(Math.abs(num), den);
      const n = num / g;
      const d = den / g;
      return d === 1 ? String(n) : n + '/' + d;
    }
  }
  return String(Number(val.toPrecision(14)));
}

function iltFactorial(n: number): f64 {
  if (n <= 1) return 1;
  let result: f64 = 1;
  for (let i = 2; i <= n; i++) result *= i;
  return result;
}

function iltMatchQuadratic(node: MathNode, sVar: string, tVar: string): string | null {
  const v2 = iltEvalAt(node, sVar, 2);
  const v3 = iltEvalAt(node, sVar, 3);
  const v5 = iltEvalAt(node, sVar, 5);
  if (v2 === null || v3 === null || v5 === null) return null;

  if (Math.abs(v2) > 1e-12 && Math.abs(v3) > 1e-12) {
    const b2fromV2 = 2 / v2 - 4;
    const b2fromV3 = 3 / v3 - 9;

    if (b2fromV2 > 0 && Math.abs(b2fromV2 - b2fromV3) < 1e-6) {
      const b = Math.sqrt(b2fromV2);
      const expected = 5 / (25 + b2fromV2);
      if (Math.abs(v5 - expected) < 1e-8) {
        const bStr = iltNiceNumber(b);
        return 'cos(' + bStr + ' * ' + tVar + ')';
      }
    }

    const a2fromV2 = 4 - 2 / v2;
    const a2fromV3 = 9 - 3 / v3;
    if (a2fromV2 > 0 && Math.abs(a2fromV2 - a2fromV3) < 1e-6) {
      const a = Math.sqrt(a2fromV2);
      const expected = 5 / (25 - a2fromV2);
      if (isFinite(expected) && Math.abs(v5 - expected) < 1e-8) {
        const aStr = iltNiceNumber(a);
        return 'cosh(' + aStr + ' * ' + tVar + ')';
      }
    }
  }

  if (Math.abs(v2 - v3) > 1e-12) {
    const b2 = (9 * v3 - 4 * v2) / (v2 - v3);
    if (b2 > 0) {
      const c = v2 * (4 + b2);
      const b = Math.sqrt(b2);
      const expected = c / (25 + b2);
      if (Math.abs(v5 - expected) < 1e-8) {
        const coeff = c / b;
        const bStr = iltNiceNumber(b);
        const coeffStr = iltNiceNumber(coeff);
        if (Math.abs(coeff - 1) < 1e-8) {
          return 'sin(' + bStr + ' * ' + tVar + ')';
        }
        return coeffStr + ' * sin(' + bStr + ' * ' + tVar + ')';
      }
    }

    const a2sinh = (9 * v3 - 4 * v2) / (v3 - v2);
    if (a2sinh > 0) {
      const c2 = v2 * (4 - a2sinh);
      const a = Math.sqrt(a2sinh);
      const expected2 = c2 / (25 - a2sinh);
      if (isFinite(expected2) && Math.abs(v5 - expected2) < 1e-8) {
        const coeff = c2 / a;
        const aStr = iltNiceNumber(a);
        const coeffStr = iltNiceNumber(coeff);
        if (Math.abs(coeff - 1) < 1e-8) {
          return 'sinh(' + aStr + ' * ' + tVar + ')';
        }
        return coeffStr + ' * sinh(' + aStr + ' * ' + tVar + ')';
      }
    }
  }

  return null;
}

function iltMatchPower(node: MathNode, sVar: string, tVar: string): string | null {
  const v2 = iltEvalAt(node, sVar, 2);
  if (v2 === null || Math.abs(v2) < 1e-15) return null;

  for (let n = 1; n <= 10; n++) {
    const testVal = Math.pow(2, n) * v2;
    const v3 = iltEvalAt(node, sVar, 3);
    const v5 = iltEvalAt(node, sVar, 5);
    if (v3 === null || v5 === null) return null;

    const c3 = Math.pow(3, n) * v3;
    const c5 = Math.pow(5, n) * v5;

    if (Math.abs(testVal - c3) < 1e-8 && Math.abs(testVal - c5) < 1e-8) {
      const c = testVal;
      const fact = iltFactorial(n - 1);
      const coeff = c / fact;
      if (n === 1) {
        const coeffStr = iltNiceNumber(coeff);
        return Math.abs(coeff - 1) < 1e-8 ? '1' : coeffStr;
      }
      if (n === 2) {
        const coeffStr = iltNiceNumber(coeff);
        return Math.abs(coeff - 1) < 1e-8 ? tVar : coeffStr + ' * ' + tVar;
      }
      const power = n - 1;
      const coeffStr = iltNiceNumber(coeff);
      const term = tVar + '^' + power;
      return Math.abs(coeff - 1) < 1e-8 ? term : coeffStr + ' * ' + term;
    }
  }

  return null;
}

function iltMatchExponential(node: MathNode, sVar: string, tVar: string): string | null {
  const v3 = iltEvalAt(node, sVar, 3);
  const v5 = iltEvalAt(node, sVar, 5);
  const v7 = iltEvalAt(node, sVar, 7);
  if (v3 === null || v5 === null || v7 === null) return null;
  if (Math.abs(v3) < 1e-15) return null;

  const aFromV3 = 3 - 1 / v3;
  const aFromV5 = 5 - 1 / v5;
  const aFromV7 = 7 - 1 / v7;

  if (Math.abs(aFromV3 - aFromV5) < 1e-8 && Math.abs(aFromV3 - aFromV7) < 1e-8) {
    const a = aFromV3;
    const aStr = iltNiceNumber(a);
    if (Math.abs(a) < 1e-8) {
      return 'e^(0)';
    }
    if (a > 0) {
      return 'e^(' + aStr + ' * ' + tVar + ')';
    } else {
      const absA = iltNiceNumber(-a);
      return 'e^(-' + absA + ' * ' + tVar + ')';
    }
  }

  return null;
}

function iltMatchScaledExponential(node: MathNode, sVar: string, tVar: string): string | null {
  const s1 = 3;
  const s2 = 5;
  const s3 = 7;
  const v1 = iltEvalAt(node, sVar, s1);
  const v2 = iltEvalAt(node, sVar, s2);
  const v3 = iltEvalAt(node, sVar, s3);
  if (v1 === null || v2 === null || v3 === null) return null;
  if (Math.abs(v2 - v1) < 1e-12) return null;

  const a = (s2 * v2 - s1 * v1) / (v2 - v1);
  const c = v1 * (s1 - a);

  const expected = c / (s3 - a);
  if (!isFinite(expected) || Math.abs(v3 - expected) > 1e-8) return null;
  if (Math.abs(c) < 1e-12) return null;

  const aStr = iltNiceNumber(a);
  const cStr = iltNiceNumber(c);

  let expPart: string;
  if (Math.abs(a) < 1e-8) {
    expPart = '1';
  } else if (a > 0) {
    expPart = 'e^(' + aStr + ' * ' + tVar + ')';
  } else {
    const absA = iltNiceNumber(-a);
    expPart = 'e^(-' + absA + ' * ' + tVar + ')';
  }

  if (Math.abs(c - 1) < 1e-8) {
    return expPart;
  }
  if (Math.abs(a) < 1e-8) {
    return cStr;
  }
  return cStr + ' * ' + expPart;
}

function iltTableLookup(node: MathNode, sVar: string, tVar: string): string | null {
  if (iltMatchPattern(node, sVar, '1/s')) return '1';
  if (iltMatchPattern(node, sVar, '1/s^2')) return tVar;

  const quadResult = iltMatchQuadratic(node, sVar, tVar);
  if (quadResult !== null) return quadResult;

  const powerResult = iltMatchPower(node, sVar, tVar);
  if (powerResult !== null) return powerResult;

  const expResult = iltMatchExponential(node, sVar, tVar);
  if (expResult !== null) return expResult;

  const scaledExpResult = iltMatchScaledExponential(node, sVar, tVar);
  if (scaledExpResult !== null) return scaledExpResult;

  return null;
}

function iltSimplifyNode(node: MathNode): MathNode {
  return node;
}

function _inverseLaplaceNode(node: MathNode, sVar: string, tVar: string): string {
  let simplified: MathNode;
  try {
    simplified = iltSimplifyNode(node);
  } catch {
    simplified = node;
  }

  // Dynamic AST inspection: narrow by `type`/`op` then read operator args.
  const nodeAny = simplified as MathNode & {
    type: string;
    op?: string;
    args: MathNode[];
  };

  if (nodeAny.type === 'OperatorNode' && nodeAny.op === '+') {
    const left = _inverseLaplaceNode(nodeAny.args[0], sVar, tVar);
    const right = _inverseLaplaceNode(nodeAny.args[1], sVar, tVar);
    return left + ' + ' + right;
  }

  if (nodeAny.type === 'OperatorNode' && nodeAny.op === '-' && nodeAny.args.length === 2) {
    const left = _inverseLaplaceNode(nodeAny.args[0], sVar, tVar);
    const right = _inverseLaplaceNode(nodeAny.args[1], sVar, tVar);
    return left + ' - ' + right;
  }

  const result = iltTableLookup(simplified, sVar, tVar);
  if (result !== null) return result;

  const exprStr = simplified.toString();
  throw new Error(
    'inverseLaplaceTransform: could not find inverse Laplace transform for "' +
      exprStr +
      '". Pattern not recognized in lookup table.'
  );
}

/**
 * Compute the inverse Laplace transform using a lookup table of known transform pairs.
 *
 * Given an expression F(s) in the s-domain, returns the time-domain
 * function f(t) by matching known Laplace transform pairs numerically.
 *
 * Supported patterns:
 *   - 1/s               → 1          (unit step)
 *   - 1/s^2             → t          (ramp)
 *   - c/s^n             → c * t^(n-1) / (n-1)!  (power)
 *   - 1/(s - a)         → e^(at)     (exponential)
 *   - c/(s - a)         → c * e^(at) (scaled exponential)
 *   - s/(s^2 + b^2)     → cos(b*t)
 *   - b/(s^2 + b^2)     → sin(b*t)
 *   - s/(s^2 - a^2)     → cosh(a*t)
 *   - a/(s^2 - a^2)     → sinh(a*t)
 *
 * For sums/differences, each term is transformed independently. An expression that the table does
 * not match goes to the exact rules of `ilaplace`.
 *
 * @param expr - Expression in the s-domain (string or parsed Node)
 * @param sVar - Name of the s-domain variable (default: 's')
 * @param tVar - Name of the time variable (default: 't')
 * @returns Time-domain expression as a string
 *
 * @example
 * inverseLaplaceTransform('1/s', 's', 't')          // => '1'
 * inverseLaplaceTransform('1/s^2', 's', 't')        // => 't'
 * inverseLaplaceTransform('1/(s - 2)', 's', 't')    // => 'e^(2 * t)'
 * inverseLaplaceTransform('s/(s^2 + 4)', 's', 't')  // => 'cos(2 * t)'
 * inverseLaplaceTransform('2/(s^2 + 4)', 's', 't')  // => 'sin(2 * t)'
 */
export function inverseLaplaceTransform(
  expr: string | MathNode,
  sVar: string = 's',
  tVar: string = 't'
): string {
  let node: MathNode;
  if (typeof expr === 'string') {
    node = parse(expr);
  } else {
    node = expr;
  }
  const tree = parseTree(node.toString());
  try {
    if (tree !== null && hasInseparablePoles(tree, sVar)) {
      throw new Error(
        'inverseLaplaceTransform: the poles of "' +
          node.toString() +
          '" are too close to separate; the lookup table cannot match it.'
      );
    }
    return _inverseLaplaceNode(node, sVar, tVar);
  } catch (error) {
    const exact = engineResult([sVar, tVar], () => ilaplace(node.toString(), sVar, tVar));
    if (exact === null) throw error;
    return exact;
  }
}

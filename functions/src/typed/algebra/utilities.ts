import { factoryScope } from '@danielsimonjr/mathts-arithmetic/internal';
import {
  polyFromExpression,
  buchberger,
  polyToString as idealPolyToString,
} from '../polynomial/ideal.js';
import { derivativeOfAdditiveTerms } from '../expression-adapters/string-derivative.js';
import { simplifyPolynomialText } from '../polynomial/canonical-form.js';

type f64 = number;

/**
 * Compute the tangent line to a function at a given point.
 *
 * @param f - Function to differentiate
 * @param x0 - Point at which to compute tangent
 * @returns Tuple [slope, intercept]
 *
 * @example
 * ```typescript
 * tangentLine(x => x**2, 3); // [6, -9] => y = 6x - 9
 * ```
 */
export function tangentLine(f: (x: number) => number, x0: f64): [f64, f64] {
  const h = 1e-8;
  const slope: f64 = (f(x0 + h) - f(x0 - h)) / (2 * h);
  const y0: f64 = f(x0);
  const intercept: f64 = y0 - slope * x0;
  return [slope, intercept];
}

/** Format a real number cleanly for symbolic inequality / algebraic output. */
function formatCleanNumber(v: number): string {
  const clean = Object.is(v, -0) ? 0 : v;
  const rounded = Math.round(clean);
  if (Math.abs(clean - rounded) <= 1e-12 * Math.max(1, Math.abs(rounded))) {
    return String(rounded);
  }
  return String(Number(clean.toPrecision(12)));
}

/** Flip a strict/non-strict comparison operator when multiplying an inequality by a negative number. */
function flipComparisonOp(op: '<' | '<=' | '>' | '>='): '<' | '<=' | '>' | '>=' {
  if (op === '<') return '>';
  if (op === '<=') return '>=';
  if (op === '>') return '<';
  return '<=';
}

/** Try to reduce a 1-variable linear or quadratic polynomial inequality (`lhs < rhs`, etc.). */
function tryReduceInequality(trimmed: string): string | null {
  const match = trimmed.match(/^(.+?)\s*(<=|>=|<|>)\s*(.+)$/);
  if (!match) return null;
  const lhs = match[1].trim();
  const rawOp = match[2];
  const rhs = match[3].trim();
  if (rawOp !== '<' && rawOp !== '<=' && rawOp !== '>' && rawOp !== '>=') return null;
  // Reject chained inequalities (e.g. a < b < c) or non-single comparisons
  if (/[<>]/.test(lhs) || /[<>]/.test(rhs)) return null;
  const diffExpr = `(${lhs}) - (${rhs})`;
  const varMatches = diffExpr.match(/[A-Za-z_][A-Za-z0-9_]*/g) ?? [];
  const vars = [...new Set(varMatches)].sort();
  if (vars.length > 1) return null;

  let poly: ReturnType<typeof polyFromExpression>;
  try {
    poly = polyFromExpression(diffExpr, vars.length === 1 ? vars : ['x']);
  } catch {
    return null;
  }

  let deg = 0;
  for (const term of poly) {
    const p = term.powers[0] ?? 0;
    if (p > deg) deg = p;
  }
  if (deg > 2) return null;

  const coeffs = [0, 0, 0];
  for (const term of poly) {
    const p = term.powers[0] ?? 0;
    coeffs[p] += term.coeff;
  }
  const [c, b, a] = coeffs;
  const v = vars[0] ?? 'x';
  const tol = 1e-12;

  // Degree 0: c op 0
  if (Math.abs(a) <= tol && Math.abs(b) <= tol) {
    const holds = rawOp === '<' ? c < 0 : rawOp === '<=' ? c <= 0 : rawOp === '>' ? c > 0 : c >= 0;
    return holds ? 'true' : 'false';
  }

  // Degree 1: b*v + c op 0
  if (Math.abs(a) <= tol) {
    const op = b < 0 ? flipComparisonOp(rawOp) : rawOp;
    const root = -c / b;
    return `${v} ${op} ${formatCleanNumber(root)}`;
  }

  // Degree 2: a*v^2 + b*v + c op 0 -> normalize to a > 0
  const op = a < 0 ? flipComparisonOp(rawOp) : rawOp;
  const an = a < 0 ? -a : a;
  const bn = a < 0 ? -b : b;
  const cn = a < 0 ? -c : c;
  const disc = bn * bn - 4 * an * cn;

  if (disc < -tol) {
    return op === '>' || op === '>=' ? 'true' : 'false';
  }
  if (Math.abs(disc) <= tol) {
    const r = formatCleanNumber(-bn / (2 * an));
    if (op === '>') return `${v} != ${r}`;
    if (op === '>=') return 'true';
    if (op === '<') return 'false';
    return `${v} == ${r}`;
  }

  // Two distinct real roots r1 < r2
  const sqrtDisc = Math.sqrt(disc);
  const r1Num = (-bn - sqrtDisc) / (2 * an);
  const r2Num = (-bn + sqrtDisc) / (2 * an);
  let r1Str = formatCleanNumber(r1Num);
  let r2Str = formatCleanNumber(r2Num);
  // Preserve exact radicals for pure quadratics x^2 op k with positive non-square integer k
  if (Math.abs(bn) <= tol) {
    const k = -cn / an;
    const kInt = Math.round(k);
    if (kInt > 0 && Math.abs(k - kInt) <= tol) {
      const sq = Math.round(Math.sqrt(kInt));
      if (sq * sq !== kInt) {
        r1Str = `-sqrt(${kInt})`;
        r2Str = `sqrt(${kInt})`;
      }
    }
  }
  if (op === '<') return `${r1Str} < ${v} && ${v} < ${r2Str}`;
  if (op === '<=') return `${r1Str} <= ${v} && ${v} <= ${r2Str}`;
  if (op === '>') return `${v} < ${r1Str} || ${v} > ${r2Str}`;
  return `${v} <= ${r1Str} || ${v} >= ${r2Str}`;
}

/**
 * Reduce an expression or single-variable polynomial inequality to its simplest form.
 *
 * Evaluates pure numeric expressions and reduces 1-variable linear and quadratic
 * inequalities (`x^2 < 4` -> `'-2 < x && x < 2'`, `2*x + 1 > 5` -> `'x > 2'`).
 *
 * @param expr - Expression or inequality string
 * @returns Reduced expression
 */
export function reduce(expr: string): string {
  const trimmed = expr.trim();
  const ineq = tryReduceInequality(trimmed);
  if (ineq !== null) return ineq;
  try {
    if (/^[\d\s+\-*/().^]+$/.test(trimmed)) {
      const jsExpr = trimmed.replace(/\^/g, '**');
      const result: unknown = Function('"use strict"; return (' + jsExpr + ')')();
      if (typeof result === 'number' && isFinite(result)) {
        return String(result);
      }
    }
  } catch {
    // Fall through
  }
  return trimmed;
}

/**
 * Combine two expressions by addition.
 *
 * @param a - First expression
 * @param b - Second expression
 * @returns Combined expression string
 */
export function combine(a: string, b: string): string {
  if (arguments.length !== 2 || typeof a !== 'string' || typeof b !== 'string') {
    throw new TypeError('combine expects two string expressions');
  }
  return a.trim() + ' + ' + b.trim();
}

/** Split an argument string `re ± i*im` (or pure imaginary `±i*im`) assuming real symbols. */
function splitRealImag(arg: string): { re: string | null; im: string; sign: '+' | '-' } | null {
  const s = arg.trim();
  // Binary form: <re> (+|-) (i*<im> | <im>*i | i)
  const binMatch = s.match(
    /^([A-Za-z0-9_.()^*/]+)\s*([+-])\s*(?:i\s*\*\s*([A-Za-z0-9_.()^*/]+)|([A-Za-z0-9_.()^*/]+)\s*\*\s*i|(i))$/
  );
  if (binMatch) {
    const re = binMatch[1].trim();
    const sign: '+' | '-' = binMatch[2] === '-' ? '-' : '+';
    const im = (binMatch[3] ?? binMatch[4] ?? '1').trim();
    return { re, im, sign };
  }
  // Pure imaginary form: (-)? (i*<im> | <im>*i | i)
  const imagMatch = s.match(
    /^(-?)\s*(?:i\s*\*\s*([A-Za-z0-9_.()^*/]+)|([A-Za-z0-9_.()^*/]+)\s*\*\s*i|(i))$/
  );
  if (imagMatch) {
    const sign: '+' | '-' = imagMatch[1] === '-' ? '-' : '+';
    const im = (imagMatch[2] ?? imagMatch[3] ?? '1').trim();
    return { re: null, im, sign };
  }
  return null;
}

/** Format `x^2` without redundant parens when `x` is a simple symbol or positive number. */
function squareAtom(atom: string): string {
  return /^[A-Za-z0-9_.]+$/.test(atom) ? `${atom}^2` : `(${atom})^2`;
}

/**
 * Replace top-level calls `fn(arg)` matching a set of names using balanced-parenthesis scanning.
 */
function rewriteFunctionCalls(
  input: string,
  names: ReadonlySet<string>,
  rewriter: (fn: string, arg: string) => string | null
): string {
  let out = '';
  let idx = 0;
  while (idx < input.length) {
    const idMatch = /^[A-Za-z_][A-Za-z0-9_]*/.exec(input.slice(idx));
    if (idMatch) {
      const fn = idMatch[0];
      const afterId = idx + fn.length;
      if (names.has(fn) && input[afterId] === '(') {
        let depth = 1;
        let p = afterId + 1;
        while (p < input.length && depth > 0) {
          if (input[p] === '(') depth++;
          else if (input[p] === ')') depth--;
          p++;
        }
        if (depth === 0) {
          const rawArg = input.slice(afterId + 1, p - 1);
          const replaced = rewriter(fn, rawArg);
          if (replaced !== null) {
            out += replaced;
            idx = p;
            continue;
          }
        }
      }
      out += fn;
      idx = afterId;
    } else {
      out += input[idx];
      idx++;
    }
  }
  return out;
}

const COMPLEX_EXPAND_FNS = new Set([
  'exp',
  'sin',
  'cos',
  'sinh',
  'cosh',
  'conj',
  'abs',
  're',
  'im',
]);

/**
 * Expand complex-valued expressions assuming real variables, using Euler's formula,
 * complex trig/hyperbolic addition identities, and `i^2 = -1`.
 *
 * @param expr - Expression string
 * @returns Expanded expression
 */
export function complexExpand(expr: string): string {
  let result = expr;
  result = result.replace(/i\^2/g, '(-1)');
  result = result.replace(/i\s*\*\s*i/g, '(-1)');
  result = rewriteFunctionCalls(result, COMPLEX_EXPAND_FNS, (fn, rawArg) => {
    const split = splitRealImag(rawArg);
    if (!split) return null;
    const { re, im, sign } = split;
    const oppSign: '+' | '-' = sign === '+' ? '-' : '+';
    if (fn === 'exp') {
      const trig = `cos(${im}) ${sign} i*sin(${im})`;
      return re === null ? trig : `exp(${re})*(${trig})`;
    }
    if (fn === 'sin') {
      if (re === null) return sign === '-' ? `-i*sinh(${im})` : `i*sinh(${im})`;
      return `sin(${re})*cosh(${im}) ${sign} i*cos(${re})*sinh(${im})`;
    }
    if (fn === 'cos') {
      if (re === null) return `cosh(${im})`;
      return `cos(${re})*cosh(${im}) ${oppSign} i*sin(${re})*sinh(${im})`;
    }
    if (fn === 'sinh') {
      if (re === null) return sign === '-' ? `-i*sin(${im})` : `i*sin(${im})`;
      return `sinh(${re})*cos(${im}) ${sign} i*cosh(${re})*sin(${im})`;
    }
    if (fn === 'cosh') {
      if (re === null) return `cos(${im})`;
      return `cosh(${re})*cos(${im}) ${sign} i*sinh(${re})*sin(${im})`;
    }
    if (fn === 'conj') {
      const imTerm = im === '1' ? 'i' : `i*${im}`;
      if (re === null) return oppSign === '-' ? `-${imTerm}` : imTerm;
      return `${re} ${oppSign} ${imTerm}`;
    }
    if (fn === 'abs') {
      if (re === null) return `abs(${im})`;
      return `sqrt(${squareAtom(re)} + ${squareAtom(im)})`;
    }
    if (fn === 're') return re ?? '0';
    if (fn === 'im') return sign === '-' ? `-${im}` : im;
    return null;
  });
  return result;
}

/**
 * Convert expression to a canonical normal form.
 *
 * @param expr - Expression string
 * @returns Normal form expression
 */
export function normalForm(expr: string): string {
  const terms = expr
    .split(/\s*\+\s*/)
    .map((t) => t.trim())
    .filter((t) => t.length > 0);
  terms.sort();
  return terms.join(' + ') || '0';
}

/**
 * Expand powers in an expression.
 *
 * @param expr - Expression string
 * @returns Expanded expression
 */
export function powerExpand(expr: string): string {
  let result = expr;
  result = result.replace(/\((\w+)\s*\*\s*(\w+)\)\^(\d+)/g, '$1^$3 * $2^$3');
  result = result.replace(
    /\((\w+)\^(\d+)\)\^(\d+)/g,
    (_: string, base: string, m: string, n: string) => base + '^' + parseInt(m) * parseInt(n)
  );
  return result;
}

function reducePythagoreanIdentities(expr: string): string {
  let out = expr;
  let prev = '';
  while (out !== prev) {
    prev = out;
    out = out
      .replace(/sin\(([^()]+)\)\s*\^\s*2\s*\+\s*cos\(\1\)\s*\^\s*2/g, '1')
      .replace(/cos\(([^()]+)\)\s*\^\s*2\s*\+\s*sin\(\1\)\s*\^\s*2/g, '1')
      .replace(/cosh\(([^()]+)\)\s*\^\s*2\s*-\s*sinh\(\1\)\s*\^\s*2/g, '1')
      .replace(/sec\(([^()]+)\)\s*\^\s*2\s*-\s*tan\(\1\)\s*\^\s*2/g, '1')
      .replace(/csc\(([^()]+)\)\s*\^\s*2\s*-\s*cot\(\1\)\s*\^\s*2/g, '1');
  }
  return out;
}

/**
 * Full simplification -- polynomial canonicalization plus trig, hyperbolic,
 * logarithmic, and exponential inverse identities.
 *
 * @param expr - Expression string
 * @returns Fully simplified expression
 */
export function fullSimplify(expr: string): string {
  let s = reducePythagoreanIdentities(expr.trim());
  // Apply safe transcendental identities before polynomial canonicalization
  s = s.replace(/cosh\(([^()]+)\)\^2\s*-\s*sinh\(\1\)\^2/g, '1');
  s = s.replace(/\b(?:log|ln)\(exp\(([^()]+)\)\)/g, '$1');
  s = s.replace(/\bexp\((?:log|ln)\(([^()]+)\)\)/g, '$1');
  s = s.replace(/\bsin\(0\)/g, '0');
  s = s.replace(/\bcos\(0\)/g, '1');
  s = s.replace(/\bexp\(0\)/g, '1');
  s = s.replace(/\b(?:log|ln)\(1\)/g, '0');
  s = s.replace(/\berf\(0\)/g, '0');
  s = s.replace(/\berfc\(0\)/g, '1');

  const simplified = simplifyPolynomialText(s) ?? reduce(s);
  const afterPyth = reducePythagoreanIdentities(simplified);
  if (afterPyth !== simplified) {
    return simplifyPolynomialText(afterPyth) ?? reduce(afterPyth);
  }
  return afterPyth;
}

/**
 * Extract an element from an array at the specified index.
 *
 * @param arr - Input array
 * @param index - Zero-based index
 * @returns The element at the given index
 */
export function element<T>(arr: T[], index: number): T {
  if (index < 0 || index >= arr.length) {
    throw new Error('Index ' + index + ' out of bounds for array of length ' + arr.length);
  }
  return arr[index];
}

/**
 * Eliminate a variable from a system of polynomial equations (`"lhs = rhs"`
 * strings) by computing the ELIMINATION IDEAL: a lex Gröbner basis with the
 * eliminated variable ordered first, keeping the basis elements free of it.
 * Returns the surviving relations as `"<poly> = 0"` strings.
 *
 * B-5: the former implementation returned decorative strings
 * (`"(A) - (B) [x eliminated]"`) — not equations — and echoed non-equation
 * input unchanged. It now performs real elimination and throws on input it
 * cannot parse as polynomial equations.
 *
 * @param system - Array of equation strings (`"lhs = rhs"` — the `=` is required)
 * @param variable - Variable to eliminate
 * @returns The eliminated system as `"<poly> = 0"` strings
 */
export function eliminate(system: string[], variable: string): string[] {
  // Discover the variable set from the equations themselves (AST symbols).
  const symbols = new Set<string>();
  const polysSrc: string[] = [];
  for (const eq of system) {
    const parts = eq.split('=');
    if (parts.length !== 2) {
      throw new Error(`eliminate: '${eq}' is not an equation (expected exactly one '=')`);
    }
    const polySrc = `(${parts[0]}) - (${parts[1]})`;
    polysSrc.push(polySrc);
    for (const m of polySrc.matchAll(/[A-Za-z_][A-Za-z0-9_]*/g)) symbols.add(m[0]);
  }
  if (!symbols.has(variable)) {
    // Nothing to eliminate — the system is already free of the variable.
    return polysSrc.map((s) => `${s} = 0`);
  }
  // Lex order with the eliminated variable FIRST (most significant), so the
  // basis elements whose leading terms avoid it form the elimination ideal.
  const vars = [variable, ...[...symbols].filter((s) => s !== variable).sort()];
  const parsed = polysSrc.map((s) => polyFromExpression(s, vars));
  const basis = buchberger(parsed);
  const survived = basis.filter((b) => b.every((t) => t.powers[0] === 0));
  if (survived.length === 0) {
    throw new Error(
      `eliminate: no relations survive eliminating '${variable}' (system may be underdetermined)`
    );
  }
  return survived.map((b) => `${idealPolyToString(b, vars)} = 0`);
}

/**
 * Compute a partial derivative of an expression string with respect
 * to a variable using basic symbolic differentiation rules.
 *
 * @param expr - Expression string
 * @param variable - Variable to differentiate with respect to
 * @returns Derivative expression string
 */
export function symbolicPartialDerivative(expr: string, variable: string): string {
  const termwise = derivativeOfAdditiveTerms(expr, variable);
  // The term reader cannot read a term such as `x^2*y` (a power of the variable and another
  // symbol): it leaves a `d/dx(...)` placeholder in the text. The expression derivative reads
  // the whole tree, so use it for that input. It is read at call time from the factory scope,
  // which `factories/index.ts` fills: a static import of that module closes an import cycle.
  if (!termwise.includes(`d/d${variable}(`)) return termwise;
  const treeDerivative = factoryScope.derivative as
    ((expression: string, variable: string) => { toString(): string }) | undefined;
  if (treeDerivative === undefined) return termwise;
  try {
    return treeDerivative(expr, variable).toString();
  } catch {
    return termwise;
  }
}

/** Exact integer factorial as a string for `0 <= n <= 20` (exact in IEEE-754 double). */
function exactSmallFactorial(n: number): string {
  let acc = 1;
  for (let k = 2; k <= n; k++) acc *= k;
  return String(acc);
}

const FUNCTION_EXPAND_FNS = new Set([
  'gamma',
  'beta',
  'factorial',
  'erf',
  'erfi',
  'sec',
  'csc',
  'cot',
  'sech',
  'csch',
  'coth',
  'sinc',
]);

/**
 * Expand special function and elementary expressions using exact identities
 * (`gamma(5) -> '24'`, `gamma(1/2) -> 'sqrt(pi)'`, `gamma(x + 1) -> 'x*gamma(x)'`,
 * `beta(a, b) -> 'gamma(a)*gamma(b)/gamma(a + b)'`, `exp(a+b) -> 'exp(a)*exp(b)'`, etc.).
 *
 * @param expr - Expression string
 * @returns Expanded expression
 */
export function functionExpand(expr: string): string {
  let result = expr;
  result = result.replace(/exp\((\w+)\s*\+\s*(\w+)\)/g, 'exp($1)*exp($2)');
  result = result.replace(/ln\((\w+)\s*\*\s*(\w+)\)/g, 'ln($1) + ln($2)');
  result = result.replace(/ln\((\w+)\s*\/\s*(\w+)\)/g, 'ln($1) - ln($2)');
  result = result.replace(/ln\((\w+)\^(\d+)\)/g, '$2*ln($1)');
  result = rewriteFunctionCalls(result, FUNCTION_EXPAND_FNS, (fn, rawArg) => {
    const arg = rawArg.trim();
    if (fn === 'gamma') {
      if (/^\d+$/.test(arg)) {
        const n = Number(arg);
        if (n >= 1 && n <= 21) return exactSmallFactorial(n - 1);
      }
      const compact = arg.replace(/\s+/g, '');
      if (compact === '1/2' || compact === '0.5') return 'sqrt(pi)';
      if (compact === '3/2' || compact === '1.5') return 'sqrt(pi)/2';
      if (compact === '5/2' || compact === '2.5') return '3*sqrt(pi)/4';
      if (compact === '-1/2' || compact === '-0.5') return '-2*sqrt(pi)';
      const shiftPlus = arg.match(/^([A-Za-z_][A-Za-z0-9_]*)\s*\+\s*1$/);
      if (shiftPlus) return `${shiftPlus[1]}*gamma(${shiftPlus[1]})`;
      return null;
    }
    if (fn === 'factorial') {
      if (/^\d+$/.test(arg)) {
        const n = Number(arg);
        if (n >= 0 && n <= 20) return exactSmallFactorial(n);
      }
      return null;
    }
    if (fn === 'beta') {
      // Split top-level comma
      let depth = 0;
      let commaIdx = -1;
      for (let i = 0; i < arg.length; i++) {
        if (arg[i] === '(') depth++;
        else if (arg[i] === ')') depth--;
        else if (arg[i] === ',' && depth === 0) {
          commaIdx = i;
          break;
        }
      }
      if (commaIdx > 0) {
        const a = arg.slice(0, commaIdx).trim();
        const b = arg.slice(commaIdx + 1).trim();
        if (a.length > 0 && b.length > 0) {
          return `gamma(${a})*gamma(${b})/gamma(${a} + ${b})`;
        }
      }
      return null;
    }
    if (fn === 'erf' || fn === 'erfi') {
      const neg = arg.match(/^-\s*([A-Za-z_][A-Za-z0-9_]*)$/);
      if (neg) return `-${fn}(${neg[1]})`;
      return null;
    }
    if (fn === 'sec') return `1/cos(${arg})`;
    if (fn === 'csc') return `1/sin(${arg})`;
    if (fn === 'cot') return `cos(${arg})/sin(${arg})`;
    if (fn === 'sech') return `1/cosh(${arg})`;
    if (fn === 'csch') return `1/sinh(${arg})`;
    if (fn === 'coth') return `cosh(${arg})/sinh(${arg})`;
    if (fn === 'sinc') {
      const wrapped = /^[A-Za-z0-9_.]+$/.test(arg) ? arg : `(${arg})`;
      return `sin(pi*${wrapped})/(pi*${wrapped})`;
    }
    return null;
  });
  return result;
}

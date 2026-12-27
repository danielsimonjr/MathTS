import { definiteProduct, definiteSum } from '../symbolic-sums/symbolic-sums.js';
import { NoClosedFormError } from './no-closed-form.js';
import { readPolynomial, summation, symbolicProduct } from './solver.js';
import { containsSymbol, parseTree } from './syntax-tree.js';
import { formatCoeff } from './helpers.js';

/** Bound accepted by {@link symbolicSum} and {@link symbolicProd}: finite integer, `Infinity`, or symbolic variable name. */
export type SymbolicBound = number | string;

/** Parse a bound into either a finite integer, `'infinity'`, or a symbolic identifier. */
function classifyBound(
  bound: SymbolicBound,
  caller: string,
  label: string
): { kind: 'int'; value: number } | { kind: 'inf' } | { kind: 'sym'; name: string } {
  if (typeof bound === 'number') {
    if (bound === Infinity) return { kind: 'inf' };
    if (Number.isInteger(bound) && Number.isSafeInteger(bound)) {
      return { kind: 'int', value: bound };
    }
    throw new RangeError(`${caller}: ${label} must be a safe integer, Infinity, or symbol name`);
  }
  if (typeof bound === 'string') {
    const t = bound.trim();
    if (t === 'Infinity' || t === '+Infinity' || t === 'inf' || t === 'oo') {
      return { kind: 'inf' };
    }
    if (/^[+-]?\d+$/.test(t)) {
      const n = Number(t);
      if (Number.isSafeInteger(n)) return { kind: 'int', value: n };
    }
    if (/^[A-Za-z_][A-Za-z0-9_]*$/.test(t)) {
      return { kind: 'sym', name: t };
    }
    throw new RangeError(`${caller}: unsupported ${label} "${bound}"`);
  }
  throw new TypeError(`${caller}: ${label} must be a number or string`);
}

/** Exact Faulhaber closed form for `sum_{k=1}^{n} k^p` as a string in `n` (p = 0..5). */
function faulhaberTerm(p: number, n: string): string {
  switch (p) {
    case 0:
      return n;
    case 1:
      return `${n}*(${n} + 1)/2`;
    case 2:
      return `${n}*(${n} + 1)*(2*${n} + 1)/6`;
    case 3:
      return `${n}^2*(${n} + 1)^2/4`;
    case 4:
      return `${n}*(${n} + 1)*(2*${n} + 1)*(3*${n}^2 + 3*${n} - 1)/30`;
    case 5:
      return `${n}^2*(${n} + 1)^2*(2*${n}^2 + 2*${n} - 1)/12`;
    default:
      throw new NoClosedFormError(`symbolicSum: polynomial degree ${p} exceeds Faulhaber table`);
  }
}

/** Format a constant count `(n - a + 1)` cleanly. */
function countExpr(a: number, n: string): string {
  const shift = 1 - a;
  if (shift === 0) return n;
  return shift > 0 ? `(${n} + ${shift})` : `(${n} - ${-shift})`;
}

/** Wrap non-atomic strings in parens for safe multiplication/exponentiation. */
function atom(s: string): string {
  return /^[A-Za-z0-9_.]+$/.test(s) ? s : `(${s})`;
}

/** Exact numeric evaluation of a polynomial with ascending coefficients at integer `k`. */
function evalPolyAt(coeffs: readonly number[], k: number): number {
  let acc = 0;
  for (let i = coeffs.length - 1; i >= 0; i--) {
    acc = acc * k + coeffs[i];
  }
  return acc;
}

/**
 * Match a geometric term `c * r^k` or `r^k` (returns `{ coeffStr, baseStr, baseNum }`).
 * Only matches simple numeric or single-symbol bases free of `variable`.
 */
function matchGeometric(
  trimmed: string,
  variable: string
): { coeff: number; baseStr: string; baseNum: number | null } | null {
  const vEsc = variable.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const m = trimmed.match(
    new RegExp(
      `^(?:([+-]?\\d+(?:\\.\\d+)?)\\s*\\*\\s*)?(?:\\(([^()]+)\\)|([A-Za-z_][A-Za-z0-9_]*|\\d+(?:\\.\\d+)?))\\s*\\^\\s*${vEsc}$`
    )
  );
  if (!m) return null;
  const coeff = m[1] !== undefined ? Number(m[1]) : 1;
  const baseStr = (m[2] ?? m[3] ?? '').trim();
  if (!baseStr || baseStr === variable) return null;
  // Try evaluating a numeric constant base (like 1/2, -1/3, 0.5)
  let baseNum: number | null = null;
  const frac = baseStr.match(/^([+-]?\d+(?:\.\d+)?)\s*\/\s*([+-]?\d+(?:\.\d+)?)$/);
  if (frac) {
    const den = Number(frac[2]);
    if (den !== 0) baseNum = Number(frac[1]) / den;
  } else if (/^[+-]?\d+(?:\.\d+)?$/.test(baseStr)) {
    baseNum = Number(baseStr);
  }
  return { coeff, baseStr, baseNum };
}

/**
 * Compute a symbolic or closed-form summation `Σ_{k=lower}^{upper} expr`.
 *
 * Supports:
 * - Finite integer bounds (evaluates numerically via {@link summation}).
 * - Symbolic upper bounds (e.g. `'n'`) for polynomials up to degree 5 (Faulhaber's formulas),
 *   constant expressions, geometric series `r^k`, and telescoping `1/(k*(k+1))`.
 * - Infinite upper bounds (`Infinity` / `'Infinity'`) for convergent geometric series,
 *   p-series (`1/k^2 -> pi^2 / 6`, `1/k^4 -> pi^4 / 90`, `1/k^6 -> pi^6 / 945`, general
 *   `1/k^p -> zeta(p)`), exponential series (`1/factorial(k) -> exp(1)`, `x^k/factorial(k) -> exp(x)`),
 *   alternating harmonic series (`(-1)^(k+1)/k -> log(2)`), and telescoping `1/(k*(k+1))`.
 *
 * Any other summand with a symbolic or infinite bound goes to `symsum`.
 *
 * @param expr - Summand expression string
 * @param variable - Summation index variable
 * @param lower - Lower bound (finite integer or numeric string)
 * @param upper - Upper bound (finite integer, `Infinity`, or symbolic variable name)
 * @returns Closed-form or numeric expression string
 */
export function symbolicSum(
  expr: string,
  variable: string,
  lower: SymbolicBound,
  upper: SymbolicBound
): string {
  if (typeof expr !== 'string' || typeof variable !== 'string') {
    throw new TypeError('symbolicSum: expr and variable must be strings');
  }
  const lo = classifyBound(lower, 'symbolicSum', 'lower bound');
  const hi = classifyBound(upper, 'symbolicSum', 'upper bound');
  if (lo.kind !== 'int') {
    throw new RangeError('symbolicSum: lower bound must be a finite integer');
  }
  const a = lo.value;
  const trimmed = expr.trim();

  // Finite numeric bounds
  if (hi.kind === 'int') {
    return String(summation(trimmed, variable, a, hi.value));
  }

  const vEsc = variable.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const compact = trimmed.replace(/\s+/g, '');

  // Infinite upper bound
  if (hi.kind === 'inf') {
    // 1. Geometric series: c * r^k
    const geom = matchGeometric(trimmed, variable);
    if (geom !== null) {
      if (geom.baseNum !== null) {
        if (Math.abs(geom.baseNum) >= 1) {
          throw new RangeError('symbolicSum: geometric series diverges for |r| >= 1');
        }
        const val = (geom.coeff * Math.pow(geom.baseNum, a)) / (1 - geom.baseNum);
        return formatCoeff(val);
      }
      const numPart =
        a === 0
          ? geom.coeff === 1
            ? '1'
            : formatCoeff(geom.coeff)
          : `${geom.coeff === 1 ? '' : `${formatCoeff(geom.coeff)}*`}${atom(geom.baseStr)}^${a}`;
      return `${numPart} / (1 - ${atom(geom.baseStr)})`;
    }

    // 2. p-series: 1/k^p or c/k^p
    const pMatch = compact.match(
      new RegExp(`^(?:([+-]?\\d+(?:\\.\\d+)?)\\/)?${vEsc}\\^([+-]?\\d+(?:\\.\\d+)?)$`)
    );
    if (pMatch && pMatch[1] !== undefined) {
      const c = Number(pMatch[1]);
      const p = Number(pMatch[2]);
      if (p <= 1) {
        throw new RangeError(`symbolicSum: p-series diverges for p = ${p} <= 1`);
      }
      if (a < 1) {
        throw new RangeError('symbolicSum: p-series has a pole at k = 0');
      }
      let baseSum: string;
      if (p === 2) baseSum = 'pi^2 / 6';
      else if (p === 4) baseSum = 'pi^4 / 90';
      else if (p === 6) baseSum = 'pi^6 / 945';
      else baseSum = `zeta(${p})`;
      if (a > 1) {
        let prefix = 0;
        for (let k = 1; k < a; k++) prefix += Math.pow(k, -p);
        baseSum = `(${baseSum} - ${formatCoeff(prefix)})`;
      }
      return c === 1 ? baseSum : `${formatCoeff(c)} * (${baseSum})`;
    }

    // 3. Exponential series: 1/factorial(k) or x^k/factorial(k)
    const expMatch = compact.match(
      new RegExp(`^(?:(1)|([A-Za-z_][A-Za-z0-9_]*)\\^${vEsc})\\/factorial\\(${vEsc}\\)$`)
    );
    if (expMatch && a >= 0) {
      const xSym = expMatch[2] ?? '1';
      let base = `exp(${xSym})`;
      if (a > 0) {
        const subTerms: string[] = [];
        let fact = 1;
        for (let k = 0; k < a; k++) {
          if (k > 1) fact *= k;
          if (xSym === '1') subTerms.push(fact === 1 ? '1' : `1/${fact}`);
          else subTerms.push(k === 0 ? '1' : fact === 1 ? `${xSym}^${k}` : `${xSym}^${k}/${fact}`);
        }
        base = `${base} - (${subTerms.join(' + ')})`;
      }
      return base;
    }

    // 4. Alternating harmonic: (-1)^(k+1)/k, (-1)^(k-1)/k, (-1)^k/k
    const altMatch = compact.match(
      new RegExp(`^\\(-1\\)\\^(?:\\(${vEsc}([+-]1)\\)|${vEsc})\\/${vEsc}$`)
    );
    if (altMatch && a === 1) {
      return altMatch[1] ? 'log(2)' : '-log(2)';
    }

    // 5. Telescoping: 1/(k*(k+1))
    const teleMatch = compact.match(new RegExp(`^1\\/\\(${vEsc}\\*\\(${vEsc}\\+1\\)\\)$`));
    if (teleMatch && a >= 1) {
      return a === 1 ? '1' : `1/${a}`;
    }

    return definiteSum('symbolicSum', trimmed, variable, a, Infinity);
  }

  // Symbolic upper bound (hi.kind === 'sym')
  const n = hi.name;

  // 1. Expression free of summation variable -> c * (n - a + 1)
  const tree = parseTree(trimmed);
  if (tree !== null && !containsSymbol(tree, variable)) {
    const cnt = countExpr(a, n);
    if (trimmed === '1') return cnt;
    return `${atom(trimmed)} * ${cnt}`;
  }

  // 2. Polynomial in summation variable -> Faulhaber closed form
  const poly = readPolynomial(trimmed, variable);
  if (poly !== null && poly.length - 1 <= 5) {
    const terms: string[] = [];
    for (let p = poly.length - 1; p >= 0; p--) {
      const c = poly[p];
      if (c === 0) continue;
      const f = faulhaberTerm(p, n);
      if (c === 1) terms.push(f);
      else if (c === -1) terms.push(`-(${f})`);
      else terms.push(`${formatCoeff(c)}*(${f})`);
    }
    let offset = 0;
    if (a > 1) {
      for (let k = 1; k < a; k++) offset -= evalPolyAt(poly, k);
    } else if (a < 1) {
      for (let k = a; k <= 0; k++) offset += evalPolyAt(poly, k);
    }
    if (offset !== 0) {
      terms.push(formatCoeff(offset));
    }
    if (terms.length === 0) return '0';
    return terms.join(' + ').replace(/\+ -/g, '- ');
  }

  // 3. Geometric sum r^k from a to n
  const geom = matchGeometric(trimmed, variable);
  if (geom !== null) {
    if (geom.baseNum === 1) {
      const cnt = countExpr(a, n);
      return geom.coeff === 1 ? cnt : `${formatCoeff(geom.coeff)} * ${cnt}`;
    }
    const r = atom(geom.baseStr);
    const startTerm = a === 0 ? '1' : a === 1 ? r : `${r}^${a}`;
    const core = `(${r}^(${n} + 1) - ${startTerm}) / (${r} - 1)`;
    return geom.coeff === 1 ? core : `${formatCoeff(geom.coeff)} * ${core}`;
  }

  // 4. Telescoping 1/(k*(k+1)) from a to n
  if (compact === `1/(${variable}*(${variable}+1))` && a >= 1) {
    return a === 1 ? `${n} / (${n} + 1)` : `1/${a} - 1/(${n} + 1)`;
  }

  return definiteSum('symbolicSum', trimmed, variable, a, n);
}

/**
 * Compute a symbolic or closed-form product `∏_{k=lower}^{upper} expr`.
 *
 * Supports:
 * - Finite integer bounds (evaluates numerically via {@link symbolicProduct}).
 * - Symbolic upper bounds (e.g. `'n'`) for constants (`c -> c^(n - a + 1)`),
 *   factorials (`k -> factorial(n)`, `c*k -> c^n * factorial(n)`, `k^p -> factorial(n)^p`,
 *   `k + m -> factorial(n + m) / factorial(m)`), and telescoping products
 *   (`(k + 1)/k -> n + 1`, `k/(k + 1) -> 1/(n + 1)`, `1 - 1/k^2 -> (n + 1)/(2*n)`).
 * - Infinite products (`1 - 1/k^2` from 2 -> `'1/2'`, Wallis product `(4*k^2)/(4*k^2 - 1)` -> `'pi / 2'`).
 *
 * Any other factor with a symbolic or infinite bound goes to `symprod`.
 *
 * @param expr - Factor expression string
 * @param variable - Product index variable
 * @param lower - Lower bound (finite integer or numeric string)
 * @param upper - Upper bound (finite integer, `Infinity`, or symbolic variable name)
 * @returns Closed-form or numeric expression string
 */
export function symbolicProd(
  expr: string,
  variable: string,
  lower: SymbolicBound,
  upper: SymbolicBound
): string {
  if (typeof expr !== 'string' || typeof variable !== 'string') {
    throw new TypeError('symbolicProd: expr and variable must be strings');
  }
  const lo = classifyBound(lower, 'symbolicProd', 'lower bound');
  const hi = classifyBound(upper, 'symbolicProd', 'upper bound');
  if (lo.kind !== 'int') {
    throw new RangeError('symbolicProd: lower bound must be a finite integer');
  }
  const a = lo.value;
  const trimmed = expr.trim();

  // Finite numeric bounds
  if (hi.kind === 'int') {
    return String(symbolicProduct(trimmed, variable, a, hi.value));
  }

  const compact = trimmed.replace(/\s+/g, '');
  const vEsc = variable.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

  // Infinite upper bound
  if (hi.kind === 'inf') {
    if (compact === `1-1/${variable}^2` && a === 2) {
      return '1/2';
    }
    if (
      (compact === `(4*${variable}^2)/(4*${variable}^2-1)` ||
        compact === `4*${variable}^2/(4*${variable}^2-1)`) &&
      a === 1
    ) {
      return 'pi / 2';
    }
    return definiteProduct('symbolicProd', trimmed, variable, a, Infinity);
  }

  // Symbolic upper bound
  const n = hi.name;

  // 1. Constant expression free of variable -> c^(n - a + 1)
  const tree = parseTree(trimmed);
  if (tree !== null && !containsSymbol(tree, variable)) {
    if (trimmed === '1') return '1';
    if (trimmed === '0') return '0';
    return `${atom(trimmed)}^${countExpr(a, n)}`;
  }

  // 2. Bare variable k
  if (compact === variable) {
    if (a <= 0) return '0';
    if (a === 1) return `factorial(${n})`;
    return `factorial(${n}) / factorial(${a - 1})`;
  }

  // 3. Scaled variable c*k
  const scaled = compact.match(
    new RegExp(`^([+-]?\\d+(?:\\.\\d+)?|[A-Za-z_][A-Za-z0-9_]*)\\*${vEsc}$`)
  );
  if (scaled && scaled[1] !== variable) {
    if (a <= 0) return '0';
    const c = atom(scaled[1]);
    const factPart = a === 1 ? `factorial(${n})` : `factorial(${n}) / factorial(${a - 1})`;
    return `${c}^${countExpr(a, n)} * ${factPart}`;
  }

  // 4. Power k^p
  const powMatch = compact.match(new RegExp(`^${vEsc}\\^(\\d+)$`));
  if (powMatch) {
    const p = Number(powMatch[1]);
    if (p === 0) return '1';
    if (a <= 0) return '0';
    const factPart = a === 1 ? `factorial(${n})` : `(factorial(${n}) / factorial(${a - 1}))`;
    return p === 1 ? factPart : `${factPart}^${p}`;
  }

  // 5. Shifted k + m (positive integer m)
  const shiftMatch = compact.match(new RegExp(`^${vEsc}\\+(\\d+)$`));
  if (shiftMatch) {
    const m = Number(shiftMatch[1]);
    if (a + m <= 0) return '0';
    const lowerShift = a + m - 1;
    if (lowerShift === 0) return `factorial(${n} + ${m})`;
    return `factorial(${n} + ${m}) / factorial(${lowerShift})`;
  }

  // 6. Telescoping products
  if ((compact === `(${variable}+1)/${variable}` || compact === `1+1/${variable}`) && a >= 1) {
    return a === 1 ? `${n} + 1` : `(${n} + 1) / ${a}`;
  }
  if (compact === `${variable}/(${variable}+1)` && a >= 1) {
    return a === 1 ? `1 / (${n} + 1)` : `${a} / (${n} + 1)`;
  }
  if (compact === `1-1/${variable}^2` && a === 2) {
    return `(${n} + 1) / (2 * ${n})`;
  }

  return definiteProduct('symbolicProd', trimmed, variable, a, n);
}

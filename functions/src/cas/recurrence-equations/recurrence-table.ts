/**
 * Values and closed forms of recurrence equations.
 *
 * @packageDocumentation
 */

import {
  SX_ONE,
  SX_ZERO,
  type Sx,
  sxAdd,
  sxCall,
  sxDiv,
  sxExpand,
  sxHas,
  sxMul,
  sxNeg,
  sxNum,
  sxPow,
  sxReplaceSymbol,
  sxSubstitute,
  sxSym,
} from '../exact-expression/sx.js';
import { compileSx } from '../exact-expression/sx-compile.js';
import { polarPower, polarSx } from '../exact-expression/sx-polar.js';
import { evaluateSx, printSx, sxIsZero, sxToNumber } from '../exact-expression/sx-text.js';
import { sxCoefficients, sxSimplify } from '../exact-expression/sx-rational.js';
import { solveSymbolicLinear, solveSystem } from '../equation-solving/exact-system.js';
import { polynomialRadicals } from '../equation-solving/polynomial-radicals.js';
import { type RecurrenceProblem, readRecurrence, shiftName } from './recurrence-text.js';

/** Options of {@link RecurrenceTable}. */
export interface RecurrenceTableOptions {
  /** Return the exact values as text (default `false`: numbers). */
  exact?: boolean;
}

/** The highest shifts as functions of the lower ones. */
function explicitForm(problem: RecurrenceProblem, caller: string): Sx[] {
  const { names, orders, equations } = problem;
  if (equations.length !== names.length) {
    throw new RangeError(`${caller}: ${names.length} sequences need ${names.length} equations`);
  }
  const still = orders.indexOf(0);
  if (still >= 0) throw new RangeError(`${caller}: ${names[still]} has one shift only`);
  const tops = names.map((a, j) => shiftName(a, orders[j]));
  const found = solveSystem(equations, tops);
  if (found.length !== 1 || found[0].size !== tops.length) {
    throw new RangeError(`${caller}: the equations do not give one next value`);
  }
  return tops.map((t) => found[0].get(t) ?? SX_ZERO);
}

/**
 * The values of a sequence that a recurrence defines (Wolfram `RecurrenceTable`). The recurrence
 * can be nonlinear, of any order, or a system.
 *
 * @param equations - Recurrence and start values: `['a(n+1) = 3*a(n)', 'a(1) = 7']`
 * @param functions - The sequence name, or a list of them
 * @param range - `[index, first, last]`
 * @param options - `{ exact: true }` returns exact values as text
 * @returns The values for `first..last`; for a list of names, one list of values per name
 * @throws RangeError when a start value is missing
 *
 * @example
 * RecurrenceTable(['a(n+1) = 3*a(n)', 'a(1) = 7'], 'a', ['n', 1, 5]);
 * // => [7, 21, 63, 189, 567]
 */
export function RecurrenceTable(
  equations: string | readonly string[],
  functions: string,
  range: readonly [string, number, number],
  options?: { exact?: false }
): number[];
export function RecurrenceTable(
  equations: string | readonly string[],
  functions: string,
  range: readonly [string, number, number],
  options: { exact: true }
): string[];
export function RecurrenceTable(
  equations: string | readonly string[],
  functions: string | readonly string[],
  range: readonly [string, number, number],
  options?: RecurrenceTableOptions
): number[] | string[] | number[][] | string[][];
export function RecurrenceTable(
  equations: string | readonly string[],
  functions: string | readonly string[],
  range: readonly [string, number, number],
  options: RecurrenceTableOptions = {}
): number[] | string[] | number[][] | string[][] {
  const caller = 'RecurrenceTable';
  if (!Array.isArray(range) || range.length !== 3) {
    throw new TypeError(`${caller}: the range must be [index, first, last]`);
  }
  const [index, first, last] = range as [string, number, number];
  if (!Number.isInteger(first) || !Number.isInteger(last) || last < first) {
    throw new RangeError(`${caller}: the range needs integers first <= last`);
  }
  const problem = readRecurrence(equations, functions, index, caller);
  const { names, orders, variable: n, start } = problem;
  const next = explicitForm(problem, caller);
  const tables = names.map(() => new Map<number, Sx>());
  for (const q of start) tables[names.indexOf(q.fn)].set(q.index, q.value);
  names.forEach((a, j) => {
    if (tables[j].size === 0) throw new RangeError(`${caller}: ${a} has no start value`);
  });
  const base = tables.map((t) => Math.min(...t.keys()));
  names.forEach((a, j) => {
    for (let k = 0; k < orders[j]; k++) {
      if (!tables[j].has(base[j] + k)) {
        throw new RangeError(`${caller}: the start value ${a}(${base[j] + k}) is missing`);
      }
    }
  });
  const late = base.findIndex((b) => b > first);
  if (late >= 0) {
    throw new RangeError(`${caller}: ${names[late]}(${first}) lies before the first start value`);
  }
  const slots = names.flatMap((_, j) =>
    Array.from({ length: orders[j] }, (_, k) => [j, k] as const)
  );
  const shiftNames = slots.map(([j, k]) => shiftName(names[j], k));
  // Row m gives a_j(m + order_j) from a_j(m + k), k < order_j.
  const from = Math.max(...base);
  names.forEach((a, j) => {
    for (let m = base[j]; m < from + orders[j]; m++) {
      if (!tables[j].has(m))
        throw new RangeError(`${caller}: the start value ${a}(${m}) is missing`);
    }
  });
  const collect = <T>(values: readonly ReadonlyMap<number, T>[]): T[] | T[][] => {
    const out = values.map((t, j) =>
      Array.from({ length: last - first + 1 }, (_, k) => {
        const v = t.get(first + k);
        if (v === undefined)
          throw new RangeError(`${caller}: ${names[j]}(${first + k}) is unknown`);
        return v;
      })
    );
    return typeof functions === 'string' ? out[0] : out;
  };
  if (options.exact === true) {
    for (let m = from; m <= last; m++) {
      const values = new Map<string, Sx>([[n, sxNum(m)]]);
      slots.forEach(([j, k], i) => values.set(shiftNames[i], tables[j].get(m + k) ?? SX_ZERO));
      names.forEach((_, j) => {
        if (!tables[j].has(m + orders[j])) {
          tables[j].set(m + orders[j], sxSimplify(sxSubstitute(next[j], values)));
        }
      });
    }
    return collect(tables.map((t) => new Map([...t].map(([k, v]) => [k, printSx(v)])))) as
      string[] | string[][];
  }
  const rules = next.map((e) => compileSx(e, [n, ...shiftNames], caller));
  const numbers = tables.map(
    (t, j) =>
      new Map(
        [...t].map(([k, v]) => {
          const value = sxToNumber(v);
          if (value === null) {
            throw new RangeError(
              `${caller}: the start value ${names[j]}(${k}) must be a real number`
            );
          }
          return [k, value] as [number, number];
        })
      )
  );
  const row = new Array<number>(slots.length + 1).fill(0);
  for (let m = from; m <= last; m++) {
    row[0] = m;
    slots.forEach(([j, k], i) => (row[i + 1] = numbers[j].get(m + k) ?? NaN));
    names.forEach((_, j) => {
      if (!numbers[j].has(m + orders[j])) numbers[j].set(m + orders[j], rules[j](row));
    });
  }
  return collect(numbers) as number[] | number[][];
}

// ---------------------------------------------------------------------------
// Closed forms
// ---------------------------------------------------------------------------

interface PowerTerm {
  readonly base: Sx;
  readonly degree: number;
}

/** Read `sum P(n)*b^n`: the bases with the degrees of their polynomials, or null. */
function readPowerTerms(g: Sx, n: string): PowerTerm[] | null {
  const out = new Map<string, PowerTerm>();
  const wide = sxExpand(g);
  for (const term of wide.kind === 'add' ? wide.terms : [wide]) {
    let base: Sx = SX_ONE;
    let rest: Sx = SX_ONE;
    for (const f of term.kind === 'mul' ? term.factors : [term]) {
      const power =
        f.kind === 'pow' && !sxHas(f.base, n)
          ? { b: f.base, e: f.exp }
          : f.kind === 'call' && f.fn === 'exp'
            ? { b: sxCall('exp', SX_ONE), e: f.args[0] }
            : null;
      const line = power === null || !sxHas(power.e, n) ? null : sxCoefficients(power.e, n);
      if (power !== null && line !== null && line.length === 2) {
        base = sxMul(base, sxPow(power.b, line[1]));
        rest = sxMul(rest, sxPow(power.b, line[0]));
      } else rest = sxMul(rest, f);
    }
    const poly = sxCoefficients(rest, n);
    if (poly === null || sxHas(base, n)) return null;
    const b = sxSimplify(base);
    const old = out.get(b.key);
    out.set(b.key, { base: b, degree: Math.max(old?.degree ?? 0, poly.length - 1) });
  }
  return [...out.values()];
}

/** The result of {@link solveRecurrence}. */
export interface RecurrenceSolution {
  /** `a(n)` as text, with `C1, C2, ...` when start values are missing. */
  readonly expression: string;
  /** The names of the free constants. */
  readonly constants: readonly string[];
}

/**
 * Solve a linear recurrence in closed form (MATLAB `solveRecurrence`).
 *
 * Handles constant coefficients with characteristic roots that have a radical form and a right
 * side that is a sum of polynomials times powers `b^n`, and first-order equations
 * `a(n+1) = r*n^k...*a(n)` whose ratio is a product of linear factors of `n`.
 *
 * @param equations - Recurrence and start values: `['f(n+2) = f(n+1) + f(n)', 'f(0) = 0', 'f(1) = 1']`
 * @param func - The sequence name
 * @param variable - The index (default `'n'`)
 * @throws RangeError when no closed form is found
 *
 * @example
 * solveRecurrence(['a(n+1) = 2*a(n) + 1', 'a(0) = 0'], 'a').expression; // => '2^n - 1'
 */
export function solveRecurrence(
  equations: string | readonly string[],
  func: string,
  variable = 'n'
): RecurrenceSolution {
  const caller = 'solveRecurrence';
  const problem = readRecurrence(equations, func, variable, caller);
  if (problem.names.length !== 1 || problem.equations.length !== 1) {
    throw new RangeError(`${caller}: give one recurrence equation for one sequence`);
  }
  const [a] = problem.names;
  const n = sxSym(problem.variable);
  const order = problem.orders[0];
  let rest = problem.equations[0];
  const c: Sx[] = [];
  for (let k = 0; k <= order; k++) {
    const q = sxCoefficients(rest, shiftName(a, k));
    if (q === null || q.length > 2 || (q.length === 2 && /_s\d+_/.test(printSx(q[1])))) {
      throw new RangeError(`${caller}: the recurrence is not linear`);
    }
    c.push(q[1] ?? SX_ZERO);
    rest = q[0];
  }
  const g = sxNeg(rest);
  if (order === 0) throw new RangeError(`${caller}: the equation holds one shift only`);
  const ratios = c.map((v) => sxSimplify(sxDiv(v, c[order])));
  const basis: Sx[] = [];
  let extra: Sx = SX_ZERO;
  if (ratios.every((v) => !sxHas(v, problem.variable))) {
    const found = polynomialRadicals(ratios);
    if (found.unresolved.length > 0) {
      throw new RangeError(`${caller}: the characteristic roots have no radical form`);
    }
    const right = sxSimplify(sxDiv(g, c[order]));
    for (const { value, mult } of found.roots) {
      const im = sxHas(value, 'i') ? evaluateSx(value).im : 0;
      if (im < 0) continue;
      if (sxIsZero(value)) throw new RangeError(`${caller}: the coefficient of ${a}(n) is zero`);
      const power = im > 0 ? polarPower(polarSx(value), n) : [sxPow(value, n)];
      for (let k = 0; k < mult; k++) {
        for (const part of im > 0 ? (['re', 'im'] as const) : (['re'] as const)) {
          basis.push(sxMul(sxPow(n, sxNum(k)), power[part === 'im' ? 1 : 0]));
        }
      }
    }
    if (!sxIsZero(right)) extra = particular(ratios, right, problem.variable, caller);
  } else if (order === 1 && sxIsZero(g)) {
    basis.push(hypergeometricTerm(sxNeg(ratios[0]), problem.variable, caller));
  } else {
    throw new RangeError(`${caller}: no closed form for these variable coefficients`);
  }
  const names = basis.map((_, k) => `C${k + 1}`);
  const at = (e: Sx, m: number): Sx => sxSimplify(sxReplaceSymbol(e, problem.variable, sxNum(m)));
  let values: Sx[] = names.map((v) => sxSym(v));
  if (problem.start.length > 0) {
    const fit = solveSymbolicLinear(
      problem.start.map((q) => basis.map((b) => at(b, q.index))),
      problem.start.map((q) => sxSimplify(sxAdd(q.value, sxNeg(at(extra, q.index))))),
      names
    );
    if (fit.values === null)
      throw new RangeError(`${caller}: the start values contradict the equation`);
    values = fit.values;
  }
  const e = sxAdd(...basis.map((b, k) => sxMul(values[k], b)), extra);
  const text = printSx(sxSimplify(e));
  return { expression: text, constants: names.filter((v) => sxHas(e, v)) };
}

/** A particular solution `sum n^(s + k)*b^n` from the values at `n = 0, 1, ...`. */
function particular(ratios: readonly Sx[], g: Sx, n: string, caller: string): Sx {
  const terms = readPowerTerms(g, n);
  if (terms === null) {
    throw new RangeError(`${caller}: the right side must be a sum of polynomials times powers`);
  }
  const N = sxSym(n);
  const forms = terms.flatMap(({ base, degree }) => {
    // The multiplicity of the base as a characteristic root.
    let s = 0;
    let poly = [...ratios];
    while (
      poly.length > 1 &&
      sxIsZero(sxAdd(...poly.map((v, k) => sxMul(v, sxPow(base, sxNum(k))))))
    ) {
      s++;
      poly = poly.slice(1).map((v, k) => sxMul(v, sxNum(k + 1)));
    }
    return Array.from({ length: degree + 1 }, (_, k) =>
      sxMul(sxPow(N, sxNum(s + k)), sxPow(base, N))
    );
  });
  const at = (e: Sx, m: number): Sx =>
    m === 0 && e.kind === 'pow' ? sxReplaceSymbol(e, n, SX_ZERO) : sxReplaceSymbol(e, n, sxNum(m));
  const rows = forms.map((_, m) =>
    forms.map((f) => sxAdd(...ratios.map((r, k) => sxMul(r, at(f, m + 1 + k)))))
  );
  const fit = solveSymbolicLinear(
    rows,
    forms.map((_, m) => at(g, m + 1)),
    forms.map((_, k) => `q${k}_`)
  );
  if (fit.values === null || fit.free.length > 0) {
    throw new RangeError(`${caller}: no particular solution was found`);
  }
  const values = fit.values;
  return sxAdd(...forms.map((f, k) => sxMul(values[k], f)));
}

/** `prod r(k), k = 0..n-1` for a ratio of products of linear factors. */
function hypergeometricTerm(ratio: Sx, n: string, caller: string): Sx {
  const N = sxSym(n);
  const text = sxSimplify(ratio);
  const parts = text.kind === 'mul' ? text.factors : [text];
  const out: Sx[] = [];
  for (const p of parts) {
    const [base, e] = p.kind === 'pow' ? [p.base, p.exp] : [p, SX_ONE];
    if (!sxHas(p, n)) {
      out.push(sxPow(p, N));
      continue;
    }
    const line = sxHas(e, n) ? null : sxCoefficients(base, n);
    if (line === null || line.length < 2) {
      throw new RangeError(`${caller}: the ratio a(n+1)/a(n) is not a product of linear factors`);
    }
    const found = polynomialRadicals(line);
    if (found.unresolved.length > 0) {
      throw new RangeError(`${caller}: the ratio a(n+1)/a(n) does not split into linear factors`);
    }
    // prod (lead*(k - r)) = lead^n*gamma(n - r)/gamma(-r)
    out.push(sxPow(line[line.length - 1], sxMul(e, N)));
    for (const { value, mult } of found.roots) {
      out.push(sxPow(sxCall('gamma', sxSimplify(sxAdd(N, sxNeg(value)))), sxMul(sxNum(mult), e)));
    }
  }
  return sxMul(...out);
}

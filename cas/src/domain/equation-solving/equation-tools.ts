/**
 * Rearranging equations: isolate a term, invert a function, read a linear system, find poles.
 *
 * @packageDocumentation
 */

import {
  type Sx,
  sxAdd,
  sxFreeSymbols,
  sxHas,
  sxMul,
  sxNum,
  sxPow,
  sxReplaceKeys,
  sxReplaceSymbol,
  sxSub,
  sxSym,
} from '../exact-expression/sx.js';
import {
  evaluateSx,
  parseEquationSx,
  parseSx,
  printSx,
  requireVariable,
  sxIsZero,
  toSx,
} from '../exact-expression/sx-text.js';
import { sxNumerDenom, sxSimplify } from '../exact-expression/sx-rational.js';
import { expandAt, compareRat } from '../exact-expression/puiseux.js';
import { NoExactSolutionError, type SolutionSet, solveEquation } from './exact-solve.js';
import { readLinear, solveSymbolicLinear } from './exact-system.js';
import { isRealConstant, orderConstants } from './polynomial-radicals.js';

/** All solutions of an equation in display order, with the first member of each family. */
function orderedRoots(found: SolutionSet): Sx[] {
  return orderConstants([...found.roots, ...found.families.map((f) => f.base)]);
}

/** Options of {@link isolate}. */
export interface IsolateOptions {
  /** Return every solution in place of one. Default false. */
  all?: boolean;
}

/**
 * Rearrange an equation so that one variable or function call stands alone on the left side
 * (MATLAB `isolate`).
 *
 * @param equation - Equation `lhs = rhs`, or an expression that is set to zero
 * @param target - The variable or the subexpression to isolate, such as `'x'` or `'f(t)'`
 * @param options - `all: true` returns every rearranged equation
 * @returns `'target = rhs'`. With several solutions this is one of them: the largest real one, or
 *   the first one when the solutions hold parameters. A periodic solution is its principal value.
 * @throws RangeError when the equation has no solution or no exact form
 *
 * @example
 * isolate('a*x + b = c', 'x')                // => 'x = (c - b)/a'
 * isolate('x^2 = 2', 'x', { all: true })     // => ['x = -sqrt(2)', 'x = sqrt(2)']
 * isolate('m*sin(q) = k*sin(q) + 3', 'sin(q)') // => 'sin(q) = 3/(m - k)'
 */
export function isolate(equation: string, target: string, options: { all: true }): string[];
export function isolate(equation: string, target: string, options?: { all?: false }): string;
export function isolate(
  equation: string,
  target: string,
  options: IsolateOptions = {}
): string | string[] {
  const e = parseEquationSx(equation, 'isolate');
  const goal = toSx(target, 'isolate', 'target');
  if (goal.kind === 'num' || goal.kind === 'add' || goal.kind === 'mul') {
    throw new TypeError('isolate: the target must be a variable, a function call or a power');
  }
  const name = goal.kind === 'sym' ? goal.name : 'isolated_';
  const own = goal.kind === 'sym' ? e : sxReplaceKeys(e, new Map([[goal.key, sxSym(name)]]));
  if (!sxHas(own, name)) {
    throw new RangeError(`isolate: the equation does not contain ${target}`);
  }
  const found = solveEquation(own, name);
  if (found.identity) throw new RangeError('isolate: every value solves the equation');
  const roots = orderedRoots(found);
  if (roots.length === 0) {
    throw new RangeError(
      found.unresolved.length > 0
        ? 'isolate: the solutions have no closed form'
        : 'isolate: the equation has no solution'
    );
  }
  const show = (r: Sx): string => `${printSx(goal)} = ${printSx(r)}`;
  if (options.all === true) return roots.map(show);
  const real = roots.filter((r) => isRealConstant(r) === true);
  return show(real[real.length - 1] ?? roots[0]);
}

/**
 * The inverse of a function (MATLAB `finverse`): `g` with `g(f(x)) = x`.
 *
 * @param expr - The function as an expression
 * @param variable - Its variable; default: the only symbol of the expression, or `'x'`
 * @returns The inverse as an expression in the same variable. When `f` is not one-to-one, this
 *   is the branch that returns the largest `x`, for example `sqrt(x)` for `x^2`, and the
 *   principal value for `sin`, `cos` and `tan`.
 * @throws RangeError when no inverse with a closed form exists
 *
 * @example
 * finverse('exp(2*x) + 1')      // => 'log(x - 1)/2'
 * finverse('(x + 1)/(x - 1)')   // => '(x + 1)/(x - 1)'
 */
export function finverse(expr: string, variable?: string): string {
  const e = toSx(expr, 'finverse');
  let x = variable;
  if (x === undefined) {
    const names = [...sxFreeSymbols(e)].filter((v) => v !== 'pi' && v !== 'i');
    x = names.length === 1 ? names[0] : 'x';
  }
  x = requireVariable(x, 'finverse');
  if (!sxHas(e, x)) throw new RangeError(`finverse: the expression does not depend on ${x}`);
  const y = 'inverse_';
  let found: SolutionSet;
  try {
    found = solveEquation(sxSub(e, sxSym(y)), x);
  } catch (error) {
    if (error instanceof NoExactSolutionError) {
      throw new RangeError(`finverse: no closed form was found: ${error.message}`);
    }
    throw error;
  }
  const branches = [...found.roots, ...found.families.map((f) => f.base)];
  if (branches.length === 0) throw new RangeError('finverse: no closed form was found');
  const name = x;
  // Compare the branches at values that the function takes.
  const scores = branches.map((b) => {
    let hits = 0;
    let size = 0;
    for (const at of [0.31, 0.83, 1.37, 2.21, 5.3]) {
      const scope: Record<string, number> = {};
      for (const s of sxFreeSymbols(e)) scope[s] = s === name ? at : 1.31;
      try {
        const value = evaluateSx(e, scope);
        const back = evaluateSx(b, { ...scope, [y]: value });
        if (Math.abs(back.im) > 1e-9) continue;
        size += back.re;
        if (Math.abs(back.re - at) < 1e-9 * Math.max(1, at)) hits++;
      } catch {
        // The branch is not defined there.
      }
    }
    return { b, hits, size };
  });
  scores.sort((p, q) => Number(q.hits > 0) - Number(p.hits > 0) || q.size - p.size);
  return printSx(sxSimplify(sxReplaceSymbol(scores[0].b, y, sxSym(name))));
}

/** One pole of an expression. */
export interface PoleResult {
  /** The poles as exact text, real ones first in ascending order. */
  poles: string[];
  /** The order of each pole. */
  orders: number[];
  /** The residue at each pole as exact text. */
  residues: string[];
}

/**
 * Poles of an expression with their orders and residues (MATLAB `poles`).
 *
 * The zeros of the denominator are found exactly. The Laurent series at each one gives the order
 * and the residue, so a removable zero such as 0 for `sin(x)/x` is left out.
 *
 * @param expr - Expression
 * @param variable - Name of the variable
 * @param interval - Optional `[low, high]`: keep the real poles inside. Needed for an expression
 *   with infinitely many poles, such as `tan(x)`
 * @throws RangeError when a zero of the denominator has no exact form, when the poles repeat and
 *   no interval is given, and for `gamma`, `polygamma` and `zeta`
 *
 * @example
 * poles('1/(x*(x - 1)^2)', 'x') // => { poles: ['0', '1'], orders: [1, 2], residues: ['1', '-1'] }
 */
export function poles(
  expr: string,
  variable: string,
  interval?: readonly [number, number]
): PoleResult {
  const x = requireVariable(variable, 'poles');
  let e = toSx(expr, 'poles');
  if (interval !== undefined && (interval.length !== 2 || !(interval[0] < interval[1]))) {
    throw new RangeError('poles: the interval must be [low, high] with low < high');
  }
  // tan, cot, sec, csc and their hyperbolic forms have poles of their own.
  e = quotientForm(e, x);
  const { den } = sxNumerDenom(e);
  if (
    callsOf(e, x).some((fn) => ['gamma', 'digamma', 'polygamma', 'factorial', 'zeta'].includes(fn))
  ) {
    throw new RangeError(
      'poles: the poles of gamma, polygamma and zeta functions are not supported'
    );
  }
  if (interval === undefined && callsOf(den, x).some((fn) => /^(exp|sinh|cosh)$/.test(fn))) {
    throw new RangeError(
      'poles: an exponential in the denominator can repeat its zeros along the imaginary axis; ' +
        'give an interval to find the real poles'
    );
  }
  const found = sxHas(den, x)
    ? solveEquation(den, x)
    : { roots: [], families: [], unresolved: [], multiplicities: [], identity: false };
  if (found.unresolved.length > 0) {
    throw new RangeError('poles: a zero of the denominator has no radical form');
  }
  const points = [...found.roots];
  for (const f of found.families) {
    if (interval === undefined) {
      throw new RangeError('poles: the poles repeat with a period; give an interval');
    }
    const base = evaluateSx(f.base).re;
    const step = evaluateSx(f.period).re;
    const last = Math.floor((interval[1] - base) / step + 1e-9);
    const first = Math.ceil((interval[0] - base) / step - 1e-9);
    if (last - first > 1000) throw new RangeError('poles: the interval holds too many poles');
    for (let k = first; k <= last; k++) points.push(sxAdd(f.base, sxMul(sxNum(k), f.period)));
  }
  const kept = orderConstants(points).filter((p) => {
    if (interval === undefined) return true;
    if (isRealConstant(p) !== true) return false;
    const v = evaluateSx(p).re;
    return v >= interval[0] - 1e-12 && v <= interval[1] + 1e-12;
  });
  const out: PoleResult = { poles: [], orders: [], residues: [] };
  const t = 't_pole_';
  for (const p of kept) {
    const local = sxReplaceSymbol(e, x, sxAdd(p, sxSym(t)));
    const s = expandAt(local, t, { num: 1n, den: 1n });
    const lead = s.terms.find((term) => !sxIsZero(term.c));
    if (lead === undefined || lead.e.num >= 0n) continue;
    if (lead.e.den !== 1n)
      throw new RangeError(`poles: ${printSx(p)} is a branch point, not a pole`);
    const residue = s.terms.find((term) => compareRat(term.e, { num: -1n, den: 1n }) === 0);
    out.poles.push(printSx(p));
    out.orders.push(Number(-lead.e.num));
    out.residues.push(residue === undefined ? '0' : printSx(sxSimplify(residue.c)));
  }
  return out;
}

/** The names of the functions of `x` in an expression; a moving power counts as `exp`. */
function callsOf(e: Sx, x: string): string[] {
  if (!sxHas(e, x)) return [];
  switch (e.kind) {
    case 'add':
      return e.terms.flatMap((t) => callsOf(t, x));
    case 'mul':
      return e.factors.flatMap((t) => callsOf(t, x));
    case 'pow':
      return [...(sxHas(e.exp, x) ? ['exp'] : []), ...callsOf(e.base, x)];
    case 'call':
      return [e.fn, ...e.args.flatMap((t) => callsOf(t, x))];
    default:
      return [];
  }
}

const QUOTIENTS: Readonly<Record<string, readonly [string | null, string]>> = {
  tan: ['sin', 'cos'],
  cot: ['cos', 'sin'],
  sec: [null, 'cos'],
  csc: [null, 'sin'],
  tanh: ['sinh', 'cosh'],
  coth: ['cosh', 'sinh'],
  sech: [null, 'cosh'],
  csch: [null, 'sinh'],
};

function quotientForm(e: Sx, x: string): Sx {
  if (!sxHas(e, x)) return e;
  if (e.kind === 'call' && Object.hasOwn(QUOTIENTS, e.fn)) {
    const [up, down] = QUOTIENTS[e.fn];
    const u = printSx(quotientForm(e.args[0], x));
    return parseSx(`${up === null ? '1' : `${up}(${u})`}/${down}(${u})`);
  }
  switch (e.kind) {
    case 'add':
      return sxAdd(...e.terms.map((t) => quotientForm(t, x)));
    case 'mul':
      return sxMul(...e.factors.map((t) => quotientForm(t, x)));
    case 'pow':
      return sxPow(quotientForm(e.base, x), quotientForm(e.exp, x));
    default:
      return e;
  }
}

/** The linear system `A*x = b`. */
export interface EquationMatrix {
  /** Coefficient matrix as exact text. */
  A: string[][];
  /** Right side as exact text. */
  b: string[];
  /** The unknowns, in the order of the columns. */
  variables: string[];
}

function readList(value: unknown, caller: string, what: string): string[] {
  const list = typeof value === 'string' ? [value] : value;
  if (!Array.isArray(list) || list.length === 0 || list.some((v) => typeof v !== 'string')) {
    throw new TypeError(`${caller}: ${what} must be a string or a non-empty list of strings`);
  }
  return list as string[];
}

/** The symbols of the equations in alphabetical order. */
function symbolsOf(list: readonly Sx[]): string[] {
  const names = new Set<string>();
  for (const e of list) sxFreeSymbols(e, names);
  names.delete('pi');
  names.delete('i');
  return [...names].sort();
}

/**
 * Write linear equations as `A*x = b` (MATLAB `equationsToMatrix`).
 *
 * @param equations - One equation or a list
 * @param variables - The unknowns; default: every symbol in alphabetical order
 * @returns Exact text entries; other symbols stay as parameters
 * @throws RangeError when an equation is not linear in the unknowns
 *
 * @example
 * equationsToMatrix(['2*x + a*y = 1', 'x - y = b'], ['x', 'y'])
 * // => { A: [['2', 'a'], ['1', '-1']], b: ['1', 'b'], variables: ['x', 'y'] }
 */
export function equationsToMatrix(
  equations: string | readonly string[],
  variables?: string | readonly string[]
): EquationMatrix {
  const caller = 'equationsToMatrix';
  const list = readList(equations, caller, 'equations').map((e) => parseEquationSx(e, caller));
  const names =
    variables === undefined ? symbolsOf(list) : readList(variables, caller, 'variables');
  names.forEach((v) => requireVariable(v, caller));
  if (new Set(names).size !== names.length) throw new RangeError(`${caller}: a variable repeats`);
  const linear = readLinear(list, names);
  if (linear === null) {
    throw new RangeError(`${caller}: an equation is not linear in ${names.join(', ')}`);
  }
  return {
    A: linear.A.map((row) => row.map((v) => printSx(sxSimplify(v)))),
    b: linear.b.map((v) => printSx(sxSimplify(v))),
    variables: names,
  };
}

/** Result of {@link symLinsolve}. */
export interface SymbolicLinearSolution {
  /** The solution as exact text. */
  x: string[];
  /** The names of the free parameters `t1, t2, ...` in `x`; empty for a unique solution. */
  parameters: string[];
}

/**
 * Solve a linear system with symbolic entries exactly (MATLAB `linsolve` for symbolic input). The
 * numeric solver is `linsolve`.
 *
 * @param A - Matrix of numbers and expression strings; it need not be square
 * @param b - Right side
 * @returns The exact solution. A system with more unknowns than independent equations gets free
 *   parameters.
 * @throws RangeError when the system has no solution or the sizes do not match
 *
 * @example
 * symLinsolve([['a', 1], [1, 'a']], [1, 0]).x // => ['a/(a^2 - 1)', '-1/(a^2 - 1)']
 */
export function symLinsolve(
  A: ReadonlyArray<ReadonlyArray<string | number>>,
  b: ReadonlyArray<string | number>
): SymbolicLinearSolution {
  const caller = 'symLinsolve';
  if (!Array.isArray(A) || A.length === 0 || !A.every((r) => Array.isArray(r) && r.length > 0)) {
    throw new TypeError(`${caller}: A must be a non-empty matrix`);
  }
  if (!Array.isArray(b)) throw new TypeError(`${caller}: b must be a list`);
  const n = A[0].length;
  if (A.some((r) => r.length !== n) || b.length !== A.length) {
    throw new RangeError(`${caller}: A must be rectangular and b must have one entry per row`);
  }
  const rows = A.map((r: ReadonlyArray<string | number>) =>
    r.map((v) => toSx(v, caller, 'an entry of A'))
  );
  const right = b.map((v) => toSx(v, caller, 'an entry of b'));
  const taken = new Set(symbolsOf([...rows.flat(), ...right]));
  const names: string[] = [];
  for (let k = 1; names.length < n; k++) if (!taken.has(`t${k}`)) names.push(`t${k}`);
  const columns = Array.from({ length: n }, (_, i) => `column_${i}_`);
  const { values, free } = solveSymbolicLinear(rows, right, columns);
  if (values === null) throw new RangeError(`${caller}: the system has no solution`);
  const parameters = free.map((_, i) => names[i]);
  const x = values.map((v) =>
    printSx(free.reduce((e, c, i) => sxReplaceSymbol(e, columns[c], sxSym(names[i])), v))
  );
  return { x, parameters };
}

/** Result of {@link findDecoupledBlocks}. */
export interface DecoupledBlocks {
  /** Positions of the equations of each block, counted from 0. */
  equationBlocks: number[][];
  /** Positions of the variables of each block, counted from 0. */
  variableBlocks: number[][];
}

/**
 * Split a system of equations into blocks that can be solved one after the other (MATLAB
 * `findDecoupledBlocks`): block `k` holds only variables of the blocks `1..k`.
 *
 * Equations and variables are matched, and the strongly connected parts of the dependency graph
 * are the blocks.
 *
 * @param equations - Square system: as many equations as variables
 * @param variables - Names, such as `'x'` or `'x(t)'`. A derivative (`x'`, `diff(x(t), t)`)
 *   counts as its function.
 * @returns Blocks of positions counted from 0 (MATLAB counts from 1)
 * @throws RangeError when the system is not square or no complete matching exists
 *
 * @example
 * findDecoupledBlocks(['x + y = 1', 'y = 2'], ['x', 'y'])
 * // => { equationBlocks: [[1], [0]], variableBlocks: [[1], [0]] }
 */
export function findDecoupledBlocks(
  equations: readonly string[],
  variables: readonly string[]
): DecoupledBlocks {
  const caller = 'findDecoupledBlocks';
  const list = readList(equations, caller, 'equations');
  const names = readList(variables, caller, 'variables').map((v) =>
    requireVariable(v.replace(/\(.*\)\s*$/, '').trim(), caller)
  );
  const n = list.length;
  if (names.length !== n) {
    throw new RangeError(`${caller}: the system needs as many equations as variables`);
  }
  const uses = list.map((text) => {
    const words = new Set(text.match(/[A-Za-z_][A-Za-z0-9_]*/g) ?? []);
    return names.flatMap((v, j) => (words.has(v) ? [j] : []));
  });
  // Match each equation with one variable (augmenting paths).
  const equationOf = new Array<number>(n).fill(-1);
  const place = (i: number, seen: Set<number>): boolean => {
    for (const j of uses[i]) {
      if (seen.has(j)) continue;
      seen.add(j);
      if (equationOf[j] < 0 || place(equationOf[j], seen)) {
        equationOf[j] = i;
        return true;
      }
    }
    return false;
  };
  for (let i = 0; i < n; i++) {
    if (!place(i, new Set())) {
      throw new RangeError(`${caller}: the equations do not determine the variables`);
    }
  }
  const variableOf = new Array<number>(n);
  equationOf.forEach((i, j) => (variableOf[i] = j));
  // Tarjan: a component is complete after every component that it depends on.
  const index = new Array<number>(n).fill(-1);
  const low = new Array<number>(n).fill(0);
  const stack: number[] = [];
  const out: DecoupledBlocks = { equationBlocks: [], variableBlocks: [] };
  let count = 0;
  const visit = (i: number): void => {
    index[i] = low[i] = count++;
    stack.push(i);
    for (const j of uses[i]) {
      const k = equationOf[j];
      if (index[k] < 0) {
        visit(k);
        low[i] = Math.min(low[i], low[k]);
      } else if (stack.includes(k)) low[i] = Math.min(low[i], index[k]);
    }
    if (low[i] === index[i]) {
      const block = stack.splice(stack.indexOf(i)).sort((a, b) => a - b);
      out.equationBlocks.push(block);
      out.variableBlocks.push(block.map((k) => variableOf[k]).sort((a, b) => a - b));
    }
  };
  for (let i = 0; i < n; i++) if (index[i] < 0) visit(i);
  return out;
}

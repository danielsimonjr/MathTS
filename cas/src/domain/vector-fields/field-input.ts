/**
 * Reading of the arguments of the symbolic vector calculus functions (#1619).
 *
 * @packageDocumentation
 */
import { exactDefiniteIntegral } from '../antiderivative-rules/definite-integral.js';
import {
  exCancel,
  exCommonFactor,
  exCompile,
  exExpand,
  exSimplify,
  exTransform,
} from '../calculus-kernel/ex-calculus.js';
import { exParse, exText } from '../calculus-kernel/ex-text.js';
import {
  EX_ONE,
  EX_TWO,
  exFn,
  exInt,
  exMul,
  exPow,
  exRat,
  exSize,
  exSqrt,
  exSub,
  exSymbols,
  exWalk,
  type Ex,
} from '../calculus-kernel/ex.js';
import { exInfinitySign } from '../calculus-kernel/ex-limits.js';
import { quadValue } from '../../../../functions/src/numeric/quadrature/adaptive-quad.js';
import type { SymInput } from '../symbolic-toolbox/expr-string.js';

const IDENTIFIER = /^[A-Za-z_][A-Za-z0-9_]*$/;

/** Check a variable name. */
export function variableName(v: unknown, caller: string): string {
  if (typeof v !== 'string' || !IDENTIFIER.test(v)) {
    throw new TypeError(`${caller}: expected a variable name, got ${describeInput(v)}`);
  }
  return v;
}

/** Check a non-empty list of distinct variable names. */
export function variableNames(vars: unknown, caller: string): string[] {
  if (!Array.isArray(vars) || vars.length === 0) {
    throw new TypeError(`${caller}: expected a non-empty array of variable names`);
  }
  const names = vars.map((v) => variableName(v, caller));
  if (new Set(names).size !== names.length) {
    throw new RangeError(`${caller}: the variable names must be distinct`);
  }
  return names;
}

/** Read a list of expressions of the length `n` (any length above 0 without `n`). */
export function expressionList(input: unknown, caller: string, n?: number): Ex[] {
  if (!Array.isArray(input) || input.length === 0) {
    throw new TypeError(`${caller}: expected a non-empty array of expressions`);
  }
  if (n !== undefined && input.length !== n) {
    throw new RangeError(`${caller}: expected ${n} expressions, got ${input.length}`);
  }
  return input.map((e) => exParse(e as SymInput, caller));
}

/** A short text for a value in an error message. */
export function describeInput(v: unknown): string {
  return v === null ? 'null' : Array.isArray(v) ? 'an array' : `${typeof v} ${String(v)}`;
}

/** The text of a simplified expression. */
export function simpleText(e: Ex): string {
  return exText(shortest(e));
}

/** The shortest of the usual forms of `e`. */
export function shortest(e: Ex): Ex {
  const forms = [e, exSimplify(e), exCommonFactor(exExpand(e)), exCommonFactor(exCancel(e))];
  return forms.reduce((a, b) => (exSize(b) < exSize(a) ? b : a));
}

/** The square root of a sum of squares, with trigonometric identities and common factors applied. */
export function rootOfSquares(parts: readonly Ex[]): Ex {
  const sum = parts.map((p) => exPow(p, EX_TWO)).reduce((a, b) => exSub(a, exMul(exRat(-1), b)));
  const forms = [exExpand(sum), pythagoras(exExpand(sum), 'cos'), pythagoras(exExpand(sum), 'sin')];
  // The factored form first: its even powers leave the root.
  const roots = forms
    .flatMap((f) => [f, exCommonFactor(f)])
    .map((f) =>
      exSqrt(f.k === 'mul' ? exMul(...f.args.map(squareOfBinomial)) : squareOfBinomial(f))
    );
  return roots.reduce((a, b) => (rootSize(b) < rootSize(a) ? b : a));
}

/** The size of an expression, with a penalty for what stays under a root. */
function rootSize(e: Ex): number {
  let inside = 0;
  exWalk(e, (n) => {
    if (n.k === 'pow' && n.exp.k === 'num' && n.exp.d !== 1n) inside += 2 * exSize(n.base);
  });
  return exSize(e) + inside;
}

/** `1 - sin(u)^2` in place of `cos(u)^2` (or the reverse), expanded. */
function pythagoras(e: Ex, name: 'sin' | 'cos'): Ex {
  const other = name === 'cos' ? 'sin' : 'cos';
  const square = (u: Ex): Ex => exSub(EX_ONE, exPow(exFn(other, u), EX_TWO));
  const reduced = exExpand(
    exTransform(e, (n) => {
      if (n.k !== 'pow' || n.base.k !== 'fn' || n.base.name !== name) return n;
      const p = exInt(n.exp);
      if (p === null || p < 2) return n;
      return exMul(
        exPow(square(n.base.args[0]), exRat(Math.floor(p / 2))),
        exPow(n.base, exRat(p % 2))
      );
    })
  );
  // 1 - sin(u)^2 left alone reads better as cos(u)^2
  const factored = exCommonFactor(reduced);
  return exTransform(factored, (n) => {
    if (n.k !== 'add' || n.args.length !== 2) return n;
    const s = n.args.find(
      (t) => t.k === 'mul' && t.args.length === 2 && isSquareOf(t.args[1], other)
    );
    if (!s || s.k !== 'mul') return n;
    const sq = s.args[1];
    if (sq.k !== 'pow' || sq.base.k !== 'fn') return n;
    return exSub(n, exSub(EX_ONE, sq)).key === exRat(0).key
      ? exPow(exFn(name, sq.base.args[0]), EX_TWO)
      : n;
  });
}

function isSquareOf(e: Ex, name: string): boolean {
  return e.k === 'pow' && exInt(e.exp) === 2 && e.base.k === 'fn' && e.base.name === name;
}

/** `(u + v)^2` for an expanded sum of three terms with that shape. */
function squareOfBinomial(e: Ex): Ex {
  if (e.k !== 'add' || e.args.length !== 3) return e;
  const roots = e.args.map((t) =>
    exTransform(exSqrt(t), (n) => (n.k === 'fn' && n.name === 'abs' ? n.args[0] : n))
  );
  for (let i = 0; i < 3; i++) {
    const [p, q] = [0, 1, 2].filter((j) => j !== i).map((j) => roots[j]);
    for (const s of [1, -1]) {
      const candidate = exPow(exSub(p, exMul(exRat(s), q)), EX_TWO);
      if (exExpand(candidate).key === e.key) return candidate;
    }
  }
  return e;
}

/** One step of an iterated integral: the variable with its bounds. */
export type ParameterRange = readonly [name: string, from: SymInput, to: SymInput];

/** A range with parsed bounds. */
export interface Range {
  readonly name: string;
  readonly from: Ex;
  readonly to: Ex;
}

/** Read `[name, from, to]`. */
export function readRange(r: unknown, caller: string): Range {
  if (!Array.isArray(r) || r.length !== 3) {
    throw new TypeError(`${caller}: a parameter range is [name, from, to]`);
  }
  return {
    name: variableName(r[0], caller),
    from: exParse(r[1] as SymInput, caller),
    to: exParse(r[2] as SymInput, caller),
  };
}

/**
 * `∫ ... ∫ f` over `ranges`, the first range outermost: bounds of an inner range can depend on
 * the outer variables. The result is an expression text, the text of a number when no closed form
 * exists, or an `integral(...)` marker when a parameter leaves no number.
 */
export function iteratedIntegral(f: Ex, ranges: readonly Range[], caller: string): string {
  let g = f;
  for (let i = ranges.length - 1; i >= 0; i--) {
    const { name, from, to } = ranges[i];
    const r = exactDefiniteIntegral(shortest(g), name, from, to);
    if (r.kind === 'divergent') throw new RangeError(`${caller}: the integral does not converge`);
    if (r.kind === 'numeric') {
      if (i === 0) return String(r.value);
      return numericOrMarker(f, ranges, caller);
    }
    if (r.kind === 'unknown') return numericOrMarker(f, ranges, caller);
    if (exInfinitySign(r.value) !== 0 && i > 0) return numericOrMarker(f, ranges, caller);
    g = r.value;
  }
  return simpleText(g);
}

function numericOrMarker(f: Ex, ranges: readonly Range[], caller: string): string {
  const bound = new Set(ranges.map((r) => r.name));
  const free = [f, ...ranges.flatMap((r) => [r.from, r.to])]
    .flatMap(exSymbols)
    .filter((s) => !bound.has(s) && s !== 'Infinity');
  if (free.length === 0) return String(numericIterated(f, ranges, caller));
  const tail = ranges.map((r) => `${r.name}, ${exText(r.from)}, ${exText(r.to)}`).join(', ');
  return `integral(${exText(f)}, ${tail})`;
}

/** The iterated integral by nested adaptive quadrature. */
export function numericIterated(f: Ex, ranges: readonly Range[], caller: string): number {
  const names = ranges.map((r) => r.name);
  const bounds = ranges.map((r) =>
    [r.from, r.to].map((e) => {
      const s = exInfinitySign(e);
      return s !== 0 ? () => s * Infinity : exCompile(e, names);
    })
  );
  const at = names.map(() => 0);
  const g = exCompile(f, names);
  const level = (i: number): number => {
    if (i === ranges.length) return g(at);
    const [lo, hi] = [bounds[i][0](at), bounds[i][1](at)];
    if (lo === hi) return 0;
    return quadValue(
      caller,
      (t: number) => {
        at[i] = t;
        return level(i + 1);
      },
      lo,
      hi
    );
  };
  return level(0);
}

/** True when `e` has a symbol outside of `names`. */
export function hasFreeSymbols(e: Ex, names: readonly string[]): boolean {
  return exSymbols(e).some((s) => !names.includes(s) && s !== 'Infinity');
}

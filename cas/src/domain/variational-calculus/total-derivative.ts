/**
 * Total derivatives and functional derivatives (#1619).
 *
 * @packageDocumentation
 */
import {
  exDiff,
  exExpand,
  exReplace,
  exSubst,
  exTransform,
} from '../calculus-kernel/ex-calculus.js';
import { exParse, exText } from '../calculus-kernel/ex-text.js';
import {
  EX_NEG_ONE,
  EX_ONE,
  EX_ZERO,
  exAdd,
  exFn,
  exInt,
  exMul,
  exPow,
  exRat,
  exSym,
  exSymbols,
  exWalk,
  type Ex,
  type ExFn,
} from '../calculus-kernel/ex.js';
import type { SymInput } from '../symbolic-toolbox/expr-string.js';
import { shortest, simpleText, variableName, variableNames } from '../vector-fields/field-input.js';

/** Options of {@link Dt}. */
export interface TotalDerivativeOptions {
  /** Symbols that do not depend on any variable. */
  constants?: readonly string[];
}

const NOT_VARIABLES = new Set(['pi', 'i', 'Infinity']);

/**
 * The total derivative (Wolfram `Dt`): every symbol can depend on `variable`, unless it is a
 * constant. `Dt(y, x)` in the result stands for `dy/dx`, `Dt(y, x, 2)` for the second derivative.
 * Without `variable` the result is the total differential, with `Dt(x)` for `dx`.
 *
 * @param f - Expression; it can hold `Dt(y, x)` from an earlier call
 * @param variable - Name of the variable, or `[name, order]`; omit it for the total differential
 * @param options - Names of the constants
 * @returns The derivative as an expression
 *
 * @example
 * Dt('x^2 + y^2', 'x') // '2 * y * Dt(y, x) + 2 * x'
 * Dt('a*x^2', 'x', { constants: ['a'] }) // '2 * a * x'
 * Dt('x*y') // 'y * Dt(x) + x * Dt(y)'
 */
export function Dt(
  f: SymInput,
  variable?: string | readonly [name: string, order: number],
  options: TotalDerivativeOptions = {}
): string {
  const caller = 'Dt';
  let e = exParse(f, caller);
  const constants = new Set(
    options.constants === undefined || options.constants.length === 0
      ? []
      : variableNames(options.constants, caller)
  );
  if (variable === undefined) return simpleText(shortest(differential(e, null, constants)));
  const [name, order] = typeof variable === 'string' ? [variable, 1] : variable;
  const x = variableName(name, caller);
  if (constants.has(x)) throw new RangeError(`${caller}: ${x} is a constant and the variable`);
  if (typeof order !== 'number') throw new TypeError(`${caller}: the order must be a number`);
  if (!Number.isInteger(order) || order < 0 || order > 50) {
    throw new RangeError(`${caller}: the order must be an integer from 0 to 50, got ${order}`);
  }
  for (let i = 0; i < order; i++) e = differential(e, x, constants);
  return simpleText(shortest(e));
}

/** `Σ ∂e/∂v * Dt(v, x)` over the symbols and the `Dt` terms of `e`. */
function differential(e: Ex, x: string | null, constants: ReadonlySet<string>): Ex {
  const markers = new Map<string, { node: ExFn; symbol: string }>();
  const flat = exTransform(e, (n) => {
    if (n.k !== 'fn' || n.name !== 'Dt') return n;
    let slot = markers.get(n.key);
    if (!slot) {
      slot = { node: n, symbol: `~d${markers.size}` };
      markers.set(n.key, slot);
    }
    return exSym(slot.symbol);
  });
  const parts: Ex[] = [];
  for (const v of exSymbols(flat)) {
    if (constants.has(v) || NOT_VARIABLES.has(v)) continue;
    const slot = [...markers.values()].find((m) => m.symbol === v);
    const rate = slot ? nextOrder(slot.node, x) : rateOf(v, x);
    parts.push(exMul(exDiff(flat, v), rate));
  }
  const back = new Map([...markers.values()].map((m) => [exSym(m.symbol).key, m.node as Ex]));
  return exReplace(exAdd(...parts), back);
}

function rateOf(v: string, x: string | null): Ex {
  if (x === null) return exFn('Dt', exSym(v));
  return v === x ? EX_ONE : exFn('Dt', exSym(v), exSym(x));
}

function nextOrder(node: ExFn, x: string | null): Ex {
  if (x === null) return exFn('Dt', node);
  const [v, by, n] = node.args;
  if (by?.k === 'sym' && by.name === x) {
    return exFn('Dt', v, by, exRat((n ? (exInt(n) ?? 1) : 1) + 1));
  }
  return exFn('Dt', node, exSym(x));
}

/**
 * The functional derivative of `F = ∫ f dx` (MATLAB `functionalDerivative`): the left side of the
 * Euler–Lagrange equation, `∂f/∂y - d/dx ∂f/∂y' + d²/dx² ∂f/∂y'' - ...`, also for functions of
 * several variables.
 *
 * @param f - The density: an expression of `y(x)` and `diff(y(x), x)` (also `y'(x)`)
 * @param y - The function, such as `'y(x)'` or `'u(x, t)'`, or a list of functions
 * @returns The derivative as an expression, or one per function
 * @throws RangeError when `y` is not a call of a function of plain variables
 *
 * @example
 * functionalDerivative('m*diff(x(t), t)^2/2 - k*x(t)^2/2', 'x(t)')
 * // '-m * diff(x(t), t, 2) - k * x(t)'
 */
export function functionalDerivative(f: SymInput, y: string): string;
export function functionalDerivative(f: SymInput, y: readonly string[]): string[];
export function functionalDerivative(
  f: SymInput,
  y: string | readonly string[]
): string | string[] {
  const caller = 'functionalDerivative';
  const e = exParse(f, caller);
  if (typeof y === 'string') return exText(shortest(eulerOperator(e, y, caller)));
  if (!Array.isArray(y) || y.length === 0) {
    throw new TypeError(`${caller}: expected a function such as 'y(x)' or a list of functions`);
  }
  return y.map((g: unknown) => exText(shortest(eulerOperator(e, g, caller))));
}

function eulerOperator(f: Ex, y: unknown, caller: string): Ex {
  if (typeof y !== 'string') throw new TypeError(`${caller}: the function must be a string`);
  const call = exParse(y, caller);
  if (call.k !== 'fn' || call.args.some((a) => a.k !== 'sym')) {
    throw new RangeError(`${caller}: '${y}' is not a function of variables such as 'y(x)'`);
  }
  // y and each of its derivatives as an independent symbol
  const jets = new Map<string, { node: Ex; symbol: Ex }>();
  const orders: ExFn[] = [];
  const add = (node: Ex): void => {
    if (!jets.has(node.key)) jets.set(node.key, { node, symbol: exSym(`~j${jets.size}`) });
  };
  add(call);
  exWalk(f, (n) => {
    if (n.k === 'fn' && n.name === 'diff' && n.args[0].key === call.key && !jets.has(n.key)) {
      add(n);
      orders.push(n);
    }
  });
  const forward = new Map([...jets].map(([key, j]) => [key, j.symbol]));
  const flat = exReplace(f, forward);
  const back = Object.fromEntries(
    [...jets.values()].map((j) => [j.symbol.k === 'sym' ? j.symbol.name : '', j.node])
  );
  const partial = (node: Ex): Ex => {
    const s = jets.get(node.key)?.symbol;
    return s?.k === 'sym' ? exSubst(exDiff(flat, s.name), back) : EX_ZERO;
  };
  const parts = [partial(call)];
  for (const d of orders) {
    let term = partial(d);
    let total = 0;
    for (let i = 1; i + 1 < d.args.length; i += 2) {
      const v = d.args[i];
      const n = exInt(d.args[i + 1]) ?? 1;
      if (v.k !== 'sym') throw new RangeError(`${caller}: cannot read ${exText(d)}`);
      for (let k = 0; k < n; k++) term = exDiff(term, v.name);
      total += n;
    }
    parts.push(exMul(exPow(EX_NEG_ONE, exRat(total)), term));
  }
  return exExpand(exAdd(...parts));
}

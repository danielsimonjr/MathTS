/**
 * Reading of ordinary differential equations and their conditions (#1619).
 *
 * @packageDocumentation
 */
import {
  exDiff,
  exMapOperands,
  exReplaceFunction,
  exSubst,
  exTransform,
  exValue,
} from '../calculus-kernel/ex-calculus.js';
import { exLimit, exInfinitySign, LimitUnknownError } from '../calculus-kernel/ex-limits.js';
import { exParse } from '../calculus-kernel/ex-text.js';
import {
  EX_ONE,
  ExUndefinedError,
  exFn,
  exHas,
  exInt,
  exSub,
  exSym,
  exWalk,
  type Ex,
  type ExFn,
} from '../calculus-kernel/ex.js';
import { variableName } from '../vector-fields/field-input.js';

/** The marker of `y^(n)(p)` at a point: `atPoint_(n, p, y)`. */
const AT = 'atPoint_';

/** An equation `f = 0` for `y(x)` with conditions `g = 0` at points. */
export interface ScalarOdeProblem {
  readonly f: Ex;
  readonly order: number;
  readonly y: string;
  readonly x: string;
  /** Expressions of {@link valueAtPoint} markers that are 0. */
  readonly conditions: readonly Ex[];
}

/** The equations as a list of strings; commas and semicolons outside parentheses split a string. */
export function equationList(input: unknown, caller: string): string[] {
  const list: unknown[] = typeof input === 'string' ? [input] : Array.isArray(input) ? input : [];
  if (list.length === 0 || list.some((e) => typeof e !== 'string' || e.trim() === '')) {
    throw new TypeError(`${caller}: expected an equation string or a list of them`);
  }
  return (list as string[]).flatMap(splitTop);
}

/** Split at commas and semicolons outside parentheses. */
function splitTop(text: string): string[] {
  const out: string[] = [];
  let depth = 0;
  let part = '';
  for (const c of text) {
    if (c === '(' || c === '[') depth++;
    if (c === ')' || c === ']') depth--;
    if (depth === 0 && (c === ',' || c === ';')) {
      out.push(part);
      part = '';
    } else part += c;
  }
  out.push(part);
  return out.filter((p) => p.trim() !== '');
}

/** The name of the unknown function: the one with a prime or inside `diff(...)`. */
export function unknownName(equations: readonly string[], caller: string): string {
  for (const e of equations) {
    const m = /([A-Za-z_]\w*)\s*'/.exec(e) ?? /diff\(\s*([A-Za-z_]\w*)\s*\(/.exec(e);
    if (m) return m[1];
  }
  throw new RangeError(`${caller}: no derivative of an unknown function in the equations`);
}

/** Parse text with `y(x)`, `y'(x)`, `y''(p)`, `diff(y(x), x, n)` and bare `y`, `y'`. */
export function readUnknown(text: string, y: string, x: string, caller: string): Ex {
  return exParse(markUnknown(text, y, x, caller), caller);
}

/** The text with `diff(y(x), x, n)` for derivatives and {@link isAtPoint} markers for values. */
export function markUnknown(text: string, y: string, x: string, caller: string): string {
  let out = '';
  const name = new RegExp(`(?<![\\w.])${y}(?!\\w)\\s*('*)`, 'g');
  let last = 0;
  for (let m = name.exec(text); m !== null; m = name.exec(text)) {
    out += text.slice(last, m.index);
    const primes = m[1].length;
    let end = m.index + m[0].length;
    let arg: string | null = null;
    const open = /^\s*\(/.exec(text.slice(end));
    if (open) {
      let depth = 0;
      const start = end + open[0].length;
      let i = start - 1;
      for (; i < text.length; i++) {
        if (text[i] === '(') depth++;
        if (text[i] === ')' && --depth === 0) break;
      }
      if (depth !== 0) throw new SyntaxError(`${caller}: unbalanced parentheses in '${text}'`);
      arg = text.slice(start, i).trim();
      end = i + 1;
    }
    if (arg === null || arg === x) {
      out += primes === 0 ? `${y}(${x})` : `diff(${y}(${x}), ${x}, ${primes})`;
    } else out += `${AT}(${primes}, ${readNested(arg, y, caller)}, ${y})`;
    last = end;
    name.lastIndex = end;
  }
  return out + text.slice(last);
}

function readNested(arg: string, y: string, caller: string): string {
  if (new RegExp(`(?<!\\w)${y}(?!\\w)`).test(arg)) {
    throw new RangeError(`${caller}: ${y}(${arg}) is not an ordinary differential equation`);
  }
  return arg;
}

/** Read an equation `l = r` (or `l == r`, or `l` for `l = 0`) as `l - r`. */
export function readEquation(text: string, read: (side: string) => Ex, caller: string): Ex {
  const sides = text.split(/==?/);
  if (sides.length > 2) throw new RangeError(`${caller}: '${text}' is not one equation`);
  return sides.length === 2 ? exSub(read(sides[0]), read(sides[1])) : read(sides[0]);
}

/** Read one differential equation and its conditions. */
export function readOde(equations: unknown, variable: string, caller: string): ScalarOdeProblem {
  const x = variableName(variable, caller);
  const list = equationList(equations, caller);
  const y = unknownName(list, caller);
  let f: Ex | null = null;
  const conditions: Ex[] = [];
  for (const text of list) {
    const e = readEquation(text, (s) => readUnknown(s, y, x, caller), caller);
    if (hasName(e, AT)) conditions.push(e);
    else if (f === null) f = e;
    else throw new RangeError(`${caller}: more than one differential equation`);
  }
  if (f === null) throw new RangeError(`${caller}: the equations contain conditions only`);
  const order = orderOf(f, y, x);
  if (order === 0) throw new RangeError(`${caller}: the equation has no derivative of ${y}(${x})`);
  return { f, order, y, x, conditions };
}

/** True when `e` has a call of `name`. */
export function hasName(e: Ex, name: string): boolean {
  let found = false;
  exWalk(e, (n) => {
    if (n.k === 'fn' && n.name === name) found = true;
  });
  return found;
}

/** The order of the highest derivative of `y(x)` in `f`. */
export function orderOf(f: Ex, y: string, x: string): number {
  let order = 0;
  const call = exFn(y, exSym(x));
  exWalk(f, (n) => {
    if (n.k === 'fn' && n.name === 'diff' && n.args[0].key === call.key) {
      order = Math.max(order, exInt(n.args[2] ?? EX_ONE) ?? 1);
    }
  });
  return order;
}

/** The symbol of `y^(k)(x)` while an equation is solved. */
export function jet(k: number): string {
  return `~y${k}`;
}

/** `f` with `y(x)` and its derivatives as the symbols {@link jet}. */
export function withJets(f: Ex, y: string, x: string): Ex {
  const call = exFn(y, exSym(x));
  const visit = (n: Ex): Ex => {
    if (n.key === call.key) return exSym(jet(0));
    if (n.k === 'fn' && n.name === 'diff' && n.args[0].key === call.key) {
      return exSym(jet(exInt(n.args[2] ?? EX_ONE) ?? 1));
    }
    if (n.k === 'fn' && n.name === y) throw new RangeError(`${y}(...) with another argument`);
    return n.k === 'fn' && n.name === 'diff' ? n : exMapOperands(n, visit);
  };
  return visit(f);
}

/** `e` with `value` in place of `y(x)`, and the values at points that this gives. */
export function valueAtPoint(e: Ex, p: { y: string; x: string }, value: Ex): Ex {
  const plain = exReplaceFunction(e, p.y, p.x, value);
  return exTransform(plain, (n) => {
    if (n.k !== 'fn' || n.name !== AT) return n;
    let d = value;
    for (let k = exInt(n.args[0]) ?? 0; k > 0; k--) d = exDiff(d, p.x);
    return evaluateAt(d, p.x, n.args[1]);
  });
}

/** True for the marker of a value at a point. */
export function isAtPoint(n: Ex): n is ExFn {
  return n.k === 'fn' && n.name === AT;
}

/** The order of the derivative in a marker. */
export function atOrder(n: Ex): number {
  return n.k === 'fn' ? (exInt(n.args[0]) ?? 0) : 0;
}

/** The point of a marker. */
export function atPosition(n: Ex): Ex {
  return n.k === 'fn' ? n.args[1] : n;
}

/** The function of a marker. */
export function atName(n: Ex): string {
  const y = n.k === 'fn' ? n.args[2] : n;
  return y.k === 'sym' ? y.name : '';
}

/** The finite points with a condition in `e`. */
export function conditionPoints(e: Ex): number[] {
  const out: number[] = [];
  exWalk(e, (n) => {
    const at = n.k === 'fn' && n.name === AT ? exValue(n.args[1]) : null;
    if (at !== null && Number.isFinite(at)) out.push(at);
  });
  return out;
}

/** `e` at `x = at`; the limit where the substitution is not defined. */
export function evaluateAt(e: Ex, x: string, at: Ex): Ex {
  if (exInfinitySign(at) === 0) {
    try {
      const v = exSubst(e, { [x]: at });
      if (!exHas(v, 'Infinity')) return v;
    } catch (err) {
      if (!(err instanceof ExUndefinedError)) throw err;
    }
  }
  try {
    const v = exLimit(e, x, at);
    if (v !== null && exInfinitySign(v) === 0) return v;
  } catch (err) {
    if (!(err instanceof LimitUnknownError)) throw err;
  }
  throw new ExUndefinedError('the solution has no value at a condition point');
}

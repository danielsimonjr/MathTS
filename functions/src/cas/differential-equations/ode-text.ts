/**
 * Reading differential equations from text.
 *
 * @packageDocumentation
 */

import { type Sx, sxFreeSymbols } from '../exact-expression/sx.js';
import {
  parseEquationSx,
  parseSx,
  requireVariable,
  splitEquationText,
  toSx,
} from '../exact-expression/sx-text.js';

/** The symbol of the `k`-th derivative of a function in a parsed equation. */
export const derivativeName = (y: string, k: number): string => `${y}_d${k}_`;

/** An initial or boundary condition `y^(order)(at) = value`. */
export interface OdeCondition {
  readonly fn: string;
  readonly order: number;
  readonly at: Sx;
  readonly value: Sx;
}

/** A parsed set of differential equations. */
export interface OdeProblem {
  readonly names: string[];
  readonly variable: string;
  /** Each equation as `lhs - rhs`, with the symbols of {@link derivativeName}. */
  readonly equations: Sx[];
  readonly conditions: OdeCondition[];
  /** The highest derivative of each function. */
  readonly orders: number[];
}

/** The position after the closing parenthesis of the one at `open`. */
function closing(text: string, open: number, caller: string): number {
  let depth = 0;
  for (let i = open; i < text.length; i++) {
    if (text[i] === '(' || text[i] === '[') depth++;
    else if ((text[i] === ')' || text[i] === ']') && --depth === 0) return i + 1;
  }
  throw new SyntaxError(`${caller}: "${text}" has an open parenthesis`);
}

const splitArgs = (text: string): string[] => {
  const out: string[] = [];
  let depth = 0;
  let start = 0;
  for (let i = 0; i < text.length; i++) {
    if (text[i] === '(') depth++;
    else if (text[i] === ')') depth--;
    else if (text[i] === ',' && depth === 0) {
      out.push(text.slice(start, i));
      start = i + 1;
    }
  }
  out.push(text.slice(start));
  return out.map((t) => t.trim());
};

/**
 * Replace `y''`, `y''(x)`, `diff(y(x), x, 2)`, `diff(y, x, x)` and `y(x)` with symbols. `points`
 * collects function values at other places than the variable.
 */
function replaceDerivatives(
  text: string,
  names: readonly string[],
  x: string,
  points: Array<{ fn: string; order: number; at: string }>,
  caller: string
): string {
  let out = '';
  let i = 0;
  while (i < text.length) {
    const word = /^[A-Za-z_][A-Za-z0-9_]*/.exec(text.slice(i))?.[0];
    if (word === undefined) {
      // A digit run can hold an exponent letter: 1e5.
      const number = /^(\d+\.?\d*|\.\d+)([eE][+-]?\d+)?/.exec(text.slice(i))?.[0];
      out += number ?? text[i];
      i += number?.length ?? 1;
      continue;
    }
    let end = i + word.length;
    if (word === 'diff' && text[end] === '(') {
      const stop = closing(text, end, caller);
      const [inner, ...by] = splitArgs(text.slice(end + 1, stop - 1));
      const name = inner.replace(/\(\s*[A-Za-z_]\w*\s*\)$/, '').trim();
      if (names.includes(name)) {
        let order = 0;
        for (let k = 0; k < by.length; k++) {
          if (by[k] !== x) {
            throw new SyntaxError(`${caller}: "${text.slice(i, stop)}" is no derivative by ${x}`);
          }
          const times = /^\d+$/.test(by[k + 1] ?? '') ? Number(by[++k]) : 1;
          order += times;
        }
        out += derivativeName(name, order || 1);
        i = stop;
        continue;
      }
    }
    if (!names.includes(word)) {
      out += word;
      i = end;
      continue;
    }
    let order = 0;
    while (text[end] === "'" || text[end] === '"') {
      order += text[end] === '"' ? 2 : 1;
      end++;
    }
    if (text[end] === '(' || text[end] === '[') {
      const stop = closing(text, end, caller);
      const arg = text.slice(end + 1, stop - 1).trim();
      end = stop;
      if (arg !== x) {
        out += `${word}_at${points.length}_`;
        points.push({ fn: word, order, at: arg });
        i = end;
        continue;
      }
    }
    out += derivativeName(word, order);
    i = end;
  }
  return out;
}

/**
 * Read equations and conditions. An equation that holds a function value at a fixed point, such
 * as `y'(0) = 2`, is a condition.
 */
export function readOdeProblem(
  equations: unknown,
  functions: unknown,
  variable: unknown,
  caller: string
): OdeProblem {
  const x = requireVariable(variable, caller, 'independent variable');
  const list = typeof equations === 'string' ? [equations] : equations;
  if (!Array.isArray(list) || list.length === 0 || list.some((e) => typeof e !== 'string')) {
    throw new TypeError(`${caller}: the equations must be a string or a list of strings`);
  }
  const named = typeof functions === 'string' ? [functions] : functions;
  if (!Array.isArray(named) || named.length === 0) {
    throw new TypeError(`${caller}: name the unknown function`);
  }
  const names = named.map((f: unknown) =>
    requireVariable(
      typeof f === 'string' ? f.replace(/\(.*\)\s*$/, '').trim() : f,
      caller,
      'function'
    )
  );
  if (names.includes(x)) throw new RangeError(`${caller}: ${x} is a function and a variable`);
  const out: OdeProblem = {
    names,
    variable: x,
    equations: [],
    conditions: [],
    orders: names.map(() => 0),
  };
  for (const text of list as string[]) {
    const points: Array<{ fn: string; order: number; at: string }> = [];
    const plain = replaceDerivatives(text, names, x, points, caller);
    if (points.length > 0) {
      const [left, right] = splitEquationText(plain, caller);
      const [p] = points;
      if (points.length !== 1 || right === null || left.trim() !== `${p.fn}_at0_`) {
        throw new SyntaxError(
          `${caller}: write a condition as "${p.fn}(0) = value", got "${text}"`
        );
      }
      out.conditions.push({
        fn: p.fn,
        order: p.order,
        at: parseSx(p.at),
        value: toSx(right, caller, 'condition value'),
      });
      continue;
    }
    const e = parseEquationSx(plain, caller);
    out.equations.push(e);
    const used = sxFreeSymbols(e);
    names.forEach((y, j) => {
      for (const s of used) {
        const m = s.startsWith(`${y}_d`) ? /_d(\d+)_$/.exec(s) : null;
        if (m !== null && derivativeName(y, Number(m[1])) === s) {
          out.orders[j] = Math.max(out.orders[j], Number(m[1]));
        }
      }
    });
  }
  if (out.equations.length === 0) throw new RangeError(`${caller}: there is no equation`);
  return out;
}

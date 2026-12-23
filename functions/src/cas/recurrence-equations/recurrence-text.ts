/**
 * Reading recurrence equations from text.
 *
 * @packageDocumentation
 */

import {
  type Sx,
  sxFreeSymbols,
  sxInteger,
  sxReplaceSymbol,
  sxSub,
  sxSym,
  sxAdd,
  sxNum,
} from '../exact-expression/sx.js';
import {
  parseEquationSx,
  parseSx,
  requireVariable,
  splitEquationText,
  toSx,
} from '../exact-expression/sx-text.js';

/** The symbol of `a(n + k)` in a parsed recurrence. */
export const shiftName = (a: string, k: number): string => `${a}_s${k}_`;

/** A value `a(index) = value`. */
export interface StartValue {
  readonly fn: string;
  readonly index: number;
  readonly value: Sx;
}

/** Recurrence equations, each `lhs - rhs`, whose smallest shift is 0. */
export interface RecurrenceProblem {
  readonly names: string[];
  readonly variable: string;
  readonly equations: Sx[];
  /** The largest shift of each sequence. */
  readonly orders: number[];
  readonly start: StartValue[];
}

/** Read recurrence equations such as `a(n+1) = 2*a(n)` and start values such as `a(0) = 1`. */
export function readRecurrence(
  equations: unknown,
  functions: unknown,
  variable: unknown,
  caller: string
): RecurrenceProblem {
  const n = requireVariable(variable, caller, 'index variable');
  const list = typeof equations === 'string' ? [equations] : equations;
  if (!Array.isArray(list) || list.length === 0 || list.some((e) => typeof e !== 'string')) {
    throw new TypeError(`${caller}: the equations must be a string or a list of strings`);
  }
  const named = typeof functions === 'string' ? [functions] : functions;
  if (!Array.isArray(named) || named.length === 0) {
    throw new TypeError(`${caller}: name the unknown sequence`);
  }
  const names = named.map((f: unknown) =>
    requireVariable(typeof f === 'string' ? f.replace(/[([].*$/, '').trim() : f, caller, 'sequence')
  );
  if (names.includes(n)) throw new RangeError(`${caller}: ${n} is a sequence and an index`);
  const start: StartValue[] = [];
  const parsed: Array<{ e: Sx; shifts: Map<string, { fn: string; k: number }> }> = [];
  for (const text of list as string[]) {
    const shifts = new Map<string, { fn: string; k: number }>();
    const fixed: Array<{ fn: string; k: number }> = [];
    const pattern = new RegExp(`\\b(${names.join('|')})\\s*[([]([^()\\[\\]]*)[)\\]]`, 'g');
    const plain = text.replace(pattern, (_, fn: string, arg: string) => {
      const k = sxInteger(parseSx(arg));
      if (k !== null) {
        fixed.push({ fn, k });
        return `${fn}_v${fixed.length}_`;
      }
      const shift = sxInteger(sxSub(parseSx(arg), sxSym(n)));
      if (shift === null) {
        throw new SyntaxError(
          `${caller}: write ${fn}(${n} + k) with an integer k, got ${fn}(${arg})`
        );
      }
      const mark = `${fn}_t${shift < 0 ? 'm' : 'p'}${Math.abs(shift)}_`;
      shifts.set(mark, { fn, k: shift });
      return mark;
    });
    if (fixed.length > 0) {
      const [left, right] = splitEquationText(plain, caller);
      const [q] = fixed;
      if (
        fixed.length !== 1 ||
        shifts.size > 0 ||
        right === null ||
        left.trim() !== `${q.fn}_v1_`
      ) {
        throw new SyntaxError(
          `${caller}: write a start value as "${q.fn}(0) = value", got "${text}"`
        );
      }
      start.push({ fn: q.fn, index: q.k, value: toSx(right, caller, 'start value') });
      continue;
    }
    if (shifts.size === 0)
      throw new RangeError(`${caller}: "${text}" does not hold ${names.join(', ')}`);
    parsed.push({ e: parseEquationSx(plain, caller), shifts });
  }
  if (parsed.length === 0) throw new RangeError(`${caller}: there is no recurrence equation`);
  const orders = names.map(() => 0);
  const out = parsed.map(({ e, shifts }) => {
    const low = Math.min(...[...shifts.values()].map((s) => s.k));
    let moved = sxReplaceSymbol(e, n, sxAdd(sxSym(n), sxNum(-low)));
    for (const [mark, { fn, k }] of shifts) {
      if (!sxFreeSymbols(e).has(mark)) continue;
      const j = names.indexOf(fn);
      orders[j] = Math.max(orders[j], k - low);
      moved = sxReplaceSymbol(moved, mark, sxSym(shiftName(fn, k - low)));
    }
    return moved;
  });
  return { names, variable: n, equations: out, orders, start };
}

/**
 * The bounds of symbolic sums and products (#1622).
 *
 * @packageDocumentation
 */

import {
  type Kx,
  SX_INF as INF,
  SX_MINUS_INF as MINUS_INF,
  freeSymbols,
  isIntegerNode,
  ratValue,
  kxNum as num,
  withSymbols,
} from '../symbolic-kernel/nodes.js';
import { parseKx, toText } from '../symbolic-kernel/text.js';

/** A bound: an integer, `Infinity`, or the text of an expression such as `'2*n - 1'`. */
export type SumBound = number | string;

const CONSTANT_NAMES = /* @__PURE__ */ new Set(['Infinity', 'pi', 'i', 'eulerGamma']);

/** Read a bound as a node. */
function boundNode(value: unknown, caller: string): Kx {
  if (typeof value === 'number') {
    if (value === Infinity) return INF;
    if (value === -Infinity) return MINUS_INF;
    if (!Number.isSafeInteger(value)) {
      throw new RangeError(`${caller}: a bound must be an integer or infinite, got ${value}`);
    }
    return num(value);
  }
  if (typeof value !== 'string') {
    throw new TypeError(`${caller}: a bound must be a number or a string, got ${typeof value}`);
  }
  const x = parseKx(value, caller, namesIn(value, caller));
  const q = ratValue(x);
  if (q !== null && q.d !== 1n) {
    throw new RangeError(`${caller}: a bound must be an integer, got '${value}'`);
  }
  return x;
}

function namesIn(value: string, caller: string): string[] {
  return [...freeSymbols(parseKx(value, caller))].filter((s) => !CONSTANT_NAMES.has(s));
}

/** The symbols of a bound. They stand for integers. */
function boundNames(value: unknown, caller: string): string[] {
  return typeof value === 'string' ? namesIn(value, caller) : [];
}

/** Both bounds of a sum over `k`, checked, with the names in them. */
export function readSumBounds(
  a: unknown,
  b: unknown,
  k: string,
  caller: string
): { from: Kx; to: Kx; names: string[] } {
  const names = [...new Set([...boundNames(a, caller), ...boundNames(b, caller)])];
  if (names.includes(k)) throw new RangeError(`${caller}: a bound contains the index ${k}`);
  return withSymbols({ variables: [], integers: names }, () => {
    const [from, to] = [boundNode(a, caller), boundNode(b, caller)];
    for (const x of [from, to]) {
      const infinite = x.key === INF.key || x.key === MINUS_INF.key;
      if (!infinite && !isIntegerNode(x)) {
        throw new RangeError(`${caller}: the bound ${toText(x)} is not an integer`);
      }
    }
    return { from, to, names };
  });
}

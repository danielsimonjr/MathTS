/**
 * Repeating blocks and closed forms of lists (Wolfram `FindRepeat`, `FindTransientRepeat`,
 * `FindSequenceFunction`).
 *
 * @packageDocumentation
 */

import {
  type BigRat,
  bigRatAdd,
  bigRatDiv,
  bigRatMul,
  bigRatNeg,
  bigRatSub,
} from '../../../../functions/src/typed/algebra/expr-ast.js';
import {
  type Sx,
  sxAdd,
  sxCall,
  sxMul,
  sxNum,
  sxPow,
  sxRat,
  sxRational,
  sxReplaceSymbol,
  sxSub,
  sxSym,
} from '../exact-expression/sx.js';
import { parseSx, printSx, requireVariable, sxIsZero, toSx } from '../exact-expression/sx-text.js';
import {
  factorIntegers,
  sxFactor,
  sxPolynomial,
  sxSimplify,
  toPrimitiveIntegers,
} from '../exact-expression/sx-rational.js';
import { solveRecurrence } from '../recurrence-equations/recurrence-table.js';

/** Equality of list entries: numbers by value (NaN equals NaN), other values by their JSON text. */
function keysOf(list: readonly unknown[]): string[] {
  return list.map((v) =>
    typeof v === 'string'
      ? `s:${v}`
      : typeof v === 'object' && v !== null
        ? JSON.stringify(v)
        : `v:${String(v)}`
  );
}

/** The smallest period of a list: `keys[i] = keys[i + p]` for all i. */
function smallestPeriod(keys: readonly string[]): number {
  // The failure function of Knuth, Morris and Pratt.
  const fail = new Array<number>(keys.length).fill(0);
  for (let i = 1, k = 0; i < keys.length; i++) {
    while (k > 0 && keys[i] !== keys[k]) k = fail[k - 1];
    if (keys[i] === keys[k]) k++;
    fail[i] = k;
  }
  return keys.length - (fail[keys.length - 1] ?? 0);
}

/**
 * The shortest block that gives the list when it repeats (Wolfram `FindRepeat`). The last
 * repetition can be incomplete.
 *
 * @param list - A list or a string
 * @returns The block; the whole list when nothing repeats
 *
 * @example
 * FindRepeat([1, 2, 3, 1, 2, 3, 1]); // => [1, 2, 3]
 * FindRepeat('abababa');             // => 'ab'
 */
export function FindRepeat(list: string): string;
export function FindRepeat<T>(list: readonly T[]): T[];
export function FindRepeat<T>(list: string | readonly T[]): string | T[] {
  if (typeof list === 'string') {
    const chars = [...list];
    return chars.slice(0, smallestPeriod(chars)).join('');
  }
  if (!Array.isArray(list)) throw new TypeError('FindRepeat: give a list or a string');
  return list.slice(0, smallestPeriod(keysOf(list))) as T[];
}

/**
 * Split a list into a start that does not repeat and a block that repeats to the end (Wolfram
 * `FindTransientRepeat`).
 *
 * @param list - A list or a string
 * @param count - The block must repeat at least this many times (default 2)
 * @returns `[transient, block]`. The start is as short as possible, then the block. The block is
 *   empty when nothing repeats that often.
 *
 * @example
 * FindTransientRepeat([9, 1, 2, 1, 2, 1, 2], 2); // => [[9], [1, 2]]
 */
export function FindTransientRepeat(list: string, count?: number): [string, string];
export function FindTransientRepeat<T>(list: readonly T[], count?: number): [T[], T[]];
export function FindTransientRepeat<T>(
  list: string | readonly T[],
  count = 2
): [string, string] | [T[], T[]] {
  const caller = 'FindTransientRepeat';
  if (!(typeof count === 'number' && count >= 1)) {
    throw new RangeError(`${caller}: the count must be a number of at least 1`);
  }
  const text = typeof list === 'string';
  if (!text && !Array.isArray(list)) throw new TypeError(`${caller}: give a list or a string`);
  const items: readonly unknown[] = text ? [...list] : list;
  // The periods of a suffix are the periods of the prefixes of the reversed list.
  const keys = (text ? [...list] : keysOf(items)).reverse();
  const n = keys.length;
  const fail = new Array<number>(n).fill(0);
  for (let i = 1, k = 0; i < n; i++) {
    while (k > 0 && keys[i] !== keys[k]) k = fail[k - 1];
    if (keys[i] === keys[k]) k++;
    fail[i] = k;
  }
  for (let size = n; size >= 1; size--) {
    const p = size - fail[size - 1];
    if (p * count > size) continue;
    const start = n - size;
    const head = items.slice(0, start);
    const block = items.slice(start, start + p);
    return text ? [head.join(''), block.join('')] : [head as T[], block as T[]];
  }
  return text ? [list, ''] : [[...items] as T[], []];
}

// ---------------------------------------------------------------------------
// FindSequenceFunction
// ---------------------------------------------------------------------------

const ZERO: BigRat = { num: 0n, den: 1n };
const ONE: BigRat = { num: 1n, den: 1n };
const isZero = (a: BigRat): boolean => a.num === 0n;

/** The shortest linear recurrence of a list (Berlekamp and Massey): `a_n = sum c_k*a_(n-k)`. */
function shortestRecurrence(a: readonly BigRat[]): BigRat[] {
  let c: BigRat[] = [];
  let old: BigRat[] = [];
  let oldGap = ONE;
  let since = 0;
  for (let i = 0; i < a.length; i++) {
    let gap = a[i];
    c.forEach((v, k) => {
      if (i - k - 1 >= 0) gap = bigRatSub(gap, bigRatMul(v, a[i - k - 1]));
    });
    if (isZero(gap)) {
      since++;
      continue;
    }
    if (c.length === 0) {
      c = Array.from({ length: i + 1 }, () => ZERO);
      since = 0;
      oldGap = gap;
      old = [];
      continue;
    }
    const f = bigRatDiv(gap, oldGap);
    const add: BigRat[] = [
      ...Array.from({ length: since }, () => ZERO),
      f,
      ...old.map((v) => bigRatNeg(bigRatMul(f, v))),
    ];
    const next = Array.from({ length: Math.max(c.length, add.length) }, (_, k) =>
      bigRatAdd(c[k] ?? ZERO, add[k] ?? ZERO)
    );
    if (i - 2 * c.length >= 0 || add.length > c.length) {
      if (add.length > c.length) {
        old = c;
        oldGap = gap;
        since = 0;
        c = next;
        continue;
      }
    }
    c = next;
    since++;
  }
  return c;
}

/** Fit `P(k)/Q(k)` with small total degree through all points; null when none fits. */
function fitRational(
  points: ReadonlyArray<readonly [BigRat, BigRat]>
): { num: BigRat[]; den: BigRat[] } | null {
  for (let total = 0; total + 2 < points.length; total++) {
    for (let q = 0; q <= total; q++) {
      const p = total - q;
      // P(x) - y*Q(x) = 0
      const rows = points.map(([x, y]) => {
        const row: BigRat[] = [];
        let power = ONE;
        for (let k = 0; k <= p; k++) {
          row.push(power);
          power = bigRatMul(power, x);
        }
        power = bigRatNeg(y);
        for (let k = 0; k <= q; k++) {
          row.push(power);
          power = bigRatMul(power, x);
        }
        return row;
      });
      const v = nullVector(rows);
      if (v === null) continue;
      const den = v.slice(p + 1);
      const at = (c: readonly BigRat[], x: BigRat): BigRat =>
        c.reduceRight((s, w) => bigRatAdd(bigRatMul(s, x), w), ZERO);
      if (points.every(([x]) => !isZero(at(den, x)))) return { num: v.slice(0, p + 1), den };
    }
  }
  return null;
}

/** A nonzero solution of `M*v = 0`, or null. */
function nullVector(rows: readonly BigRat[][]): BigRat[] | null {
  const M = rows.map((r) => [...r]);
  const n = M[0].length;
  const pivots: number[] = [];
  let r = 0;
  for (let c = 0; c < n && r < M.length; c++) {
    const p = M.findIndex((row, i) => i >= r && !isZero(row[c]));
    if (p < 0) continue;
    [M[r], M[p]] = [M[p], M[r]];
    const lead = M[r][c];
    M[r] = M[r].map((v) => bigRatDiv(v, lead));
    for (let i = 0; i < M.length; i++) {
      const f = M[i][c];
      if (i !== r && !isZero(f)) M[i] = M[i].map((v, j) => bigRatSub(v, bigRatMul(f, M[r][j])));
    }
    pivots.push(c);
    r++;
  }
  const free = Array.from({ length: n }, (_, k) => k).filter((k) => !pivots.includes(k));
  if (free.length !== 1) return null;
  const v = new Array<BigRat>(n).fill(ZERO);
  v[free[0]] = ONE;
  pivots.forEach((c, i) => (v[c] = bigRatNeg(M[i][free[0]])));
  return v;
}

/**
 * The product `r(first)*...*r(n - 1)` for a rational function with rational zeros and poles, as
 * gamma functions; null for other zeros.
 */
function gammaProduct(
  num: readonly BigRat[],
  den: readonly BigRat[],
  n: Sx,
  first: number
): Sx | null {
  const out: Sx[] = [];
  const count = sxSub(n, sxNum(first));
  for (const [c, sign] of [
    [num, 1],
    [den, -1],
  ] as const) {
    let size = c.length;
    while (size > 1 && isZero(c[size - 1])) size--;
    const { ints } = toPrimitiveIntegers(c.slice(0, size));
    const lead = c[size - 1];
    out.push(sxPow(sxRat(lead), sxMul(sxNum(sign), count)));
    for (const { poly, mult } of factorIntegers(ints)) {
      if (poly.length === 1) continue;
      if (poly.length > 2) return null;
      const shift = sxNum(poly[0], poly[1]);
      const start = sxAdd(sxNum(first), shift);
      const from = sxRational(start);
      if (from === null || (from.den === 1n && from.num <= 0n)) return null;
      out.push(
        sxPow(
          sxMul(sxCall('gamma', sxAdd(n, shift)), sxPow(sxCall('gamma', start), sxNum(-1))),
          sxNum(sign * mult)
        )
      );
    }
  }
  return sxMul(...out);
}

/**
 * Find a function `f(n)` that gives a list of exact values for `n = 1, 2, ...` (Wolfram
 * `FindSequenceFunction`).
 *
 * Tries rational functions, solutions of linear recurrences with constant coefficients (sums of
 * polynomials times powers) and products of gamma functions and powers. A form counts only when
 * the list has at least two values more than the form has free numbers.
 *
 * @param values - Integers, exact text such as `'1/3'`, or pairs `[index, value]` with
 *   consecutive indices
 * @param variable - The index of the result (default `'n'`)
 * @returns Text, or null when no form fits
 *
 * @example
 * FindSequenceFunction([1, 4, 9, 16, 25]);        // => 'n^2'
 * FindSequenceFunction([1, 2, 6, 24, 120, 720]);  // => 'gamma(n + 1)'
 */
export function FindSequenceFunction(
  values: ReadonlyArray<number | string | readonly [number, number | string]>,
  variable = 'n'
): string | null {
  const caller = 'FindSequenceFunction';
  if (!Array.isArray(values)) throw new TypeError(`${caller}: the first argument must be a list`);
  const name = requireVariable(variable, caller, 'index');
  const n = sxSym(name);
  let first = 1;
  const exact = (values as ReadonlyArray<number | string | readonly [number, number | string]>).map(
    (v, k) => {
      let own: number | string;
      if (typeof v === 'object') {
        if (k === 0) first = v[0];
        if (!Number.isInteger(v[0]) || v[0] !== first + k) {
          throw new RangeError(`${caller}: the indices must be consecutive integers`);
        }
        own = v[1];
      } else own = v;
      const r = sxRational(sxSimplify(toSx(own, caller, 'value')));
      if (r === null) throw new RangeError(`${caller}: the value ${String(own)} is not rational`);
      return r;
    }
  );
  if (exact.length < 3) return null;
  const points = exact.map((v, k) => [{ num: BigInt(first + k), den: 1n }, v] as const);
  const fits = (e: Sx): boolean =>
    exact.every((v, k) => {
      try {
        return sxIsZero(sxSub(sxReplaceSymbol(e, name, sxNum(first + k)), sxRat(v)));
      } catch {
        return false;
      }
    });
  if (exact.every(isZero)) return '0';
  const rational = fitRational(points);
  if (rational !== null) {
    const e = sxMul(
      sxFactor(
        sxPolynomial(
          rational.num.map((v) => sxRat(v)),
          n
        )
      ),
      sxPow(
        sxFactor(
          sxPolynomial(
            rational.den.map((v) => sxRat(v)),
            n
          )
        ),
        sxNum(-1)
      )
    );
    const plain = sxSimplify(e);
    return printSx(printSx(plain).length <= printSx(e).length ? plain : e);
  }
  const c = shortestRecurrence(exact);
  if (c.length > 0 && 2 * c.length + 2 <= exact.length && !isZero(c[c.length - 1])) {
    const order = c.length;
    const right = c
      .map((v, k) => `(${v.num}/${v.den})*a(n + ${order - 1 - k})`)
      .join(' + ')
      .replace(/a\(n \+ 0\)/g, 'a(n)');
    const start = exact.slice(0, order).map((v, k) => `a(${first + k}) = (${v.num})/${v.den}`);
    try {
      const { expression } = solveRecurrence([`a(n + ${order}) = ${right}`, ...start], 'a', 'n');
      const e = sxReplaceSymbol(parseSx(expression), 'n', n);
      if (fits(e)) return printSx(e);
    } catch (error) {
      // No radical form: the next family can still fit.
      if (!(error instanceof RangeError)) throw error;
    }
  }
  if (exact.some(isZero)) return null;
  const ratios = points
    .slice(0, -1)
    .map(([x], k) => [x, bigRatDiv(exact[k + 1], exact[k])] as const);
  const ratio = fitRational(ratios);
  if (ratio === null) return null;
  const product = gammaProduct(ratio.num, ratio.den, n, first);
  if (product === null) return null;
  const e = sxSimplify(sxMul(sxRat(exact[0]), product));
  return fits(e) ? printSx(e) : null;
}

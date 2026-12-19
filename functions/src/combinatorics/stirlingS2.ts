import type { BigNumberInstance as BigNumber } from '@danielsimonjr/mathts-core/factory-substrate';
import { factory } from '@danielsimonjr/mathts-core/internal';
import { type TypedFunction } from '@danielsimonjr/mathts-core/factory-substrate';
import { isNumber } from '../shared/is.js';
import { assertAllocSize, assertLoopOrder } from '../shared/limits.js';

// Type definitions for combinatorics
type BigNumberType = BigNumber;

type NumericValue = number | BigNumberType;

interface StirlingS2Dependencies {
  typed: TypedFunction;
  addScalar: (x: NumericValue, y: NumericValue) => NumericValue;
  subtractScalar: (x: NumericValue, y: NumericValue) => NumericValue;
  multiplyScalar: (x: NumericValue, y: NumericValue) => NumericValue;
  divideScalar: (x: NumericValue, y: NumericValue) => NumericValue;
  pow: (x: NumericValue, y: NumericValue) => NumericValue;
  factorial: (x: NumericValue) => NumericValue;
  combinations: (n: NumericValue, k: NumericValue) => NumericValue;
  isNegative: (x: NumericValue) => boolean;
  isInteger: (x: NumericValue) => boolean;
  number: (x: NumericValue) => number;
  bignumber?: (x: NumericValue) => BigNumberType;
  larger: (x: NumericValue, y: NumericValue) => boolean;
}

/** Largest table (rows times columns) that the call keeps in the shared cache. */
const CACHE_MAX_ENTRIES = 1_000_000;

/** Largest BigNumber table (rows times columns) that the call keeps in the shared cache. */
const BIG_CACHE_MAX_ENTRIES = 10_000;

/** Largest BigNumber table (rows times columns) that the call computes. */
const BIG_MAX_ENTRIES = 300_000;

const name = 'stirlingS2';
const dependencies = [
  'typed',
  'addScalar',
  'subtractScalar',
  'multiplyScalar',
  'divideScalar',
  'pow',
  'factorial',
  'combinations',
  'isNegative',
  'isInteger',
  'number',
  '?bignumber',
  '?bigint',
  'larger',
  'typeOf',
];

const ERR_NEG = 'Non-negative integer value expected in function stirlingS2';
const ERR_K_GT_N = 'k must be less than or equal to n in function stirlingS2';
const B7 = 1e7;
const fl = Math.floor;
const mx = Math.max;
const U32 = Uint32Array;
const d7 = (w: number): number => fl(Math.log10(w)) + 1;

function assertBigTable(nn: number, nk: number): void {
  assertLoopOrder(name, '(n + 1) * (k + 1)', (nn + 1) * (nk + 1), BIG_MAX_ENTRIES);
  assertAllocSize(name, [nn + 1, nk + 1]);
}

function growTA<T extends Uint32Array | Int32Array | Float64Array | Int8Array>(
  a: T,
  n: number,
  C: new (k: number) => T
): T {
  let cap = a.length;
  while (cap < n) cap *= 2;
  const b = new C(cap);
  b.set(a);
  return b;
}

function createCompactBigFiller(
  deps: StirlingS2Dependencies
): (nn: number, nk: number) => BigNumberType {
  const { addScalar, multiplyScalar, bignumber } = deps;
  let d = new U32(4096);
  let dc = 0;
  let o = new U32(1024);
  let l = new Int32Array(1024);
  let ex = new Float64Array(1024);
  let sg = new Int8Array(1024);
  let cc = 0;
  const rows: number[][] = [];
  const live = new Map<number, BigNumberType>();

  const storeRaw = (
    r: number,
    c: number,
    buf: ArrayLike<number> | null,
    st = 0,
    len = -1,
    e = NaN,
    s = 1
  ): void => {
    const id = cc++;
    if (cc > o.length) {
      o = growTA(o, cc, U32);
      l = growTA(l, cc, Int32Array);
      ex = growTA(ex, cc, Float64Array);
      sg = growTA(sg, cc, Int8Array);
    }
    if (buf === null || len < 0) {
      l[id] = -1;
    } else {
      const off = dc;
      if (off + len > d.length) d = growTA(d, off + len, U32);
      o[id] = off;
      l[id] = len;
      for (let j = 0; j < len; ++j) d[off + j] = buf[st + j]!;
      dc = off + len;
    }
    ex[id] = e;
    sg[id] = Number.isNaN(s) ? 0 : s;
    (rows[r] ?? (rows[r] = []))[c] = id;
  };

  const mat = (id: number, ret: boolean): BigNumberType => {
    const prev = live.get(id);
    if (prev !== undefined) return prev;
    const bn = bignumber!(0);
    const len = l[id]!;
    Object.assign(bn, {
      d: len < 0 ? null : Array.from(d.subarray(o[id]!, o[id]! + len)),
      e: ex[id]!,
      s: sg[id] || NaN,
    });
    if (ret) live.set(id, bn);
    return bn;
  };

  return function fillCompactBig(nn: number, nk: number): BigNumberType {
    const makeBig = bignumber!;
    if (rows[nn] && rows[nn].length > nk) return mat(rows[nn][nk]!, true);
    assertBigTable(nn, nk);

    const ctor = makeBig(1).constructor;
    const cfg = (k: string, def: number): number => {
      const v: unknown = Reflect.get(ctor, k);
      return typeof v === 'number' ? v : def;
    };
    const prec = mx(1, cfg('precision', 64));
    const rm = cfg('rounding', 4);
    const maxE = cfg('maxE', 9e15);
    const maxWOff = Math.ceil(prec / 7) + 4;
    let sP = new U32(mx(32, maxWOff + 4));
    let sS = new U32(mx(32, maxWOff + 4));
    let rLen = 0;
    let rE = 0;

    const rnd = (buf: Uint32Array, st: number, len: number, wExp: number, more: boolean): void => {
      const f0 = d7(buf[st]!);
      let e = wExp * 7 + f0 - 1;
      if (f0 + (len - 1) * 7 <= prec && !more) {
        while (len > 1 && buf[st + len - 1] === 0) --len;
        rLen = e > maxE ? -1 : len;
        rE = e > maxE ? NaN : e;
        return;
      }
      const ki = prec <= f0 ? 0 : Math.ceil((prec - f0) / 7);
      const drop = prec <= f0 ? f0 - prec : 7 - (prec - f0 - (ki - 1) * 7);
      const scale = 10 ** drop;
      const w = buf[st + ki]!;
      const q = fl(w / scale);
      const kept = q * scale;
      let rd = 0;
      if (drop > 0) {
        const sub = scale / 10;
        const rem = w - kept;
        rd = fl(rem / sub);
        if (rem % sub !== 0) more = true;
      } else if (ki + 1 < len) {
        const nw = buf[st + ki + 1]!;
        rd = fl(nw / 1e6);
        if (nw % 1e6 !== 0) more = true;
      }
      for (let j = ki + (drop > 0 ? 1 : 2); !more && j < len; ++j) if (buf[st + j]) more = true;
      buf[st + ki] = kept;
      let nLen = ki + 1;
      const up =
        rm < 4
          ? !(rm & 1) && (rd > 0 || more)
          : rd > 5 || (rd === 5 && (rm === 4 || rm === 7 || more || (rm === 6 && !!(q & 1))));
      if (up) {
        let c = scale;
        for (let j = ki; j >= 0 && c > 0; --j) {
          const s = buf[st + j]! + c;
          buf[st + j] = s >= B7 ? s - B7 : s;
          c = s >= B7 ? 1 : 0;
        }
        if (c > 0) {
          buf[st] = 1;
          nLen = 1;
          e += 1;
        } else if (d7(buf[st]!) > f0) e += 1;
      }
      while (nLen > 1 && buf[st + nLen - 1] === 0) --nLen;
      rLen = e > maxE ? -1 : nLen;
      rE = e > maxE ? NaN : e;
    };

    const hasNZ = (buf: Uint32Array, from: number, to: number): boolean => {
      for (let j = from; j < to; ++j) if (buf[j]) return true;
      return false;
    };

    for (let m = 0; m <= nn; ++m) {
      const need = Math.min(m, nk) + 1;
      for (let i = rows[m]?.length ?? 0; i < need; ++i) {
        if (i === 0 || i === m) {
          storeRaw(m, i, [i === m ? 1 : 0], 0, 1, 0);
          continue;
        }
        const pr = rows[m - 1]!;
        const idA = pr[i]!;
        const idB = pr[i - 1]!;
        const aLen = l[idA]!;
        const bLen = l[idB]!;
        const aE = ex[idA]!;
        const bE = ex[idB]!;
        if (
          live.has(idA) ||
          live.has(idB) ||
          sg[idA] !== 1 ||
          sg[idB] !== 1 ||
          aE < 0 ||
          bE < 0 ||
          (aLen > 0 && !d[o[idA]!])
        ) {
          const v = addScalar(multiplyScalar(makeBig(i), mat(idA, false)), mat(idB, false));
          const bv = isNumber(v) ? makeBig(v) : v;
          storeRaw(m, i, bv.d, 0, bv.d === null ? -1 : bv.d.length, bv.e, bv.s);
          continue;
        }
        if (aLen < 0 || bLen < 0) {
          storeRaw(m, i, null);
          continue;
        }
        const aOff = o[idA]!;
        const bOff = o[idB]!;
        if (sP.length < aLen + 1) sP = new U32(aLen + 16);
        let c = 0;
        for (let j = aLen - 1; j >= 0; --j) {
          const p = d[aOff + j]! * i + c;
          sP[j + 1] = p % B7;
          c = fl(p / B7);
        }
        const pSt = c > 0 ? 0 : 1;
        if (c > 0) sP[0] = c;
        rnd(sP, pSt, c > 0 ? aLen + 1 : aLen, fl(aE / 7) + (c > 0 ? 1 : 0), false);
        if (rLen < 0) {
          storeRaw(m, i, null);
          continue;
        }
        const pLen = rLen;
        const pW = fl(rE / 7);
        const bW = fl(bE / 7);
        const maxW = pW >= bW ? pW : bW;
        const pMinW = pW - pLen + 1;
        const bMinW = bW - bLen + 1;
        const minW = mx(maxW - maxWOff, pMinW <= bMinW ? pMinW : bMinW);
        const sticky =
          (pMinW < minW && hasNZ(sP, pSt + mx(0, pW - minW + 1), pSt + pLen)) ||
          (bMinW < minW && hasNZ(d, bOff + mx(0, bW - minW + 1), bOff + bLen));
        const span = maxW - minW + 1;
        if (sS.length < span + 1) sS = new U32(span + 16);
        c = 0;
        for (let k = span - 1; k >= 0; --k) {
          const w = maxW - k;
          const pi = pW - w;
          const bi = bW - w;
          const s =
            (pi >= 0 && pi < pLen ? sP[pSt + pi]! : 0) +
            (bi >= 0 && bi < bLen ? d[bOff + bi]! : 0) +
            c;
          sS[k + 1] = s >= B7 ? s - B7 : s;
          c = s >= B7 ? 1 : 0;
        }
        const sSt = c > 0 ? 0 : 1;
        if (c > 0) sS[0] = c;
        rnd(sS, sSt, c > 0 ? span + 1 : span, maxW + (c > 0 ? 1 : 0), sticky);
        storeRaw(m, i, rLen < 0 ? null : sS, sSt, rLen, rE);
      }
    }
    return mat(rows[nn]![nk]!, true);
  };
}

function buildStirlingS2(
  {
    typed,
    addScalar,
    subtractScalar: _subtractScalar,
    multiplyScalar,
    divideScalar: _divideScalar,
    pow: _pow,
    factorial: _factorial,
    combinations: _combinations,
    isNegative,
    isInteger,
    number,
    bignumber,
    larger,
  }: StirlingS2Dependencies,
  roundedBigFiller?: (nn: number, nk: number) => BigNumberType
) {
  const smallCache: NumericValue[][] = [];
  const bigCache: NumericValue[][] = [];
  /**
   * The Stirling numbers of the second kind, counts the number of ways to partition
   * a set of n labelled objects into k nonempty unlabelled subsets.
   * stirlingS2 only takes integer arguments.
   * The following condition must be enforced: k <= n.
   *
   *  If n = k or k = 1 <= n, then s(n,k) = 1
   *  If k = 0 < n, then s(n,k) = 0
   *
   * Note that if either n or k is supplied as a BigNumber, the result will be
   * as well.
   *
   * Syntax:
   *
   *   math.stirlingS2(n, k)
   *
   * Examples:
   *
   *    math.stirlingS2(5, 3) //returns 25
   *
   * See also:
   *
   *    bellNumbers
   *
   * @param {Number | BigNumber} n    Total number of objects in the set
   * @param {Number | BigNumber} k    Number of objects in the subset
   * @return {Number | BigNumber}     S(n,k)
   */
  /**
   * BigNumber add and multiply round to the precision (#1118). The table runs with enough digits
   * to be exact (S(n, k) <= k^n), so the cache holds exact values for every precision. The result
   * rounds to the precision of the call.
   */
  function tableBigInt(n: bigint, k: bigint): bigint {
    if (k > n) throw new TypeError(ERR_K_GT_N);
    if (k < 0n || n < 0n) {
      throw new TypeError(ERR_NEG);
    }
    if (k === 0n) return n === 0n ? 1n : 0n;
    if (k === n) return 1n;
    let prev: bigint[] = [1n];
    const kNum = Number(k);
    const nNum = Number(n);
    for (let m = 1; m <= nNum; ++m) {
      const row: bigint[] = [0n];
      for (let i = 1; i <= m && i <= kNum; ++i) {
        const iBig = BigInt(i);
        row[i] = i === m ? 1n : iBig * prev[i]! + prev[i - 1]!;
      }
      prev = row;
    }
    return prev[kNum]!;
  }

  function exactBig(nn: number, nk: number): NumericValue {
    const C = bignumber!(1).constructor as Function & {
      precision: number;
      config(options: { precision: number }): unknown;
    };
    const precision = C.precision;
    const digits = Math.ceil(nn * Math.log10(Math.max(nk, 2))) + 10;
    C.config({ precision: Math.max(precision, digits) });
    let value: NumericValue;
    try {
      value = fill(nn, nk, true);
    } finally {
      C.config({ precision });
    }
    return (value as BigNumberType).toSignificantDigits(precision) as BigNumberType;
  }

  function integerArgument(value: NumericValue): bigint {
    if (!isInteger(value)) throw new TypeError(ERR_NEG);
    return BigInt(number(value));
  }

  return typed(name, {
    'bigint, bigint': tableBigInt,
    'bigint, number | BigNumber': (n: bigint, k: NumericValue) =>
      tableBigInt(n, integerArgument(k)),
    'number | BigNumber, bigint': (n: NumericValue, k: bigint) =>
      tableBigInt(integerArgument(n), k),
    'number | BigNumber, number | BigNumber': table,
  });

  function table(n: NumericValue, k: NumericValue): NumericValue {
    if (!isInteger(n) || isNegative(n) || !isInteger(k) || isNegative(k)) {
      throw new TypeError(ERR_NEG);
    }
    if (larger(k, n)) {
      throw new TypeError(ERR_K_GT_N);
    }

    const big = !(isNumber(n) && isNumber(k));
    const nn = number(n);
    const nk = number(k);
    if (big && roundedBigFiller) return roundedBigFiller(nn, nk);
    if (big) return exactBig(nn, nk);
    return fill(nn, nk, false);
  }

  function fill(nn: number, nk: number, big: boolean): NumericValue {
    const cache = big ? bigCache : smallCache;
    const make = big ? bignumber! : number;
    /* See if we already have the value: */
    if (cache[nn] && cache[nn].length > nk) {
      return cache[nn][nk];
    }
    if (big) {
      assertBigTable(nn, nk);
    } else {
      assertAllocSize(name, [nn + 1, nk + 1]);
    }
    /* A large table is computed row by row and is not kept, so memory stays O(k). */
    if ((nn + 1) * (nk + 1) > (big ? BIG_CACHE_MAX_ENTRIES : CACHE_MAX_ENTRIES)) {
      let prev: NumericValue[] = [make(1)];
      for (let m = 1; m <= nn; ++m) {
        const row: NumericValue[] = [make(0)];
        for (let i = 1; i <= m && i <= nk; ++i) {
          row[i] = i === m ? make(1) : addScalar(multiplyScalar(make(i), prev[i]), prev[i - 1]);
        }
        prev = row;
        /* S(m, k) does not decrease in m, so an Infinity stays Infinity. */
        if (!big && m >= nk && row[nk] === Infinity) return Infinity;
      }
      return prev[nk];
    }
    /* Fill the cache */
    for (let m = 0; m <= nn; ++m) {
      if (!cache[m]) {
        cache[m] = [m === 0 ? make(1) : make(0)];
      }
      if (m === 0) continue;
      const row = cache[m];
      const prev = cache[m - 1];
      for (let i = row.length; i <= m && i <= nk; ++i) {
        if (i === m) {
          row[i] = make(1);
        } else {
          row[i] = addScalar(multiplyScalar(make(i), prev[i]), prev[i - 1]);
        }
      }
    }
    return cache[nn][nk];
  }
}

/** Build a Stirling table with exact cached decimal coefficients. */
export const createStirlingS2 = /* #__PURE__ */ factory(
  name,
  dependencies,
  (deps: StirlingS2Dependencies) => buildStirlingS2(deps)
);

/** Build a Stirling table whose decimal steps round at the selected working precision. */
export const createRoundedStirlingS2 = /* #__PURE__ */ factory(
  name,
  dependencies,
  (deps: StirlingS2Dependencies) => buildStirlingS2(deps, createCompactBigFiller(deps))
);

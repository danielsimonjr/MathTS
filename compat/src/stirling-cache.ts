const BIG_MAX_ENTRIES = 300_000;

interface MutableDecimalFields {
  s: number;
  e: number;
  d: number[] | null;
}

function isNumberArray(value: unknown): value is number[] {
  if (!Array.isArray(value)) return false;
  for (let i = 0; i < value.length; ++i) {
    if (typeof value[i] !== 'number') return false;
  }
  return true;
}

function isDecimalFields(value: unknown): value is MutableDecimalFields {
  if (typeof value !== 'object' || value === null) return false;
  const s: unknown = Reflect.get(value, 's');
  const e: unknown = Reflect.get(value, 'e');
  const d: unknown = Reflect.get(value, 'd');
  return typeof s === 'number' && typeof e === 'number' && (d === null || isNumberArray(d));
}

function growInt8(arr: Int8Array<ArrayBuffer>): Int8Array<ArrayBuffer> {
  const next = new Int8Array(arr.length * 2);
  next.set(arr);
  return next;
}

function growInt32(arr: Int32Array<ArrayBuffer>): Int32Array<ArrayBuffer> {
  const next = new Int32Array(arr.length * 2);
  next.set(arr);
  return next;
}

function growUint32(arr: Uint32Array<ArrayBuffer>, minLength: number): Uint32Array<ArrayBuffer> {
  let nextLen = arr.length * 2;
  while (nextLen < minLength) nextLen *= 2;
  const next = new Uint32Array(nextLen);
  next.set(arr);
  return next;
}

function call1(fn: Function, a: unknown): unknown {
  return Reflect.apply(fn, undefined, [a]);
}

function call2(fn: Function, a: unknown, b: unknown): unknown {
  return Reflect.apply(fn, undefined, [a, b]);
}

function toNumber(fn: Function, value: unknown): number {
  const result = call1(fn, value);
  return typeof result === 'number' ? result : Number(result);
}

/**
 * Construct a Stirling S2 function whose BigNumber lane reproduces MathJS 15.3.0's
 * per-instance `caches.bignumber` semantics (see
 * `node_modules/mathjs/lib/esm/function/combinatorics/stirlingS2.js` lines 20-24, 82-104)
 * above 10,000 cells within the 300,000-cell guard and bounded memory:
 *
 * - Compact typed-array lane (`packBig` / `unpackBig`): stores intermediate Decimal
 *   fields (`s`, `e`, `d`) verbatim so cached values survive subsequent `precision` and
 *   `maxE` config changes without retaining up to 300,000 live BigNumber objects.
 * - Pinned object lane (`pinnedBig`): pins every cell returned to the caller (and any
 *   non-Decimal-shaped value) so repeat calls preserve object identity (`cache[n][k]`,
 *   line 84) and caller mutations to `.d` remain visible to later recurrence steps
 *   (`cache[m - 1][i]`, lines 94 and 99).
 */
export function createCompatCachedStirlingS2(
  baseFactory: (deps: Record<string, unknown>) => unknown,
  deps: Record<string, unknown>
): unknown {
  const typed: unknown = Reflect.get(deps, 'typed');
  const addScalar: unknown = Reflect.get(deps, 'addScalar');
  const multiplyScalar: unknown = Reflect.get(deps, 'multiplyScalar');
  const isNegative: unknown = Reflect.get(deps, 'isNegative');
  const isInteger: unknown = Reflect.get(deps, 'isInteger');
  const number: unknown = Reflect.get(deps, 'number');
  const bignumber: unknown = Reflect.get(deps, 'bignumber');
  const larger: unknown = Reflect.get(deps, 'larger');

  if (
    typeof typed !== 'function' ||
    typeof addScalar !== 'function' ||
    typeof multiplyScalar !== 'function' ||
    typeof isNegative !== 'function' ||
    typeof isInteger !== 'function' ||
    typeof number !== 'function' ||
    typeof bignumber !== 'function' ||
    typeof larger !== 'function'
  ) {
    return baseFactory(deps);
  }

  const compactRows: number[][] = [];
  const pinnedBig: unknown[][] = [];
  let cellSign: Int8Array<ArrayBuffer> | undefined;
  let cellExp: Int32Array<ArrayBuffer> | undefined;
  let cellOff: Uint32Array<ArrayBuffer> | undefined;
  let cellLen: Int32Array<ArrayBuffer> | undefined;
  let cellCount = 0;
  let wordPool: Uint32Array<ArrayBuffer> | undefined;
  let wordCount = 0;

  const packBig = (value: unknown): number => {
    if (!isDecimalFields(value)) return -1;
    if (!cellSign || !cellExp || !cellOff || !cellLen || !wordPool) {
      cellSign = new Int8Array(1024);
      cellExp = new Int32Array(1024);
      cellOff = new Uint32Array(1024);
      cellLen = new Int32Array(1024);
      wordPool = new Uint32Array(4096);
    } else if (cellCount === cellSign.length) {
      cellSign = growInt8(cellSign);
      cellExp = growInt32(cellExp);
      cellOff = growUint32(cellOff, cellOff.length * 2);
      cellLen = growInt32(cellLen);
    }
    const id = cellCount++;
    const { s, e, d } = value;
    if (d === null) {
      const nan = Number.isNaN(s);
      cellSign[id] = nan ? 0 : s;
      cellExp[id] = 0;
      cellOff[id] = 0;
      cellLen[id] = nan ? -2 : -1;
    } else {
      const len = d.length;
      if (wordCount + len > wordPool.length) {
        wordPool = growUint32(wordPool, wordCount + len);
      }
      cellSign[id] = s;
      cellExp[id] = e;
      cellOff[id] = wordCount;
      cellLen[id] = len;
      for (let j = 0; j < len; ++j) {
        const word = d[j];
        if (word !== undefined) {
          wordPool[wordCount + j] = word;
        }
      }
      wordCount += len;
    }
    return id;
  };

  const unpackBig = (id: number): unknown => {
    const obj = call1(bignumber, 0);
    if (
      typeof obj === 'object' &&
      obj !== null &&
      cellSign !== undefined &&
      cellExp !== undefined &&
      cellOff !== undefined &&
      cellLen !== undefined &&
      wordPool !== undefined
    ) {
      const len = cellLen[id];
      const sign = cellSign[id];
      if (len === undefined || sign === undefined) {
        return obj;
      }
      if (len === -2) {
        Reflect.set(obj, 's', NaN);
        Reflect.set(obj, 'e', NaN);
        Reflect.set(obj, 'd', null);
      } else if (len === -1) {
        Reflect.set(obj, 's', sign);
        Reflect.set(obj, 'e', NaN);
        Reflect.set(obj, 'd', null);
      } else {
        const off = cellOff[id];
        const exp = cellExp[id];
        if (off === undefined || exp === undefined) {
          return obj;
        }
        const d = new Array<number>(len);
        for (let j = 0; j < len; ++j) {
          d[j] = wordPool[off + j] ?? 0;
        }
        Reflect.set(obj, 's', sign);
        Reflect.set(obj, 'e', exp);
        Reflect.set(obj, 'd', d);
      }
    }
    return obj;
  };

  const getCell = (m: number, i: number, pin: boolean): unknown => {
    const pinnedRow = pinnedBig[m];
    if (pinnedRow !== undefined && pinnedRow[i] !== undefined) {
      return pinnedRow[i];
    }
    const row = compactRows[m];
    if (row !== undefined && i < row.length) {
      const id = row[i];
      if (id !== undefined && id >= 0) {
        const value = unpackBig(id);
        if (pin) {
          (pinnedBig[m] ??= [])[i] = value;
        }
        return value;
      }
    }
    return undefined;
  };

  const storeCell = (m: number, i: number, value: unknown): void => {
    const row = (compactRows[m] ??= []);
    const id = packBig(value);
    if (id < 0) {
      (pinnedBig[m] ??= [])[i] = value;
      row[i] = -1;
    } else {
      row[i] = id;
    }
  };

  const fillRoundedBig = (nn: number, nk: number): unknown => {
    const existing = getCell(nn, nk, true);
    if (existing !== undefined) {
      return existing;
    }
    if ((nn + 1) * (nk + 1) > BIG_MAX_ENTRIES) {
      throw new RangeError(
        `stirlingS2: (n + 1) * (k + 1) (${(nn + 1) * (nk + 1)}) exceeds maximum ${BIG_MAX_ENTRIES}`
      );
    }

    let prevRow: unknown[] | undefined;
    let targetValue: unknown;

    for (let m = 0; m <= nn; ++m) {
      let currRow: unknown[] | undefined;
      let row = compactRows[m];
      if (row === undefined) {
        const v0 = call1(bignumber, m === 0 ? 1 : 0);
        storeCell(m, 0, v0);
        row = compactRows[m];
        currRow = [v0];
      }
      if (m === 0) {
        prevRow = currRow;
        if (nn === 0 && nk === 0) {
          targetValue = currRow?.[0];
        }
        continue;
      }
      if (row === undefined) {
        continue;
      }
      const limit = Math.min(m, nk);
      if (row.length <= limit) {
        currRow ??= [];
        for (let i = row.length; i <= limit; ++i) {
          let value: unknown;
          if (i === m) {
            value = call1(bignumber, 1);
          } else {
            const prevI = prevRow?.[i] ?? getCell(m - 1, i, false);
            const prevI1 = prevRow?.[i - 1] ?? getCell(m - 1, i - 1, false);
            value = call2(addScalar, call2(multiplyScalar, call1(bignumber, i), prevI), prevI1);
          }
          storeCell(m, i, value);
          currRow[i] = value;
        }
      }
      if (m === nn && currRow !== undefined && currRow[nk] !== undefined) {
        targetValue = currRow[nk];
      }
      prevRow = currRow;
    }

    if (targetValue !== undefined) {
      (pinnedBig[nn] ??= [])[nk] = targetValue;
      return targetValue;
    }
    return getCell(nn, nk, true);
  };

  const wrappedTyped = Object.assign(
    (name: string, signatures: Record<string, unknown>): unknown => {
      const key = 'number | BigNumber, number | BigNumber';
      const original = signatures[key];
      if (name === 'stirlingS2' && typeof original === 'function') {
        signatures = {
          ...signatures,
          [key]: (n: unknown, k: unknown): unknown => {
            if (typeof n === 'number' && typeof k === 'number') {
              return call2(original, n, k);
            }
            if (
              call1(isInteger, n) !== true ||
              call1(isNegative, n) === true ||
              call1(isInteger, k) !== true ||
              call1(isNegative, k) === true
            ) {
              throw new TypeError('Non-negative integer value expected in function stirlingS2');
            }
            if (call2(larger, k, n) === true) {
              throw new TypeError('k must be less than or equal to n in function stirlingS2');
            }
            return fillRoundedBig(toNumber(number, n), toNumber(number, k));
          },
        };
      }
      return call2(typed, name, signatures);
    },
    typed
  );

  return baseFactory({ ...deps, typed: wrappedTyped });
}

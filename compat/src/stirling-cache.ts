const BIG_MAX_ENTRIES = 300_000;

interface MutableDecimalFields {
  s: number;
  e: number;
  d: number[] | null;
}

function isDecimalFields(value: unknown): value is MutableDecimalFields {
  return (
    typeof value === 'object' && value !== null && 's' in value && 'e' in value && 'd' in value
  );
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

interface StirlingDeps {
  typed?: unknown;
  addScalar?: unknown;
  multiplyScalar?: unknown;
  isNegative?: unknown;
  isInteger?: unknown;
  number?: unknown;
  bignumber?: unknown;
  larger?: unknown;
}

type UnaryFn = (x: unknown) => unknown;
type BinaryFn = (x: unknown, y: unknown) => unknown;
type PredicateFn = (x: unknown) => boolean;
type BinaryPredicateFn = (x: unknown, y: unknown) => boolean;

/**
 * Wrap a Stirling factory so BigNumber calls preserve per-instance rounded cache
 * behavior above 10,000 cells while keeping unobserved intermediate cells compact.
 */
export function withRoundedStirlingBigCache<
  T extends ((deps: Record<string, unknown>) => unknown) & {
    fn?: string;
    dependencies?: string[];
    meta?: Record<string, unknown>;
  },
>(baseFactory: T): T {
  const wrapped = ((deps: Record<string, unknown>): unknown => {
    const { typed, addScalar, multiplyScalar, isNegative, isInteger, number, bignumber, larger } =
      deps as StirlingDeps;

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

    const addFn = addScalar as BinaryFn;
    const mulFn = multiplyScalar as BinaryFn;
    const isNegFn = isNegative as PredicateFn;
    const isIntFn = isInteger as PredicateFn;
    const numFn = number as (x: unknown) => number;
    const bigFn = bignumber as UnaryFn;
    const largerFn = larger as BinaryPredicateFn;

    const compactRows: number[][] = [];
    const pinnedBig: unknown[][] = [];
    let cellSign: Int8Array<ArrayBuffer> | undefined;
    let cellExp: Int32Array<ArrayBuffer> | undefined;
    let cellOff: Uint32Array<ArrayBuffer> | undefined;
    let cellLen: Int32Array<ArrayBuffer> | undefined;
    let cellCount = 0;
    let wordPool: Uint32Array<ArrayBuffer> | undefined;
    let wordCount = 0;

    let protoChecked = false;
    let origProto: Record<string, unknown> | null = null;
    let origPlus: unknown;
    let origAdd: unknown;
    let origTimes: unknown;
    let origMul: unknown;

    const isBigObserved = (): boolean => {
      if (!protoChecked) {
        protoChecked = true;
        const standardDeps =
          'signatures' in addScalar &&
          addScalar.name === 'addScalar' &&
          'signatures' in multiplyScalar &&
          multiplyScalar.name === 'multiplyScalar' &&
          'signatures' in bignumber &&
          bignumber.name === 'bignumber';
        if (standardDeps) {
          try {
            const proto = Object.getPrototypeOf(bigFn(0)) as Record<string, unknown> | null;
            if (proto !== null) {
              const isDefaultMethod = (fn: unknown, expected: string): boolean =>
                typeof fn === 'function' && (fn.name === 'value' || fn.name === expected);
              if (
                isDefaultMethod(proto.plus, 'plus') &&
                isDefaultMethod(proto.add, 'add') &&
                isDefaultMethod(proto.times, 'times') &&
                isDefaultMethod(proto.mul, 'mul')
              ) {
                origProto = proto;
                origPlus = proto.plus;
                origAdd = proto.add;
                origTimes = proto.times;
                origMul = proto.mul;
              }
            }
          } catch {
            origProto = null;
          }
        }
      }
      if (origProto === null) return true;
      return (
        origProto.plus !== origPlus ||
        origProto.add !== origAdd ||
        origProto.times !== origTimes ||
        origProto.mul !== origMul
      );
    };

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
          wordPool[wordCount + j] = d[j]!;
        }
        wordCount += len;
      }
      return id;
    };

    const unpackBig = (id: number): unknown => {
      const obj = bigFn(0);
      if (typeof obj === 'object' && obj !== null) {
        const len = cellLen![id]!;
        const sign = cellSign![id]!;
        if (len === -2) {
          Reflect.set(obj, 's', NaN);
          Reflect.set(obj, 'e', NaN);
          Reflect.set(obj, 'd', null);
        } else if (len === -1) {
          Reflect.set(obj, 's', sign);
          Reflect.set(obj, 'e', NaN);
          Reflect.set(obj, 'd', null);
        } else {
          const d = new Array<number>(len);
          const off = cellOff![id]!;
          for (let j = 0; j < len; ++j) {
            d[j] = wordPool![off + j]!;
          }
          Reflect.set(obj, 's', sign);
          Reflect.set(obj, 'e', cellExp![id]!);
          Reflect.set(obj, 'd', d);
        }
      }
      return obj;
    };

    const getCell = (m: number, i: number, pin: boolean): unknown => {
      const pinnedRow = pinnedBig[m];
      if (pinnedRow && pinnedRow[i] !== undefined) {
        return pinnedRow[i];
      }
      const row = compactRows[m];
      if (row && i < row.length) {
        const id = row[i]!;
        if (id >= 0) {
          const value = unpackBig(id);
          if (pin) {
            (pinnedBig[m] ??= [])[i] = value;
          }
          return value;
        }
      }
      return undefined;
    };

    const storeCell = (m: number, i: number, value: unknown, observed: boolean): void => {
      const row = (compactRows[m] ??= []);
      if (observed) {
        (pinnedBig[m] ??= [])[i] = value;
        row[i] = -1;
        return;
      }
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

      const observed = isBigObserved();
      let prevRow: unknown[] | undefined;
      let targetValue: unknown;

      for (let m = 0; m <= nn; ++m) {
        let currRow: unknown[] | undefined;
        if (!compactRows[m]) {
          const v0 = bigFn(m === 0 ? 1 : 0);
          storeCell(m, 0, v0, observed);
          currRow = [v0];
        }
        if (m === 0) {
          prevRow = currRow;
          if (nn === 0 && nk === 0) {
            targetValue = currRow?.[0];
          }
          continue;
        }
        const row = compactRows[m]!;
        const limit = Math.min(m, nk);
        if (row.length <= limit) {
          currRow ??= [];
          for (let i = row.length; i <= limit; ++i) {
            let value: unknown;
            if (i === m) {
              value = bigFn(1);
            } else {
              const prevI = prevRow?.[i] ?? getCell(m - 1, i, false);
              const prevI1 = prevRow?.[i - 1] ?? getCell(m - 1, i - 1, false);
              value = addFn(mulFn(bigFn(i), prevI), prevI1);
            }
            storeCell(m, i, value, observed);
            currRow[i] = value;
          }
        }
        if (m === nn && currRow && currRow[nk] !== undefined) {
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
          const origFn = original as BinaryFn;
          signatures = {
            ...signatures,
            [key]: (n: unknown, k: unknown): unknown => {
              if (typeof n === 'number' && typeof k === 'number') {
                return origFn(n, k);
              }
              if (!isIntFn(n) || isNegFn(n) || !isIntFn(k) || isNegFn(k)) {
                throw new TypeError('Non-negative integer value expected in function stirlingS2');
              }
              if (largerFn(k, n)) {
                throw new TypeError('k must be less than or equal to n in function stirlingS2');
              }
              return fillRoundedBig(numFn(n), numFn(k));
            },
          };
        }
        return (typed as (n: string, s: Record<string, unknown>) => unknown)(name, signatures);
      },
      typed
    );

    return baseFactory({ ...deps, typed: wrappedTyped });
  }) as T;

  if (baseFactory.fn !== undefined) wrapped.fn = baseFactory.fn;
  if (baseFactory.dependencies !== undefined) wrapped.dependencies = baseFactory.dependencies;
  if (baseFactory.meta !== undefined) wrapped.meta = baseFactory.meta;
  return wrapped;
}

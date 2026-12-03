/**
 * The statistics functions of mathjs 15.3.0 (#1788): `min`, `max`, `sum`, `prod`,
 * `mean`, `median`, `mode`, `mad`, `variance`, `std`, `cumsum`, `quantileSeq`, `corr`.
 *
 * The native reductions differ from mathjs by design: they validate a dimension
 * argument first, they reduce `prod` and `median` along a dimension, they use a
 * compensated sum, and they word their errors themselves. mathjs defines these
 * functions in terms of its own `add`, `divide`, `compare`, ... and of the order in
 * which it visits the values, and both show in the results (the type of a mixed sum,
 * which value of a bad list an error names). Each function here follows the source of
 * mathjs 15.3.0 (`lib/esm/function/statistics/`) statement by statement, on the
 * dependencies of the instance kernel (see `mathjs-kernel.ts`).
 */
import type { KernelResolver } from './mathjs-kernel.js';
import { withMathjsDispatchOrder, type DispatchRegistry } from './mathjs-dispatch-order.js';

type Fn = (...args: unknown[]) => unknown;
type Signatures = Record<string, (...args: never[]) => unknown>;
type TypedBuilder = (name: string, signatures: Signatures) => Fn;

/** A matrix as the mathjs statistics use it. */
interface MatrixValue {
  valueOf(): unknown[];
  toArray(): unknown[];
  size(): number[];
  datatype(): string | undefined;
  storage(): string;
  create(data: unknown, datatype?: string): unknown;
  forEach(callback: (value: unknown) => void, skipZeros: boolean, isUnary: boolean): void;
}

type Collection = unknown[] | MatrixValue;

/** mathjs `isMatrix`: the prototype of the value has `isMatrix`. */
function isMatrix(x: unknown): x is MatrixValue {
  return (
    typeof x === 'object' &&
    x !== null &&
    (Object.getPrototypeOf(x) as { isMatrix?: boolean } | null)?.isMatrix === true
  );
}

function isCollection(x: unknown): x is Collection {
  return Array.isArray(x) || isMatrix(x);
}

function containsCollections(array: unknown[]): boolean {
  for (let i = 0; i < array.length; i++) {
    if (isCollection(array[i])) return true;
  }
  return false;
}

/** mathjs `arraySize`: the length of each first element, without validation. */
function arraySize(x: unknown): number[] {
  const s: number[] = [];
  let value = x;
  while (Array.isArray(value)) {
    s.push(value.length);
    value = value[0];
  }
  return s;
}

/** mathjs `flatten`: a value that is not an array is returned as it is. */
function flatten(array: unknown): unknown[] {
  if (!Array.isArray(array)) return array as unknown[];
  const flat: unknown[] = [];
  const walk = (items: unknown[]): void => {
    for (let i = 0; i < items.length; i++) {
      const item = items[i];
      if (Array.isArray(item)) walk(item);
      else flat.push(item);
    }
  };
  walk(array);
  return flat;
}

function arrayDeepForEach(value: unknown, callback: (value: unknown) => void): void {
  if (Array.isArray(value)) {
    for (let i = 0; i < value.length; i++) arrayDeepForEach(value[i], callback);
  } else {
    callback(value);
  }
}

/** mathjs `deepForEach` of `utils/collection.js`. */
function deepForEach(array: Collection, callback: (value: unknown) => void): void {
  if (isMatrix(array)) {
    array.forEach((x) => callback(x), false, true);
  } else if (array.length !== 0) {
    arrayDeepForEach(array, callback);
  }
}

/** mathjs `_switch`: the transpose of the first two levels. */
function switchLevels(mat: unknown[][]): unknown[][] {
  const I = mat.length;
  const J = mat[0].length;
  const ret: unknown[][] = [];
  for (let j = 0; j < J; j++) {
    const tmp: unknown[] = [];
    for (let i = 0; i < I; i++) tmp.push(mat[i][j]);
    ret.push(tmp);
  }
  return ret;
}

type IndexErrorClass = new (index: number, max: number) => Error;

function reduceLevels(mat: unknown[], dim: number, callback: (a: unknown, b: unknown) => unknown) {
  let ret: unknown[];
  if (dim <= 0) {
    if (!Array.isArray(mat[0])) {
      let val = mat[0];
      for (let i = 1; i < mat.length; i++) val = callback(val, mat[i]);
      return val;
    }
    const tran = switchLevels(mat as unknown[][]);
    ret = [];
    for (let i = 0; i < tran.length; i++) ret[i] = reduceLevels(tran[i], dim - 1, callback);
    return ret;
  }
  ret = [];
  for (let i = 0; i < mat.length; i++) {
    ret[i] = reduceLevels(mat[i] as unknown[], dim - 1, callback);
  }
  return ret;
}

/**
 * The data of an Array or of a dense matrix when every leaf is a number, else
 * `undefined` (also for an empty collection and for a sparse matrix). The data is the
 * collection's own nested Array, not a copy.
 *
 * The reductions below use it for a fast path. On numbers the mathjs functions they
 * fold with are plain operators (`add` is `+`, `multiplyScalar` is `*`, `divide` is
 * `/`), so a loop over the leaves gives the same double as the fold, and skips one
 * typed-function dispatch per value.
 */
function numberDataOf(collection: Collection): unknown[] | undefined {
  const data = Array.isArray(collection)
    ? collection
    : collection.storage() === 'dense'
      ? collection.valueOf()
      : undefined;
  // at least one leaf: `[[]]` holds no value, and mathjs throws for it
  return data !== undefined && numberLeafCount(data) > 0 ? data : undefined;
}

/** The count of the leaves of nested data, or -1 when a leaf is not a number. */
function numberLeafCount(items: unknown[]): number {
  let count = 0;
  for (let i = 0; i < items.length; i++) {
    const item = items[i];
    if (typeof item === 'number') {
      count++;
    } else {
      const inner = Array.isArray(item) ? numberLeafCount(item) : -1;
      if (inner < 0) return -1;
      count += inner;
    }
  }
  return count;
}

/**
 * Fold the leaves of number data from the left, in the order of mathjs `deepForEach`.
 * The first leaf is the start value, as in the mathjs folds (`sum === undefined ? value
 * : add(sum, value)`), so a lone `-0` stays `-0`.
 */
function foldNumbers(items: unknown[], step: (acc: number, value: number) => number): number {
  // a flat Array, the usual case: one loop without a closure variable
  const first = items[0];
  if (typeof first === 'number') {
    let acc = first;
    let i = 1;
    for (; i < items.length; i++) {
      const item = items[i];
      if (typeof item !== 'number') break;
      acc = step(acc, item);
    }
    if (i === items.length) return acc;
  }
  let acc = 0;
  let started = false;
  const walk = (level: unknown[]): void => {
    for (let i = 0; i < level.length; i++) {
      const item = level[i];
      if (typeof item !== 'number') {
        walk(item as unknown[]);
      } else if (started) {
        acc = step(acc, item);
      } else {
        acc = item;
        started = true;
      }
    }
  };
  walk(items);
  return acc;
}

/** {@link foldNumbers} with `+`, as its own loop: a shared step function is not inlined. */
function sumNumbers(items: unknown[]): number {
  const first = items[0];
  if (typeof first === 'number') {
    let acc = first;
    let i = 1;
    for (; i < items.length; i++) {
      const item = items[i];
      if (typeof item !== 'number') break;
      acc += item;
    }
    if (i === items.length) return acc;
  }
  return foldNumbers(items, plusNumbers);
}

/** {@link foldNumbers} with `*`, as its own loop. */
function productOfNumbers(items: unknown[]): number {
  const first = items[0];
  if (typeof first === 'number') {
    let acc = first;
    let i = 1;
    for (; i < items.length; i++) {
      const item = items[i];
      if (typeof item !== 'number') break;
      acc *= item;
    }
    if (i === items.length) return acc;
  }
  return foldNumbers(items, timesNumbers);
}

/** The leaves of number data as one flat Array (the data itself when it is flat). */
function flatNumbers(items: unknown[]): number[] {
  let flat = true;
  for (let i = 0; i < items.length; i++) {
    if (typeof items[i] !== 'number') {
      flat = false;
      break;
    }
  }
  if (flat) return items as number[];
  const leaves: number[] = [];
  const collect = (level: unknown[]): void => {
    for (let i = 0; i < level.length; i++) {
      const item = level[i];
      if (typeof item === 'number') leaves.push(item);
      else collect(item as unknown[]);
    }
  };
  collect(items);
  return leaves;
}

const plusNumbers = (a: number, b: number): number => a + b;
/**
 * `add` as the callback of a reduction along a dimension: two numbers are added with
 * `+`, which is what `add` does with them; every other pair (two rows of a ragged Array,
 * a BigNumber) goes to `add`.
 */
const addOrPlus =
  (add: Fn) =>
  (a: unknown, b: unknown): unknown =>
    typeof a === 'number' && typeof b === 'number' ? a + b : add(a, b);
const timesNumbers = (a: number, b: number): number => a * b;

interface ToleranceConfig {
  relTol?: number;
  absTol?: number;
}

function tolerancesAreValid(config: ToleranceConfig): boolean {
  return (config.relTol ?? 1) > 0 && (config.absTol ?? 0) >= 0;
}

function holdsOnlyFlatNumbers(items: unknown[]): boolean {
  for (let i = 0; i < items.length; i++) {
    if (typeof items[i] !== 'number') return false;
  }
  return true;
}

/**
 * mathjs `compare` of two numbers: 0 when they are equal within `relTol` / `absTol`
 * (`nearlyEqual` of mathjs 15.3.0), else 1 or -1. A NaN is never nearly equal, and is
 * not larger, so it compares as -1.
 */
function compareNumbers(x: number, y: number, config: ToleranceConfig): number {
  if (x === y) return 0;
  if (x === x && y === y && Number.isFinite(x) && Number.isFinite(y)) {
    const relTol = config.relTol ?? 1e-12;
    const absTol = config.absTol ?? 1e-15;
    if (Math.abs(x - y) <= Math.max(relTol * Math.max(Math.abs(x), Math.abs(y)), absTol)) {
      return 0;
    }
  }
  return x > y ? 1 : -1;
}

/** mathjs `safeNumberType`. */
function safeNumberType(
  numberStr: string,
  config: { number?: string; numberFallback?: string }
): string | undefined {
  if (config.number === 'bigint') {
    try {
      BigInt(numberStr);
    } catch {
      return config.numberFallback;
    }
  }
  return config.number;
}

/** The dependencies of the statistics that are not kernel functions. */
export interface MathjsStatisticsContext {
  /** The `IndexError` class of the instance. */
  IndexError: IndexErrorClass;
  /** The live config of the instance. */
  config: { number?: string; numberFallback?: string; relTol?: number; absTol?: number };
  /**
   * The native `variance` and `std` of flat number data: `(data, normalization)`.
   * compat keeps them for data of finite numbers (#1280): they rescale data whose
   * squared deviations leave the range of a double, where the mathjs formula gives 0
   * or Infinity. On other number data the mathjs formula runs (`mathjsNumberVariance`):
   * the two can differ in the last digit (`variance` of a 4x3x2 Array along dim 1).
   */
  nativeVariance: (data: number[], normalization: string) => unknown;
  nativeStd: (data: number[], normalization: string) => unknown;
}

const NORMALIZATIONS: ReadonlySet<string> = new Set(['unbiased', 'uncorrected', 'biased']);

/** The leaves when all of them are finite numbers (the domain of the native variance). */
function finiteNumberLeavesOf(collection: Collection): number[] | undefined {
  const data = numberDataOf(collection);
  if (data === undefined) return undefined;
  const leaves = flatNumbers(data);
  for (let i = 0; i < leaves.length; i++) {
    if (!Number.isFinite(leaves[i])) return undefined;
  }
  return leaves;
}

/** The smallest positive normal double: a square below it has lost digits. */
const MIN_NORMAL = 2.2250738585072014e-308;

/**
 * The variance of finite numbers by the formula of mathjs 15.3.0 (the sum, the mean, the
 * sum of the squared deviations, in the order of the values), or `undefined` when that
 * formula leaves the range of a double: a sum that overflows, or a squared deviation that
 * underflows to a subnormal or to 0. There compat keeps the native variance (#1280), which
 * rescales the data; everywhere else the result is the double that mathjs returns.
 */
function mathjsNumberVariance(leaves: number[], normalization: string): number | undefined {
  const n = leaves.length;
  let sum = leaves[0];
  for (let i = 1; i < n; i++) sum += leaves[i];
  const mean = sum / n;
  if (!Number.isFinite(mean)) return undefined;
  let sq = 0;
  for (let i = 0; i < n; i++) {
    const diff = leaves[i] - mean;
    const term = diff * diff;
    if (term === 0 ? diff !== 0 : term < MIN_NORMAL) return undefined;
    sq = i === 0 ? term : sq + term;
  }
  if (!Number.isFinite(sq)) return undefined;
  switch (normalization) {
    case 'uncorrected':
      return sq / n;
    case 'biased':
      return sq / (n + 1);
    default:
      return n === 1 ? 0 : sq / (n - 1);
  }
}

const STATISTICS_NAMES = [
  'min',
  'max',
  'sum',
  'prod',
  'mean',
  'median',
  'mode',
  'mad',
  'variance',
  'std',
  'cumsum',
  'quantileSeq',
  'corr',
] as const;

/** The name of a statistics function that compat defines here. */
export type MathjsStatisticsName = (typeof STATISTICS_NAMES)[number];

/**
 * Two dependencies of the statistics that the kernel also takes from here, because the
 * factory of each differs from mathjs in a way that shows in a statistic:
 * - `partitionSelect`: mathjs runs a quickselect with a `Math.random()` pivot and calls
 *   `compare` on the pairs that this pivot gives. The native selection is deterministic
 *   and faster, and compares other pairs, so `median` and `quantileSeq` of a list with a
 *   value that has no order named another value in their error, and returned the other
 *   one of two values that compare as equal (`1` and `true`, `0` and `-0`).
 * - `sqrt`: mathjs has no Fraction signature, so `std` of Fractions is the conversion
 *   error of typed-function. The native `sqrt` returns a number.
 */
export type MathjsStatisticsDependencyName = 'partitionSelect' | 'sqrt';

/**
 * The kernel overrides of the statistics: each builds one function from the resolver.
 * A function that needs another statistic (`std` needs `variance`) resolves it, so the
 * kernel builds each of them once.
 */
export function mathjsStatisticsOverrides(
  context: MathjsStatisticsContext
): Record<
  MathjsStatisticsName | MathjsStatisticsDependencyName,
  (resolve: KernelResolver) => unknown
> {
  const { IndexError, config, nativeVariance, nativeStd } = context;

  const dep = (resolve: KernelResolver, name: string): Fn => resolve(name) as Fn;
  const typedOf = (resolve: KernelResolver): TypedBuilder => resolve('typed') as TypedBuilder;
  const typedRegistry = (resolve: KernelResolver): TypedBuilder & DispatchRegistry =>
    resolve('typed') as TypedBuilder & DispatchRegistry;

  /** mathjs `improveErrorMessage`; `value` is passed only by the call sites that pass it. */
  function improveErrorMessage(
    resolve: KernelResolver,
    err: unknown,
    fnName: string,
    ...value: unknown[]
  ): unknown {
    const typeOf = dep(resolve, 'typeOf');
    let details: string;
    if (String(err).includes('Unexpected type')) {
      details =
        value.length > 0
          ? ' (type: ' + String(typeOf(value[0])) + ', value: ' + JSON.stringify(value[0]) + ')'
          : ' (type: ' + String((err as { data: { actual: unknown } }).data.actual) + ')';
      return new TypeError(
        'Cannot calculate ' + fnName + ', unexpected type of argument' + details
      );
    }
    if (String(err).includes('complex numbers')) {
      details =
        value.length > 0
          ? ' (type: ' + String(typeOf(value[0])) + ', value: ' + JSON.stringify(value[0]) + ')'
          : '';
      return new TypeError(
        'Cannot calculate ' +
          fnName +
          ', no ordering relation is defined for complex numbers' +
          details
      );
    }
    return err;
  }

  /** mathjs `reduce` of `utils/collection.js`. */
  function reduce(mat: Collection, dim: number, callback: (a: unknown, b: unknown) => unknown) {
    const size = Array.isArray(mat) ? arraySize(mat) : mat.size();
    if (dim < 0 || dim >= size.length) {
      throw new IndexError(dim, size.length);
    }
    if (isMatrix(mat)) {
      const res = reduceLevels(mat.valueOf(), dim, callback);
      return Array.isArray(res) ? mat.create(res) : res;
    }
    return reduceLevels(mat, dim, callback);
  }

  function extremum(name: 'min' | 'max', resolve: KernelResolver): unknown {
    const typed = typedOf(resolve);
    const numeric = dep(resolve, 'numeric');
    const beats = dep(resolve, name === 'max' ? 'larger' : 'smaller');
    const mathIsNaN = dep(resolve, 'isNaN');

    function pick(x: unknown, y: unknown): unknown {
      try {
        return beats(x, y) ? x : y;
      } catch (err) {
        throw improveErrorMessage(resolve, err, name, y);
      }
    }

    // The fold of mathjs on numbers: a NaN replaces the result, and a later value wins
    // only when `larger` (or `smaller`) says so, which is false unless it is beyond the
    // result by more than the tolerance. The typed function is asked only for a value
    // that the plain operator already puts beyond the result, so its answer is the same
    // and most values cost one comparison. An invalid tolerance makes `larger` throw on
    // every pair, so that config takes the fold itself.
    const isMax = name === 'max';
    const stepNumbers = (res: number, value: number): number => {
      if (value !== value) return value;
      return (isMax ? value > res : value < res) && beats(value, res) ? value : res;
    };
    // The same for the reduction along a dimension, which has no NaN rule in mathjs: two
    // numbers of which the first is not beyond the second need no typed call.
    const pickFast = (x: unknown, y: unknown): unknown =>
      typeof x === 'number' &&
      typeof y === 'number' &&
      !(isMax ? x > y : x < y) &&
      tolerancesValid()
        ? y
        : pick(x, y);
    const tolerancesValid = (): boolean => (config.relTol ?? 1) > 0 && (config.absTol ?? 0) >= 0;

    function all(array: Collection): unknown {
      const data = tolerancesValid() ? numberDataOf(array) : undefined;
      if (data !== undefined) return foldNumbers(data, stepNumbers);
      let res: unknown;
      deepForEach(array, (value) => {
        try {
          if (mathIsNaN(value)) {
            res = value;
          } else if (res === undefined || beats(value, res)) {
            res = value;
          }
        } catch (err) {
          throw improveErrorMessage(resolve, err, name, value);
        }
      });
      if (res === undefined) {
        throw new Error('Cannot calculate ' + name + ' of an empty array');
      }
      if (typeof res === 'string') {
        res = numeric(res, safeNumberType(res, config));
      }
      return res;
    }

    return typed(name, {
      'Array | Matrix': all,
      'Array | Matrix, number | BigNumber': (array: Collection, dim: { valueOf(): number }) =>
        reduce(array, dim.valueOf(), pickFast),
      '...': (args: unknown[]) => {
        if (containsCollections(args)) {
          throw new TypeError('Scalar values expected in function ' + name);
        }
        return all(args);
      },
    });
  }

  return {
    partitionSelect: (resolve) => {
      const typed = typedOf(resolve);
      const isNumeric = dep(resolve, 'isNumeric');
      const mathIsNaN = dep(resolve, 'isNaN');
      const compare = dep(resolve, 'compare');
      type Order = (a: unknown, b: unknown) => number;
      const asc = compare as Order;
      const desc: Order = (a, b) => -(compare(a, b) as number);
      // `compare` of two numbers, without the dispatch: 0 within the tolerance of the
      // config, else the sign of the difference. A list of numbers is selected with it.
      const ascNumbers: Order = (a, b) => compareNumbers(a as number, b as number, config);

      function quickSelect(arr: unknown[], k: number, given: Order): unknown {
        if (k >= arr.length) {
          throw new Error('k out of bounds');
        }
        let order = given;
        if (given === asc && tolerancesAreValid(config) && holdsOnlyFlatNumbers(arr)) {
          // a NaN would make the loop below endless
          for (let i = 0; i < arr.length; i++) {
            if (arr[i] !== arr[i]) return arr[i];
          }
          order = ascNumbers;
        } else {
          for (let i = 0; i < arr.length; i++) {
            if (isNumeric(arr[i]) && mathIsNaN(arr[i])) {
              return arr[i];
            }
          }
        }
        let from = 0;
        let to = arr.length - 1;
        // when from == to the kth element is reached
        while (from < to) {
          let r = from;
          let w = to;
          const pivot = arr[Math.floor(Math.random() * (to - from + 1)) + from];
          // stop when the reader and the writer meet
          while (r < w) {
            if (order(arr[r], pivot) >= 0) {
              // put the large values at the end
              const tmp = arr[w];
              arr[w] = arr[r];
              arr[r] = tmp;
              --w;
            } else {
              ++r;
            }
          }
          // after a step up (r++), step one down when arr[r] > pivot
          if (order(arr[r], pivot) > 0) {
            --r;
          }
          // the r pointer is on the end of the first k elements
          if (k <= r) {
            to = r;
          } else {
            from = r + 1;
          }
        }
        return arr[k];
      }

      function select(x: Collection, k: number, order: Order): unknown {
        if (!Number.isInteger(k) || k < 0) {
          throw new Error('k must be a non-negative integer');
        }
        if (isMatrix(x)) {
          if (x.size().length > 1) {
            throw new Error('Only one dimensional matrices supported');
          }
          return quickSelect(x.valueOf(), k, order);
        }
        return Array.isArray(x) ? quickSelect(x, k, order) : undefined;
      }

      return typed('partitionSelect', {
        'Array | Matrix, number': (x: Collection, k: number) => select(x, k, asc),
        'Array | Matrix, number, string': (x: Collection, k: number, order: string) => {
          if (order === 'asc') return select(x, k, asc);
          if (order === 'desc') return select(x, k, desc);
          throw new Error('Compare string must be "asc" or "desc"');
        },
        'Array | Matrix, number, function': select,
      });
    },

    sqrt: (resolve) => {
      const typed = typedOf(resolve);
      const Complex = resolve('Complex') as new (re: number, im: number) => { sqrt(): unknown };
      const predictable = (): boolean =>
        (resolve('config') as { predictable?: boolean }).predictable === true;

      function sqrtNumber(x: number): unknown {
        if (Number.isNaN(x)) return NaN;
        if (x >= 0 || predictable()) return Math.sqrt(x);
        return new Complex(x, 0).sqrt();
      }

      return typed('sqrt', {
        number: sqrtNumber,
        Complex: (x: { sqrt(): unknown }) => x.sqrt(),
        BigNumber: (x: { isNegative(): boolean; sqrt(): unknown; toNumber(): number }) =>
          !x.isNegative() || predictable() ? x.sqrt() : sqrtNumber(x.toNumber()),
        // a Unit: the square root of the value and of each dimension
        Unit: (x: { pow(p: number): unknown }) => x.pow(0.5),
      });
    },

    min: (resolve) => extremum('min', resolve),
    max: (resolve) => extremum('max', resolve),

    sum: (resolve) => {
      const typed = typedOf(resolve);
      const add = dep(resolve, 'add');
      const numeric = dep(resolve, 'numeric');
      const addFast = addOrPlus(add);

      function all(array: Collection): unknown {
        const data = numberDataOf(array);
        if (data !== undefined) return sumNumbers(data);
        let sum: unknown;
        deepForEach(array, (value) => {
          try {
            sum = sum === undefined ? value : add(sum, value);
          } catch (err) {
            throw improveErrorMessage(resolve, err, 'sum', value);
          }
        });
        if (sum === undefined) {
          sum = numeric(0, config.number);
        }
        if (typeof sum === 'string') {
          sum = numeric(sum, safeNumberType(sum, config));
        }
        return sum;
      }

      function alongDim(array: Collection, dim: number): unknown {
        try {
          return reduce(array, dim, addFast);
        } catch (err) {
          throw improveErrorMessage(resolve, err, 'sum');
        }
      }

      return typed('sum', {
        'Array | Matrix': all,
        'Array | Matrix, number | BigNumber': alongDim,
        '...': (args: unknown[]) => {
          if (containsCollections(args)) {
            throw new TypeError('Scalar values expected in function sum');
          }
          return all(args);
        },
      });
    },

    prod: (resolve) => {
      const typed = typedOf(resolve);
      const multiplyScalar = dep(resolve, 'multiplyScalar');
      const numeric = dep(resolve, 'numeric');

      function all(array: Collection): unknown {
        const data = numberDataOf(array);
        if (data !== undefined) return productOfNumbers(data);
        let prod: unknown;
        deepForEach(array, (value) => {
          try {
            prod = prod === undefined ? value : multiplyScalar(prod, value);
          } catch (err) {
            throw improveErrorMessage(resolve, err, 'prod', value);
          }
        });
        if (typeof prod === 'string') {
          prod = numeric(prod, safeNumberType(prod, config));
        }
        if (prod === undefined) {
          throw new Error('Cannot calculate prod of an empty array');
        }
        return prod;
      }

      return typed('prod', {
        'Array | Matrix': all,
        'Array | Matrix, number | BigNumber': (): never => {
          throw new Error('prod(A, dim) is not yet supported');
        },
        '...': (args: unknown[]) => all(args),
      });
    },

    mean: (resolve) => {
      const typed = typedOf(resolve);
      const add = dep(resolve, 'add');
      const divide = dep(resolve, 'divide');
      const addFast = addOrPlus(add);

      function alongDim(array: Collection, dim: number): unknown {
        try {
          const sum = reduce(array, dim, addFast);
          const s = Array.isArray(array) ? arraySize(array) : array.size();
          return divide(sum, s[dim]);
        } catch (err) {
          throw improveErrorMessage(resolve, err, 'mean');
        }
      }

      function all(array: Collection): unknown {
        const data = numberDataOf(array);
        if (data !== undefined) return sumNumbers(data) / numberLeafCount(data);
        let sum: unknown;
        let num = 0;
        deepForEach(array, (value) => {
          try {
            sum = sum === undefined ? value : add(sum, value);
            num++;
          } catch (err) {
            throw improveErrorMessage(resolve, err, 'mean', value);
          }
        });
        if (num === 0) {
          throw new Error('Cannot calculate the mean of an empty array');
        }
        return divide(sum, num);
      }

      return typed('mean', {
        'Array | Matrix': all,
        'Array | Matrix, number | BigNumber': alongDim,
        '...': (args: unknown[]) => {
          if (containsCollections(args)) {
            throw new TypeError('Scalar values expected in function mean');
          }
          return all(args);
        },
      });
    },

    median: (resolve) => {
      const typed = typedOf(resolve);
      const add = dep(resolve, 'add');
      const unaryPlus = dep(resolve, 'unaryPlus');
      const divide = dep(resolve, 'divide');
      const compare = dep(resolve, 'compare');
      const partitionSelect = dep(resolve, 'partitionSelect');

      function all(input: Collection): unknown {
        try {
          const array = flatten(input.valueOf());
          const num = array.length;
          if (num === 0) {
            throw new Error('Cannot calculate median of an empty array');
          }
          if (num % 2 === 0) {
            // even: the average of the two middle values
            const mid = num / 2 - 1;
            const right = partitionSelect(array, mid + 1);
            // the array is now partitioned at mid + 1: take the max of the left part
            let left = array[mid];
            if (tolerancesAreValid(config) && holdsOnlyFlatNumbers(array)) {
              for (let i = 0; i < mid; ++i) {
                if (compareNumbers(array[i] as number, left as number, config) > 0) {
                  left = array[i];
                }
              }
            } else {
              for (let i = 0; i < mid; ++i) {
                if ((compare(array[i], left) as number) > 0) left = array[i];
              }
            }
            // a bigint sum is divided by a bigint, so it is not converted to a number
            const sum = add(left, right);
            return divide(sum, typeof sum === 'bigint' ? 2n : 2);
          }
          // odd: the middle value; unaryPlus converts a string or a boolean to a number
          return unaryPlus(partitionSelect(array, (num - 1) / 2));
        } catch (err) {
          throw improveErrorMessage(resolve, err, 'median');
        }
      }

      return typed('median', {
        'Array | Matrix': all,
        'Array | Matrix, number | BigNumber': (): never => {
          throw new Error('median(A, dim) is not yet supported');
        },
        '...': (args: unknown[]) => {
          if (containsCollections(args)) {
            throw new TypeError('Scalar values expected in function median');
          }
          return all(args);
        },
      });
    },

    mode: (resolve) => {
      const typed = typedOf(resolve);
      const mathIsNaN = dep(resolve, 'isNaN');
      const isNumeric = dep(resolve, 'isNumeric');

      function all(input: Collection): unknown[] {
        const values = flatten(input.valueOf());
        if (values.length === 0) {
          throw new Error('Cannot calculate mode of an empty array');
        }
        // A plain object, as in mathjs: a value counts under its string, and a name
        // that `Object.prototype` has (`'constructor'`) is found by `in`.
        const count: Record<string, number> = {};
        let mode: unknown[] = [];
        let max = 0;
        for (let i = 0; i < values.length; i++) {
          const value = values[i];
          if (isNumeric(value) && mathIsNaN(value)) {
            throw new Error('Cannot calculate mode of an array containing NaN values');
          }
          const key = value as string;
          if (!(key in count)) count[key] = 0;
          count[key]++;
          if (count[key] === max) {
            mode.push(value);
          } else if (count[key] > max) {
            max = count[key];
            mode = [value];
          }
        }
        return mode;
      }

      return typed('mode', {
        'Array | Matrix': all,
        '...': (args: unknown[]) => all(args),
      });
    },

    mad: (resolve) => {
      const typed = typedOf(resolve);
      const abs = dep(resolve, 'abs');
      const map = dep(resolve, 'map');
      const median = dep(resolve, 'median');
      const subtract = dep(resolve, 'subtract');

      function all(input: Collection): unknown {
        const array = flatten(input.valueOf());
        if (array.length === 0) {
          throw new Error('Cannot calculate median absolute deviation (mad) of an empty array');
        }
        try {
          const med = median(array);
          return median(map(array, (value: unknown) => abs(subtract(value, med))));
        } catch (err) {
          if (err instanceof TypeError && err.message.includes('median')) {
            throw new TypeError(err.message.replace('median', 'mad'));
          }
          throw improveErrorMessage(resolve, err, 'mad');
        }
      }

      return typed('mad', {
        'Array | Matrix': all,
        '...': (args: unknown[]) => all(args),
      });
    },

    variance: (resolve) => {
      const typed = typedOf(resolve);
      const add = dep(resolve, 'add');
      const subtract = dep(resolve, 'subtract');
      const multiply = dep(resolve, 'multiply');
      const divide = dep(resolve, 'divide');
      const mapSlices = dep(resolve, 'mapSlices');
      const mathIsNaN = dep(resolve, 'isNaN');
      const DEFAULT_NORMALIZATION = 'unbiased';

      function all(array: Collection, normalization: string): unknown {
        if (NORMALIZATIONS.has(normalization)) {
          const leaves = finiteNumberLeavesOf(array);
          if (leaves !== undefined) {
            return (
              mathjsNumberVariance(leaves, normalization) ?? nativeVariance(leaves, normalization)
            );
          }
        }
        let sum: unknown;
        let num = 0;
        if ((array as { length?: number }).length === 0) {
          throw new SyntaxError('Function variance requires one or more parameters (0 provided)');
        }
        // the mean and the number of elements
        deepForEach(array, (value) => {
          try {
            sum = sum === undefined ? value : add(sum, value);
            num++;
          } catch (err) {
            throw improveErrorMessage(resolve, err, 'variance', value);
          }
        });
        if (num === 0) throw new Error('Cannot calculate variance of an empty array');
        const mean = divide(sum, num);
        // the sum of the squared differences
        sum = undefined;
        deepForEach(array, (value) => {
          const diff = subtract(value, mean);
          sum = sum === undefined ? multiply(diff, diff) : add(sum, multiply(diff, diff));
        });
        if (mathIsNaN(sum)) {
          return sum;
        }
        switch (normalization) {
          case 'uncorrected':
            return divide(sum, num);
          case 'biased':
            return divide(sum, num + 1);
          case 'unbiased': {
            const big = sum as { isBigNumber?: boolean; mul(n: number): unknown } | undefined;
            const zero =
              typeof big === 'object' && big !== null && big.isBigNumber === true ? big.mul(0) : 0;
            return num === 1 ? zero : divide(sum, num - 1);
          }
          default:
            throw new Error(
              'Unknown normalization "' +
                normalization +
                '". ' +
                'Choose "unbiased" (default), "uncorrected", or "biased".'
            );
        }
      }

      function alongDim(array: Collection, dim: unknown, normalization: string): unknown {
        try {
          if ((array as { length?: number }).length === 0) {
            throw new SyntaxError('Function variance requires one or more parameters (0 provided)');
          }
          return mapSlices(array, dim, (x: unknown) => all(x as Collection, normalization));
        } catch (err) {
          throw improveErrorMessage(resolve, err, 'variance');
        }
      }

      return typed('variance', {
        'Array | Matrix': (array: Collection) => all(array, DEFAULT_NORMALIZATION),
        'Array | Matrix, string': all,
        'Array | Matrix, number | BigNumber': (array: Collection, dim: unknown) =>
          alongDim(array, dim, DEFAULT_NORMALIZATION),
        'Array | Matrix, number | BigNumber, string': alongDim,
        '...': (args: unknown[]) => all(args, DEFAULT_NORMALIZATION),
      });
    },

    std: (resolve) => {
      const typed = typedOf(resolve);
      const map = dep(resolve, 'map');
      const sqrt = dep(resolve, 'sqrt');
      const variance = dep(resolve, 'variance');

      // mathjs passes its own arguments on to `variance`, so the count of them matters.
      function all(...args: unknown[]): unknown {
        if ((args[0] as { length?: number }).length === 0) {
          throw new SyntaxError('Function std requires one or more parameters (0 provided)');
        }
        // The same data as the native route of `variance`, without the square root of
        // its rounded result.
        if (args.length === 1 || (args.length === 2 && NORMALIZATIONS.has(args[1] as string))) {
          const leaves = isCollection(args[0]) ? finiteNumberLeavesOf(args[0]) : undefined;
          if (leaves !== undefined) {
            const normalization = args.length === 2 ? (args[1] as string) : 'unbiased';
            const v = mathjsNumberVariance(leaves, normalization);
            return v === undefined ? nativeStd(leaves, normalization) : Math.sqrt(v);
          }
        }
        try {
          const v = variance(...args);
          return isCollection(v) ? map(v, sqrt) : sqrt(v);
        } catch (err) {
          if (err instanceof TypeError && err.message.includes(' variance')) {
            throw new TypeError(err.message.replace(' variance', ' std'));
          }
          throw err;
        }
      }

      return typed('std', {
        'Array | Matrix': (array: Collection) => all(array),
        'Array | Matrix, string': (array: Collection, normalization: string) =>
          all(array, normalization),
        'Array | Matrix, number | BigNumber': (array: Collection, dim: unknown) => all(array, dim),
        'Array | Matrix, number | BigNumber, string': (
          array: Collection,
          dim: unknown,
          normalization: string
        ) => all(array, dim, normalization),
        '...': (args: unknown[]) => all(args),
      });
    },

    cumsum: (resolve) => {
      const typed = typedOf(resolve);
      const add = dep(resolve, 'add');
      const unaryPlus = dep(resolve, 'unaryPlus');

      function sumsOf(array: unknown[]): unknown[] {
        if (array.length === 0) return [];
        const sums = [unaryPlus(array[0])];
        for (let i = 1; i < array.length; ++i) {
          // `add`, not `addScalar`: along dimension 0 of a 2-D array the rows are added
          sums.push(add(sums[i - 1], array[i]));
        }
        return sums;
      }

      function all(array: unknown[]): unknown[] {
        try {
          return sumsOf(array);
        } catch (err) {
          throw improveErrorMessage(resolve, err, 'cumsum');
        }
      }

      function dimensional(mat: unknown[], dim: number): unknown[] {
        let ret: unknown[];
        if (dim <= 0) {
          const initialValue = (mat[0] as unknown[])[0];
          if (!Array.isArray(initialValue)) {
            return sumsOf(mat);
          }
          const tran = switchLevels(mat as unknown[][]);
          ret = [];
          for (let i = 0; i < tran.length; i++) ret[i] = dimensional(tran[i], dim - 1);
          return ret;
        }
        ret = [];
        for (let i = 0; i < mat.length; i++) ret[i] = dimensional(mat[i] as unknown[], dim - 1);
        return ret;
      }

      function alongDim(array: unknown[], dim: number): unknown[] {
        const size = arraySize(array);
        if (dim < 0 || dim >= size.length) {
          throw new IndexError(dim, size.length);
        }
        try {
          return dimensional(array, dim);
        } catch (err) {
          throw improveErrorMessage(resolve, err, 'cumsum');
        }
      }

      return typed('cumsum', {
        Array: all,
        // mathjs calls `_cumsum(matrix.valueOf(), matrix.datatype())`; `_cumsum` reads one
        // argument, and `matrix.create` so gets no datatype.
        Matrix: (matrix: MatrixValue) => matrix.create(all(matrix.valueOf())),
        'Array, number | BigNumber': alongDim,
        'Matrix, number | BigNumber': (matrix: MatrixValue, dim: number) =>
          matrix.create(alongDim(matrix.valueOf(), dim), matrix.datatype()),
        '...': (args: unknown[]) => {
          if (containsCollections(args)) {
            throw new TypeError('All values expected to be scalar in function cumsum');
          }
          return all(args);
        },
      });
    },

    quantileSeq: (resolve) => {
      const bignumber = dep(resolve, 'bignumber');
      const add = dep(resolve, 'add');
      const subtract = dep(resolve, 'subtract');
      const divide = dep(resolve, 'divide');
      const multiply = dep(resolve, 'multiply');
      const partitionSelect = dep(resolve, 'partitionSelect');
      const compare = dep(resolve, 'compare');
      const isInteger = dep(resolve, 'isInteger');
      const smaller = dep(resolve, 'smaller');
      const smallerEq = dep(resolve, 'smallerEq');
      const larger = dep(resolve, 'larger');
      const mapSlices = dep(resolve, 'mapSlices');
      const isNumber = (x: unknown): x is number => typeof x === 'number';

      interface BigProb {
        times(n: number): BigProb;
        floor(): BigProb;
        toNumber(): number;
        minus(n: number): BigProb;
        valueOf(): unknown;
      }

      function quantile(array: unknown, prob: number | BigProb, sorted: unknown): unknown {
        const flat = flatten(array);
        const len = flat.length;
        if (len === 0) {
          throw new Error('Cannot calculate quantile of an empty sequence');
        }
        const index = isNumber(prob) ? prob * (len - 1) : prob.times(len - 1);
        const integerPart = isNumber(index) ? Math.floor(index) : index.floor().toNumber();
        const fracPart = isNumber(index) ? index % 1 : index.minus(integerPart);
        if (isInteger(index)) {
          return sorted
            ? flat[index as number]
            : partitionSelect(flat, isNumber(index) ? index : index.valueOf());
        }
        let left: unknown;
        let right: unknown;
        if (sorted) {
          left = flat[integerPart];
          right = flat[integerPart + 1];
        } else {
          right = partitionSelect(flat, integerPart + 1);
          // the max of the partition is the kth largest
          left = flat[integerPart];
          for (let i = 0; i < integerPart; ++i) {
            if ((compare(flat[i], left) as number) > 0) left = flat[i];
          }
        }
        // Q(prob) = (1-f)*A[floor(index)] + f*A[floor(index)+1]
        return add(multiply(left, subtract(1, fracPart)), multiply(right, fracPart));
      }

      // The three branches of mathjs do not cover a NaN: the result is then undefined.
      function probNumber(data: Collection, probOrN: number | BigProb, sorted: unknown): unknown {
        const dataArr = data.valueOf();
        if (smaller(probOrN, 0)) {
          throw new Error('N/prob must be non-negative');
        }
        if (smallerEq(probOrN, 1)) {
          return isNumber(probOrN)
            ? quantile(dataArr, probOrN, sorted)
            : bignumber(quantile(dataArr, probOrN, sorted));
        }
        if (larger(probOrN, 1)) {
          if (!isInteger(probOrN)) {
            throw new Error('N must be a positive integer');
          }
          // the largest possible Array length is 2^32-1
          if (larger(probOrN, 4294967295)) {
            throw new Error(
              'N must be less than or equal to 2^32-1, as that is the maximum length of an Array'
            );
          }
          const nPlusOne = add(probOrN, 1);
          const probArr: unknown[] = [];
          for (let i = 0; smaller(i, probOrN); i++) {
            const prob = divide(i + 1, nPlusOne) as number | BigProb;
            probArr.push(quantile(dataArr, prob, sorted));
          }
          return isNumber(probOrN) ? probArr : bignumber(probArr);
        }
        return undefined;
      }

      function probCollection(data: Collection, probOrN: Collection, sorted: unknown): unknown[] {
        const dataArr = data.valueOf();
        const probOrNArr = probOrN.valueOf() as (number | BigProb)[];
        const probArr: unknown[] = [];
        for (let i = 0; i < probOrNArr.length; ++i) {
          probArr.push(quantile(dataArr, probOrNArr[i], sorted));
        }
        return probArr;
      }

      type Kernel = (data: never, prob: never, sorted: unknown) => unknown;
      const alongDim = (data: unknown, prob: unknown, sorted: unknown, dim: number, fn: Kernel) =>
        mapSlices(data, dim, (x: unknown) => (fn as Fn)(x, prob, sorted));

      // `'a'` in `quantileSeq(matrix, 'a', 0)` is converted as typed-function 4.2.1 converts it
      return withMathjsDispatchOrder(typedRegistry(resolve), 'quantileSeq', {
        'Array | Matrix, number | BigNumber': (data: Collection, p: number | BigProb) =>
          probNumber(data, p, false),
        'Array | Matrix, number | BigNumber, number': (data: unknown, prob: unknown, dim: number) =>
          alongDim(data, prob, false, dim, probNumber),
        'Array | Matrix, number | BigNumber, boolean': probNumber,
        'Array | Matrix, number | BigNumber, boolean, number': (
          data: unknown,
          prob: unknown,
          sorted: boolean,
          dim: number
        ) => alongDim(data, prob, sorted, dim, probNumber),
        'Array | Matrix, Array | Matrix': (data: Collection, p: Collection) =>
          probCollection(data, p, false),
        'Array | Matrix, Array | Matrix, number': (data: unknown, prob: unknown, dim: number) =>
          alongDim(data, prob, false, dim, probCollection),
        'Array | Matrix, Array | Matrix, boolean': probCollection,
        'Array | Matrix, Array | Matrix, boolean, number': (
          data: unknown,
          prob: unknown,
          sorted: boolean,
          dim: number
        ) => alongDim(data, prob, sorted, dim, probCollection),
      });
    },

    corr: (resolve) => {
      const typed = typedOf(resolve);
      const matrix = dep(resolve, 'matrix');
      const sqrt = dep(resolve, 'sqrt');
      const sum = dep(resolve, 'sum');
      const add = dep(resolve, 'add');
      const subtract = dep(resolve, 'subtract');
      const multiply = dep(resolve, 'multiply');
      const pow = dep(resolve, 'pow');
      const divide = dep(resolve, 'divide');

      const isEmptyRow = (value: unknown) => Array.isArray(value) && value.length === 0;

      // The textbook sum formula of mathjs, term by term: another (more stable) formula
      // rounds differently in the last digits.
      function correlation(A: unknown[], B: unknown[]): unknown {
        if (A.some(isEmptyRow) || B.some(isEmptyRow)) {
          throw new Error('For A^b, A must be 2 dimensional (A has 1 dimensions)');
        }
        const n = A.length;
        const sumX = sum(A);
        const sumY = sum(B);
        const sumXY = A.reduce((acc, x, index) => add(acc, multiply(x, B[index])), 0);
        const sumXSquare = sum(A.map((x) => pow(x, 2)));
        const sumYSquare = sum(B.map((y) => pow(y, 2)));
        const numerator = subtract(multiply(n, sumXY), multiply(sumX, sumY));
        const denominator = sqrt(
          multiply(
            subtract(multiply(n, sumXSquare), pow(sumX, 2)),
            subtract(multiply(n, sumYSquare), pow(sumY, 2))
          )
        );
        return divide(numerator, denominator);
      }

      function corr(A: unknown[], B: unknown[]): unknown {
        if (Array.isArray(A[0]) && Array.isArray(B[0])) {
          const correlations: unknown[] = [];
          if (A.length !== B.length) {
            throw new SyntaxError('Dimension mismatch. Array A and B must have the same length.');
          }
          for (let i = 0; i < A.length; i++) {
            const rowA = A[i] as unknown[];
            const rowB = B[i] as unknown[];
            if (rowA.length !== rowB.length) {
              throw new SyntaxError(
                'Dimension mismatch. Array A and B must have the same number of elements.'
              );
            }
            correlations.push(correlation(rowA, rowB));
          }
          return correlations;
        }
        if (A.length !== B.length) {
          throw new SyntaxError(
            'Dimension mismatch. Array A and B must have the same number of elements.'
          );
        }
        return correlation(A, B);
      }

      return typed('corr', {
        'Array, Array': (A: unknown[], B: unknown[]) => corr(A, B),
        // mathjs has only the signatures around this one. For an Array with a Matrix its
        // typed-function keeps the first argument and converts the second: the Matrix
        // becomes an Array (`valueOf`) and the result is an Array. The native registry
        // converts the Array to a Matrix instead, so that pair is named here. A Matrix
        // with an Array is `Matrix, Matrix` in both registries.
        'Array, Matrix': (A: unknown[], B: MatrixValue) => corr(A, B.valueOf()),
        'Matrix, Matrix': (A: MatrixValue, B: MatrixValue) => {
          const res = corr(A.toArray(), B.toArray());
          return Array.isArray(res) ? matrix(res) : res;
        },
      });
    },
  };
}

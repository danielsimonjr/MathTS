/**
 * Lists for the default math scope and for a worksheet without a host: ranges, elementwise
 * operators, comparisons, logic, and indexes that count from 1. They work on plain nested arrays;
 * `@danielsimonjr/mathts-functions` has the full matrix functions.
 *
 * @packageDocumentation
 */

type Value = unknown;
type MathFunction = (...args: unknown[]) => unknown;

/** Largest list that `a:b` builds. */
const MAX_RANGE_LENGTH = 10_000_000;

/** Apply `fn` to each element of a list, or to the single value. */
export function mapList(x: Value, fn: (item: Value) => Value): Value {
  return Array.isArray(x) ? x.map((item) => mapList(item, fn)) : fn(x);
}

/** Apply `fn` to the elements of two lists of the same shape; a single value goes with each. */
export function mapPair(
  name: string,
  a: Value,
  b: Value,
  fn: (a: Value, b: Value) => Value
): Value {
  if (Array.isArray(a) && Array.isArray(b)) {
    if (a.length !== b.length) {
      throw new RangeError(`${name}: dimension mismatch (${a.length} != ${b.length})`);
    }
    return a.map((item, i) => mapPair(name, item, b[i], fn));
  }
  if (Array.isArray(a)) return a.map((item) => mapPair(name, item, b, fn));
  if (Array.isArray(b)) return b.map((item) => mapPair(name, a, item, fn));
  return fn(a, b);
}

/** `start:end` and `start:step:end`, both ends included. */
export function listRange(start: Value, end: Value, step: Value = 1): number[] {
  if (typeof start !== 'number' || typeof end !== 'number' || typeof step !== 'number') {
    throw new TypeError('range: the start, end and step must be numbers');
  }
  if (!Number.isFinite(start) || !Number.isFinite(end) || !Number.isFinite(step)) {
    throw new RangeError('range: the start, end and step must be finite');
  }
  if (step === 0) throw new RangeError('range: the step must not be 0');
  const length = Math.max(0, Math.floor((end - start) / step + 1e-10) + 1);
  if (length > MAX_RANGE_LENGTH) throw new RangeError(`range: ${length} values are too many`);
  return Array.from({ length }, (_, i) => start + i * step);
}

/** The lengths of a nested list, outermost first. */
function size(x: Value): number[] {
  const sizes: number[] = [];
  for (let level = x; Array.isArray(level); level = level[0]) sizes.push(level.length);
  return sizes;
}

/** An index into a list: one entry per dimension, counted from 0. */
interface ListIndex {
  readonly positions: ReadonlyArray<number | readonly number[]>;
  isObjectProperty(): boolean;
  getObjectProperty(): string | null;
}

/** Build an index from the 1-based positions of `A[i, j]`; a list of truth values selects. */
function index(...dimensions: Value[]): ListIndex {
  const position = (value: Value): number => {
    if (typeof value !== 'number' || !Number.isInteger(value)) {
      throw new TypeError(`an index must be an integer, not ${String(value)}`);
    }
    return value - 1;
  };
  const [first] = dimensions;
  const property = dimensions.length === 1 && typeof first === 'string' ? first : null;
  const positions =
    property !== null
      ? []
      : dimensions.map((dimension) => {
          if (!Array.isArray(dimension)) return position(dimension);
          if (dimension.length > 0 && dimension.every((entry) => typeof entry === 'boolean')) {
            return dimension.flatMap((entry, i) => (entry === true ? [i] : []));
          }
          return dimension.map(position);
        });
  return {
    positions,
    isObjectProperty: () => property !== null,
    getObjectProperty: () => property,
  };
}

function outOfRange(position: number, length: number): RangeError {
  return new RangeError(
    `the index is out of range: it is ${position + 1} (counted from 1) in a list of ${length}`
  );
}

/** Read the elements at `positions`; fewer positions than dimensions give whole rows. */
function read(list: Value, positions: ListIndex['positions'], depth: number): Value {
  if (depth === positions.length) return list;
  if (!Array.isArray(list)) throw new RangeError('the index has more dimensions than the list');
  const pick = (position: number): Value => {
    if (position < 0 || position >= list.length) throw outOfRange(position, list.length);
    return read(list[position], positions, depth + 1);
  };
  const at = positions[depth] as number | readonly number[];
  return typeof at === 'number' ? pick(at) : at.map(pick);
}

/** A copy of `list` with `value` at `positions`, enlarged with `fill` where it is too short. */
function write(
  list: Value,
  positions: ListIndex['positions'],
  depth: number,
  value: Value,
  fill: Value
): Value {
  if (depth === positions.length) return value;
  if (list !== undefined && !Array.isArray(list)) {
    throw new RangeError('the index has more dimensions than the list');
  }
  const copy: Value[] = (list ?? []).slice();
  const at = positions[depth] as number | readonly number[];
  const each = typeof at === 'number' ? [at] : at;
  if (typeof at !== 'number' && Array.isArray(value) && value.length !== at.length) {
    throw new RangeError(`cannot put ${value.length} values in ${at.length} places`);
  }
  const isLast = depth === positions.length - 1;
  each.forEach((position, i) => {
    if (position < 0) throw outOfRange(position, copy.length);
    if (position >= MAX_RANGE_LENGTH) throw outOfRange(position, copy.length);
    while (copy.length < position) copy.push(isLast ? fill : []);
    const item = typeof at !== 'number' && Array.isArray(value) ? (value[i] as Value) : value;
    copy[position] = write(copy[position], positions, depth + 1, item, fill);
  });
  return copy;
}

/** Fill every row of a grown matrix to the same length. */
function squareUp(list: Value, fill: Value): Value {
  if (!Array.isArray(list) || !list.some((row) => Array.isArray(row))) return list;
  const width = Math.max(...list.map((row) => (Array.isArray(row) ? row.length : 0)));
  return list.map((row) => {
    if (!Array.isArray(row)) return row;
    return row.length < width
      ? [...row, ...Array.from({ length: width - row.length }, () => fill)]
      : row;
  });
}

/** `A[index]`, or with a value a copy of `A` with that element replaced. */
function subset(list: Value, at: Value, ...replacement: Value[]): Value {
  const { positions } = at as ListIndex;
  if (!Array.isArray(list) || positions === undefined) {
    throw new TypeError('only a list can be indexed');
  }
  if (replacement.length === 0) return read(list, positions, 0);
  const [value, fill = 0] = replacement;
  return squareUp(write(list, positions, 0, value, fill), fill);
}

/** Two values that `<` can order: numbers, or two texts. */
function comparable(name: string, test: (a: number, b: number) => boolean) {
  return (a: Value, b: Value): Value =>
    mapPair(name, a, b, (x, y) => {
      if (typeof x !== 'number' || typeof y !== 'number') {
        throw new TypeError(`${name}: the values must be real numbers`);
      }
      return test(x, y);
    });
}

/** Equality of single values; a Complex compares by its parts. */
function same(a: Value, b: Value): boolean {
  if (typeof a === 'object' && typeof b === 'object' && a !== null && b !== null) {
    const equals = (a as { equals?: unknown }).equals;
    return typeof equals === 'function' ? (equals as MathFunction).call(a, b) === true : a === b;
  }
  return a === b;
}

/** Equality of whole lists: the same shape with equal elements. */
function deepEqual(a: Value, b: Value): boolean {
  if (Array.isArray(a) !== Array.isArray(b)) return false;
  if (!Array.isArray(a) || !Array.isArray(b)) return same(a, b);
  return a.length === b.length && a.every((item, i) => deepEqual(item, b[i]));
}

const logical =
  (name: string, fn: (a: boolean, b: boolean) => boolean) =>
  (a: Value, b: Value): Value =>
    mapPair(name, a, b, (x, y) => fn(Boolean(x), Boolean(y)));

/** Comparisons and logic; each works on numbers and, element by element, on lists. */
export const COMPARISONS: Readonly<Record<string, MathFunction>> = /* @__PURE__ */ Object.freeze({
  smaller: comparable('smaller', (a, b) => a < b),
  larger: comparable('larger', (a, b) => a > b),
  smallerEq: comparable('smallerEq', (a, b) => a <= b),
  largerEq: comparable('largerEq', (a, b) => a >= b),
  equal: (a, b) => mapPair('equal', a, b, same),
  unequal: (a, b) => mapPair('unequal', a, b, (x, y) => !same(x, y)),
  deepEqual,
  and: logical('and', (a, b) => a && b),
  or: logical('or', (a, b) => a || b),
  xor: logical('xor', (a, b) => a !== b),
  not: (a) => mapList(a, (x) => !x),
});

/** Indexing of plain lists for a worksheet that has no matrix functions. */
export const LIST_INDEXING: Readonly<Record<string, MathFunction>> = /* @__PURE__ */ Object.freeze({
  index,
  subset,
  size,
});

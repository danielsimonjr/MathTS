/**
 * Padding of lists and nested arrays (#1704): Wolfram `PadLeft` and `PadRight`.
 *
 * @packageDocumentation
 */

/** Target size at each level. `'Automatic'` takes the longest list of that level. */
export type PadSize = number | 'Automatic' | readonly (number | 'Automatic')[];

const LIMIT = 2 ** 31 - 1;

function wholeNumber(fn: string, name: string, x: unknown): number {
  if (typeof x !== 'number') throw new TypeError(`${fn}: ${name} must be a number`);
  if (!Number.isInteger(x) || Math.abs(x) > LIMIT) {
    throw new RangeError(`${fn}: ${name} must be an integer, got ${x}`);
  }
  return x;
}

/** Longest list at each level down to the level where every element is a list. */
function automaticSizes(list: readonly unknown[]): number[] {
  const sizes: number[] = [];
  let level: (readonly unknown[])[] = [list];
  while (level.length > 0) {
    sizes.push(level.reduce((m, x) => Math.max(m, x.length), 0));
    const next = level.flat(1);
    if (next.length === 0 || !next.every((x) => Array.isArray(x))) break;
    level = next as (readonly unknown[])[];
  }
  return sizes;
}

/** Longest list among those at a level. A shallower element has no size there. */
function longestAt(list: readonly unknown[], level: number): number {
  if (level === 0) return list.length;
  let longest = 0;
  for (const x of list) {
    if (Array.isArray(x)) longest = Math.max(longest, longestAt(x, level - 1));
  }
  return longest;
}

interface PadLevel {
  size: number;
  /** Position of the first element of the list. */
  start: (length: number) => number;
  /** Index in the padding block of a position, before the reduction modulo its size. */
  phase: (position: number, blockSize: number) => number;
}

function padded(
  list: readonly unknown[] | null,
  levels: readonly PadLevel[],
  padding: unknown
): unknown[] {
  const [{ size, start, phase }, ...inner] = levels;
  const first = list === null ? 0 : start(list.length);
  return Array.from({ length: size }, (_, position) => {
    const block = Array.isArray(padding)
      ? (padding[
          ((phase(position, padding.length) % padding.length) + padding.length) % padding.length
        ] as unknown)
      : padding;
    const at = position - first;
    if (list === null || at < 0 || at >= list.length) {
      return inner.length === 0 ? block : padded(null, inner, block);
    }
    const item = list[at] as unknown;
    return inner.length > 0 && Array.isArray(item) ? padded(item, inner, block) : item;
  });
}

function pad(
  fn: string,
  list: readonly unknown[],
  n: PadSize,
  padding: unknown,
  margin: number | readonly number[],
  side: 'left' | 'right'
): unknown[] {
  if (!Array.isArray(list)) throw new TypeError(`${fn}: the first argument must be an array`);
  const sizes: readonly (number | 'Automatic')[] =
    n === 'Automatic'
      ? automaticSizes(list)
      : Array.isArray(n)
        ? (n as readonly (number | 'Automatic')[])
        : [n as number];
  if (sizes.length === 0) throw new RangeError(`${fn}: at least one size is necessary`);
  const margins = Array.isArray(margin)
    ? (margin as readonly number[])
    : sizes.map(() => margin as number);
  if (margins.length !== sizes.length) {
    throw new RangeError(`${fn}: ${sizes.length} sizes need as many margins`);
  }
  let block = padding;
  for (const _ of sizes) {
    if (!Array.isArray(block)) break;
    if (block.length === 0) throw new RangeError(`${fn}: the padding must not be empty`);
    if (!block.every((x) => Array.isArray(x) === Array.isArray((block as unknown[])[0]))) {
      throw new RangeError(`${fn}: the padding must have one depth`);
    }
    block = block[0] as unknown;
  }
  const levels = sizes.map((wanted, level): PadLevel => {
    const signed =
      wanted === 'Automatic' ? longestAt(list, level) : wholeNumber(fn, 'the size', wanted);
    const m = wholeNumber(fn, 'the margin', margins[level]);
    const size = Math.abs(signed);
    // A negative size exchanges the sides.
    const onLeft = (side === 'left') !== (signed < 0 || Object.is(signed, -0));
    return onLeft
      ? {
          size,
          start: (length) => size - m - length,
          // The last element of the list lies on the last element of the padding.
          phase: (position, blockSize) => position - (size - m) + blockSize,
        }
      : { size, start: () => m, phase: (position) => position - m };
  });
  return padded(list, levels, padding);
}

/**
 * Pad a list on the left, or cut it on the left (Wolfram `PadLeft[list, n, x, m]`).
 *
 * @param list - The list. It can be nested, and the rows can have different lengths.
 * @param n - The size of the result, or one size for each level. A negative size pads on the right.
 *   Default `'Automatic'`: a ragged array becomes a full array.
 * @param padding - The element to pad with (default 0), or a list `[x1, …, xs]` that repeats, with
 *   the last element of `list` on an occurrence of `xs`. For `d` sizes, the list can be nested `d`
 *   levels.
 * @param margin - Number of padding elements on the right, for each level. A negative margin cuts
 *   elements there. Default 0.
 * @returns The padded list.
 * @throws TypeError when `list` is not an array or a size is not a number.
 * @throws RangeError when a size is not an integer or the padding is empty or irregular.
 * @example
 * PadLeft([1, 2, 3], 5) // [0, 0, 1, 2, 3]
 * PadLeft([[1], [2, 3]]) // [[0, 1], [2, 3]]
 */
export function PadLeft(
  list: readonly unknown[],
  n: PadSize = 'Automatic',
  padding: unknown = 0,
  margin: number | readonly number[] = 0
): unknown[] {
  return pad('PadLeft', list, n, padding, margin, 'left');
}

/**
 * Pad a list on the right, or cut it on the right (Wolfram `PadRight[list, n, x, m]`).
 *
 * @param list - The list. It can be nested, and the rows can have different lengths.
 * @param n - The size of the result, or one size for each level. A negative size pads on the left.
 *   Default `'Automatic'`: a ragged array becomes a full array.
 * @param padding - The element to pad with (default 0), or a list `[x1, …, xs]` that repeats, with
 *   the first element of `list` on an occurrence of `x1`. For `d` sizes, the list can be nested `d`
 *   levels.
 * @param margin - Number of padding elements on the left, for each level. A negative margin cuts
 *   elements there. Default 0.
 * @returns The padded list.
 * @throws TypeError when `list` is not an array or a size is not a number.
 * @throws RangeError when a size is not an integer or the padding is empty or irregular.
 * @example
 * PadRight([1, 2, 3], 5) // [1, 2, 3, 0, 0]
 * PadRight(['a', 'b'], 5, ['x', 'y', 'z']) // ['a', 'b', 'z', 'x', 'y']
 */
export function PadRight(
  list: readonly unknown[],
  n: PadSize = 'Automatic',
  padding: unknown = 0,
  margin: number | readonly number[] = 0
): unknown[] {
  return pad('PadRight', list, n, padding, margin, 'right');
}

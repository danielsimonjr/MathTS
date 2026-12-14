/**
 * mathjs 15.3.0 `partitionSelect` (#2669 part 1, partition-select row: differs by design).
 * Measured 2026-12-11 over 2,317 seeded cases: the native `partitionSelect` of
 * `@danielsimonjr/mathts-functions` returns the same element and error, but it leaves the
 * caller's array unchanged, while mathjs partitions it in place. Pinned by
 * `tests/linear-algebra/partition-select/partition-select-oracle-2669.test.ts`.
 */
type Fn = (...args: unknown[]) => unknown;
type TypedBuilder = (name: string, signatures: Record<string, (...args: never[]) => unknown>) => Fn;
type Order = (left: unknown, right: unknown) => number;
type Vector = unknown[] | { size(): number[]; valueOf(): unknown[] };

/**
 * The two-way scan preserves the MathJS ordering of equal entries, comparator calls and
 * global RNG draws. The native selection algorithm uses an equal band with a different trace.
 */
function quickSelect(arr: unknown[], k: number, compare: Order): unknown {
  let from = 0;
  let to = arr.length - 1;
  while (from < to) {
    let r = from;
    let w = to;
    const pivot = arr[Math.floor(Math.random() * (to - from + 1)) + from];
    while (r < w) {
      if (compare(arr[r], pivot) >= 0) {
        const tmp = arr[w];
        arr[w] = arr[r];
        arr[r] = tmp;
        --w;
      } else {
        ++r;
      }
    }
    // A final element greater than the pivot belongs to the upper partition.
    if (compare(arr[r], pivot) > 0) {
      --r;
    }
    if (k <= r) {
      to = r;
    } else {
      from = r + 1;
    }
  }
  return arr[k];
}

/** Bind the compatibility selector to the scalar operations of its dispatcher. */
export function createMathjsPartitionSelect(
  typed: TypedBuilder,
  compare: Order,
  isNumeric: Fn,
  isNaN: Fn,
  numberOrder?: (values: unknown[]) => Order | undefined
): Fn {
  const descending: Order = (a, b) => -compare(a, b);

  function select(input: Vector, k: number, order: Order): unknown {
    if (!Number.isInteger(k) || k < 0) {
      throw new Error('k must be a non-negative integer');
    }
    let list: unknown[];
    if (Array.isArray(input)) {
      list = input;
    } else {
      if (input.size().length > 1) {
        throw new Error('Only one dimensional matrices supported');
      }
      list = input.valueOf();
    }
    if (k >= list.length) throw new Error('k out of bounds');

    const numericOrder = order === compare ? numberOrder?.(list) : undefined;
    if (numericOrder) {
      for (let i = 0; i < list.length; i++) {
        if (list[i] !== list[i]) return list[i];
      }
      order = numericOrder;
    } else {
      for (let i = 0; i < list.length; i++) {
        if (isNumeric(list[i]) && isNaN(list[i])) return list[i];
      }
    }
    return quickSelect(list, k, order);
  }

  return typed('partitionSelect', {
    'Array | Matrix, number': (input: Vector, k: number) => select(input, k, compare),
    'Array | Matrix, number, string': (input: Vector, k: number, order: string) => {
      if (order === 'asc') return select(input, k, compare);
      if (order === 'desc') return select(input, k, descending);
      throw new Error('Compare string must be "asc" or "desc"');
    },
    'Array | Matrix, number, function': select,
  });
}

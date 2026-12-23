import { createFactorial, factoryScope, createSetSize, createSort } from '../dependencies.js';

// ---------------------------------------------------------------------------
// Tier 7: factories unlocked by tier 6
// ---------------------------------------------------------------------------

// The public `factorial` adds exact rows to this factory (typed/exact/counting.ts, #1860).
const factorialFactory = createFactorial(factoryScope as Parameters<typeof createFactorial>[0]);
factoryScope.factorial = factorialFactory;

// setSize (activated factory — superseded by typed/set; kept internal for factoryScope wiring)
const setSize = createSetSize(factoryScope as Parameters<typeof createSetSize>[0]);
factoryScope.setSize = setSize;

const sortFactory = createSort(factoryScope as Parameters<typeof createSort>[0]);
factoryScope.sort = sortFactory;

/**
 * Whether every item is a number and at least one is NaN (holes are skipped). One plain loop: a
 * callback for each item would box each number and cost a third of the time of the sort.
 */
function isNumericWithNaN(data: readonly unknown[]): boolean {
  let nan = false;
  for (let i = 0; i < data.length; i++) {
    const v = data[i];
    if (typeof v === 'number') nan ||= v !== v;
    else if (i in data) return false;
  }
  return nan;
}

/**
 * Native `sort` (#1599). The mathjs-compatible factory leaves NaN in arbitrary positions,
 * because its `compare` is not a total order once NaN is present. The native function orders
 * numeric data as NumPy does: `-Infinity < finite < Infinity < NaN`, with NaN last for both
 * `'asc'` and `'desc'`. It runs the factory first (validation, in-place arrays, Matrix results),
 * then reorders a numeric result that contains NaN. A user comparator, `'natural'` order and
 * non-numeric data keep the factory result, and so does `factoryScope.sort`, which the mathjs
 * compatibility layer builds its own instance from.
 */
const sortNative = ((...args: unknown[]): unknown => {
  const result = (sortFactory as (...a: unknown[]) => unknown)(...args);
  const order = args[1];
  if (args.length > 2 || !(order === undefined || order === 'asc' || order === 'desc')) {
    return result;
  }
  const isArray = Array.isArray(result);
  const data = (
    isArray ? result : (result as { toArray?: () => unknown } | null)?.toArray?.()
  ) as unknown;
  if (!Array.isArray(data) || !isNumericWithNaN(data)) return result;
  // Ascending with NaN last; descending reverses only the non-NaN prefix, so NaN stays last.
  const sorted = (data as number[]).sort((a, b) =>
    a < b ? -1 : a > b ? 1 : a === b ? 0 : Number.isNaN(a) ? 1 : -1
  );
  if (order === 'desc') {
    let end = sorted.length;
    while (end > 0 && Number.isNaN(sorted[end - 1])) end--;
    for (let i = 0, j = end - 1; i < j; i++, j--) [sorted[i], sorted[j]] = [sorted[j], sorted[i]];
  }
  if (isArray) return result;
  const m = result as { set(index: number[], value: number): unknown };
  for (let i = 0; i < sorted.length; i++) m.set([i], sorted[i]);
  return result;
}) as typeof sortFactory;

export const sort = Object.assign(sortNative, {
  signatures: (sortFactory as typeof sortFactory & { signatures: unknown }).signatures,
}) as typeof sortFactory;

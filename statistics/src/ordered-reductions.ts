/** The count of the leaves of nested data, or -1 when a leaf is not a number. */
export function countNumberLeaves(items: unknown[]): number {
  let count = 0;
  for (let i = 0; i < items.length; i++) {
    const item = items[i];
    if (typeof item === 'number') {
      count++;
    } else {
      const inner = Array.isArray(item) ? countNumberLeaves(item) : -1;
      if (inner < 0) return -1;
      count += inner;
    }
  }
  return count;
}

/**
 * Fold numeric leaves from left to right. The first leaf initializes the fold,
 * preserving signed zero and the order of floating-point operations. Inputs
 * must contain only numbers and nested arrays.
 */
export function foldNumberLeaves(
  items: unknown[],
  step: (acc: number, value: number) => number,
  empty = 0
): number {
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
  let acc = empty;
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

/** {@link foldNumberLeaves} with `+`, as its own loop: a shared step function is not inlined. */
export function sumNumberLeaves(items: unknown[]): number {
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
  return foldNumberLeaves(items, (a, b) => a + b);
}

/** {@link foldNumberLeaves} with `*`, as its own loop. */
export function productNumberLeaves(items: unknown[]): number {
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
  return foldNumberLeaves(items, (a, b) => a * b, 1);
}

const MIN_NORMAL = 2.2250738585072014e-308;

/**
 * Sum squared deviations from the mean in input order for finite data.
 * Returns undefined for empty input or when an intermediate value exceeds
 * the normal double range. Callers can use a scaled algorithm in those cases.
 */
export function orderedSquaredDeviations(values: number[]): number | undefined {
  const mean = sumNumberLeaves(values) / values.length;
  if (!Number.isFinite(mean)) return undefined;

  let sum = 0;
  for (let i = 0; i < values.length; i++) {
    const difference = values[i] - mean;
    const square = difference * difference;
    if (square === 0 ? difference !== 0 : square < MIN_NORMAL) return undefined;
    sum += square;
  }
  return Number.isFinite(sum) ? sum : undefined;
}

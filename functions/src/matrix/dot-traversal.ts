type Binary = (left: unknown, right: unknown) => unknown;
type Unary = (value: unknown) => unknown;

/** Fold the scalar products in index order, seeding the sum with the first product. */
export function orderedDenseDot(
  left: unknown[],
  right: unknown[],
  length: number,
  leftIsColumn: boolean,
  rightIsColumn: boolean,
  add: Binary,
  multiply: Binary,
  conjugate: Unary
): unknown {
  const leftAt = leftIsColumn ? (i: number) => (left[i] as unknown[])[0] : (i: number) => left[i];
  const rightAt = rightIsColumn
    ? (i: number) => (right[i] as unknown[])[0]
    : (i: number) => right[i];
  let sum = multiply(conjugate(leftAt(0)), rightAt(0));
  for (let i = 1; i < length; i++) {
    sum = add(sum, multiply(conjugate(leftAt(i)), rightAt(i)));
  }
  return sum;
}

interface SparseVector {
  _index?: number[];
  _values?: unknown[];
}

/**
 * Fold the intersections of sorted sparse vector indices. With a conjugate callback,
 * use the first product as the native accumulator. Without one, start from literal zero.
 */
export function orderedSparseDot(
  left: SparseVector,
  right: SparseVector,
  add: Binary,
  multiply: Binary,
  conjugate?: Unary
): unknown {
  const leftIndices = left._index!;
  const leftValues = left._values!;
  const rightIndices = right._index!;
  const rightValues = right._values!;
  let sum: unknown = conjugate ? undefined : 0;
  let i = 0;
  let j = 0;

  while (i < leftIndices.length && j < rightIndices.length) {
    const leftIndex = leftIndices[i];
    const rightIndex = rightIndices[j];
    if (leftIndex < rightIndex) {
      i++;
    } else if (leftIndex > rightIndex) {
      j++;
    } else if (leftIndex === rightIndex) {
      const leftValue = leftValues[i];
      const product = multiply(conjugate ? conjugate(leftValue) : leftValue, rightValues[j]);
      sum = conjugate && sum === undefined ? product : add(sum, product);
      i++;
      j++;
    }
  }

  return conjugate && sum === undefined ? 0 : sum;
}

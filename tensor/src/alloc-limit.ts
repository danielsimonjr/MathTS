/**
 * Dense tensor allocation uses the same element cap as DenseMatrix.
 */
import { assertAllocSize } from '@danielsimonjr/mathts-matrix/internal';

/** Throw when `shape` would allocate more elements than the dense cap. */
export function assertTensorAllocSize(fn: string, shape: readonly number[]): void {
  assertAllocSize(fn, shape);
}

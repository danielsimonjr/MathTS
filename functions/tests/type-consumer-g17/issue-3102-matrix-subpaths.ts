// The compat product wrappers consume these two published subpaths.
import { orderedDenseDot, orderedSparseDot } from '@danielsimonjr/mathts-functions/internal/dot';
import { createKronArrayKernel } from '@danielsimonjr/mathts-functions/internal/kron-arrays';

const multiply = (a: unknown, b: unknown) => Number(a) * Number(b);
const kron: unknown[] = createKronArrayKernel(multiply)([1], [2, 3]);
const dot: unknown = orderedDenseDot(
  [1],
  [2],
  1,
  false,
  false,
  (a, b) => Number(a) + Number(b),
  multiply,
  (x) => x
);
export { dot, kron, orderedSparseDot };

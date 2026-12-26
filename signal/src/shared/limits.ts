export { assertAllocSize } from '@danielsimonjr/mathts-matrix/internal';
export { assertLoopOrder } from '@danielsimonjr/mathts-core/internal';
/**
 * Largest `target` accepted by `nextFastLen` and `prevFastLen`.
 *
 * The search enumerates 11-smooth candidates. At `1e12` it finishes in a few milliseconds.
 * At `1e120` the same search took about 2.4 s, and `1e300` was still running after 45 s.
 * `1e12` is far above any length an FFT buffer in this library can allocate.
 */
export const MAX_FAST_LEN_TARGET = 1_000_000_000_000;

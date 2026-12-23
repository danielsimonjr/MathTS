/**
 * Canonical special-function scalar implementations.
 *
 * Single source of truth for the special-function scalars that are needed by
 * BOTH the typed dispatch surface (`functions/src/typed/special/`) and the
 * WASM dispatch bridge JS fallbacks (`functions/src/wasm/special/array-dispatch/`).
 * Previously each of these scalars existed in two near-identical copies, so a
 * numeric fix to one could silently diverge `f(x)` (scalar / sub-threshold path)
 * from `f([x])` (≥-threshold WASM-fallback path). They now live here once.
 *
 * Serialization invariant (do NOT regress):
 *   Every function in these modules is a standalone declaration that references
 *   ONLY `Math.*`, its own arguments, and other declarations included in the worker
 *   kernel (including the standalone sinPiScalar from core). No module-level constants.
 *   This is required because `typed/special/` serializes these into self-contained worker
 *   kernels via `Function.prototype.toString()` (the worker `eval`s the text in
 *   an isolated context — see `kernelSource` / `parallel/src/workerpool/worker.ts`).
 *   Numeric constants are therefore inlined as literals:
 *     Euler-gamma 0.5772156649015328606, 2/pi 0.63661977236758134308,
 *     1/pi 0.31830988618379067154, Bessel series/Temme-Steed/Hankel split at |x| = 4 and 17.
 *
 * @packageDocumentation
 */

export * from './sin-pi-gamma.js';
export * from './log-gamma-dd.js';
export * from './bessel.js';
export * from './elliptic.js';
export * from './airy.js';
export * from './large-parameter-tails.js';
export * from './gamma-beta.js';

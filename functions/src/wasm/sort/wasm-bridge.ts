/**
 * WASM dispatch bridge for sort kernels — Slice 5.7a.
 *
 * Kernels covered:
 *   - `sort_f64`    — in-place ascending sort (NaN-last, returns same array).
 *   - `argsort_f64` — return Int32Array of permutation indices (NaN-last).
 *
 * (`rank_f64` still exists in the AS binary but has no JS bridge: nothing in `functions` used it.)
 *
 * Dispatch (for arrays ≥ WASM_SORT_THRESHOLD = 16 384 elements):
 *   - `sort_f64` uses the AS managed kernel — now an INTROSORT (3-way quicksort +
 *     median-of-3 + heapsort fallback), so duplicate-heavy input is O(n log n)
 *     (the old Lomuto quicksort degraded to O(n²)); value-sort stays bit-identical.
 *   - `argsort_f64` is repointed to AS (Phase 6): the AS
 *     index sort now uses a STABLE total-order comparator (value, then original
 *     index), so for tied values it returns the same permutation as the JS stable
 *     reference (verified Phase 6 — exact match on tie-heavy + NaN input).
 *
 * Any thrown error is swallowed and the JS fallback runs — WASM is an
 * optimisation, not a correctness requirement.
 */

import {
  getWasm,
  isAsWasm,
  withAsF64,
  asReadReturnedF64,
  asReadReturnedI32,
} from '../bridges/common.js';
import { wasmPolicyAllows } from '../policy.js';

import {
  WASM_SORT_THRESHOLD,
  sortF64JS,
  argsortF64JS,
} from '@danielsimonjr/mathts-statistics/internal/analysis';
export {
  WASM_SORT_THRESHOLD,
  cmpNanLast,
  sortF64JS,
  argsortF64JS,
} from '@danielsimonjr/mathts-statistics/internal/analysis';

// ---------------------------------------------------------------------------
// WASM-dispatched public API
// ---------------------------------------------------------------------------

/**
 * Sort `data` in place (ascending, NaN-last).
 * Returns the same array for convenience.
 * Uses WASM above {@link WASM_SORT_THRESHOLD}.
 */
export function sortF64Dispatch(data: Float64Array): Float64Array {
  const n = data.length;

  if (n >= WASM_SORT_THRESHOLD && wasmPolicyAllows('sort_f64', n)) {
    const wasm = getWasm();
    if (wasm && isAsWasm(wasm)) {
      try {
        // AS managed ABI: sort_f64(data) sorts in place and returns the array.
        // Value-sort is bit-identical to JS regardless of stability.
        const sorted = withAsF64(wasm, [data], (mod, [h]) =>
          asReadReturnedF64(mod, (mod['sort_f64'] as (d: number) => number)(h))
        );
        if (sorted && sorted.length === n) {
          data.set(sorted);
          return data;
        }
      } catch {
        // fall through
      }
    }
  }
  return sortF64JS(data);
}

/**
 * Return the argsort permutation for `data` (NaN-last) — STABLE.
 * After the call, `data[result[0]] ≤ data[result[1]] ≤ …`; equal values keep
 * their original input order, matching the JS stable reference.
 *
 * Uses the AS managed kernel above {@link WASM_SORT_THRESHOLD}: the AS index
 * sort now breaks value ties by original index (a strict total order), so it
 * yields the identical permutation to the JS stable sort on tie-heavy input
 * (verified Phase 6). Falls back to JS when wasm is unavailable / on any error.
 */
function indexDispatch(
  data: Float64Array,
  cfg: { exportName: string; js: (d: Float64Array) => Int32Array }
): Int32Array {
  const n = data.length;
  if (n >= WASM_SORT_THRESHOLD && wasmPolicyAllows(cfg.exportName, n)) {
    const wasm = getWasm();
    if (wasm && isAsWasm(wasm)) {
      try {
        const out = withAsF64(wasm, [data], (mod, [h]) =>
          asReadReturnedI32(mod, (mod[cfg.exportName] as (d: number) => number)(h))
        );
        if (out && out.length === n) return out;
      } catch {
        // fall through
      }
    }
  }
  return cfg.js(data);
}

/**
 * Returns the stable sort permutation of float64 data.
 * Uses WASM when the length is at or above {@link WASM_SORT_THRESHOLD} and the policy allows.
 * Uses JavaScript in all other conditions, and when the WASM call fails.
 */
export function argsortF64Dispatch(data: Float64Array): Int32Array {
  return indexDispatch(data, { exportName: 'argsort_f64', js: argsortF64JS });
}

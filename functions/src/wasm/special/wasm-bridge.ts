/**
 * WASM dispatch bridge for Bessel J/Y and Airy Ai/Bi array kernels.
 *
 * Kernels exposed (Bessel — Slice 3.10c-1; Airy — Slice 4.9):
 *   - `bessel_j0_f64` — J0(x) applied element-wise over a Float64Array
 *   - `bessel_j1_f64` — J1(x) applied element-wise
 *   - `bessel_j_f64`  — J_n(x) applied element-wise (fixed integer order n)
 *   - `bessel_y0_f64` — Y0(x) applied element-wise
 *   - `bessel_y1_f64` — Y1(x) applied element-wise
 *   - `bessel_y_f64`  — Y_n(x) applied element-wise (fixed integer order n)
 *   - `airy_ai_f64`   — Ai(x) applied element-wise
 *   - `airy_bi_f64`   — Bi(x) applied element-wise
 *
 * Dispatch order (arrays at or above each export's `WASM_SPECIAL_THRESHOLD`):
 *   1. If `wasmPolicyAllows(<kernel>, n)` is true (`functions/src/wasm/policy.ts`,
 *      measured 2026-09-26 with two Node runs of
 *      `node tools/benchmark/wasm/run-node.mjs opt-in`), call the AS managed kernel.
 *   2. Otherwise run the pure-JS implementation (including when the module is loaded).
 *
 * AS parity (Slice 4.9): `assembly/src/array-kernels/specfun/` implements the Bessel/Y and
 *   lgamma/elliptic kernels with the same algorithms, validated ≤1e-12 vs the JS
 *   reference. (Airy was the last holdout — its AS asymptotic series needed the
 *   Phase 6 truncation cap, after which AS vs JS agree to ≈4e-16; see the note
 *   above `airyAiDispatch`, which now routes to AS like its siblings.) The legacy
 *   native-pointer path was removed from this bridge in the Phase 5 AS cutover.
 *
 * Any thrown error is swallowed and the JS fallback runs — the WASM tier
 * is an optimisation, not a correctness requirement.
 *
 * Threshold constant:
 *   `WASM_SPECIAL_THRESHOLD` (1024) is when the bridge is consulted; only kernels
 *   listed in `wasmPolicyAllows` actually call AS (today `lgamma_f64` at n ≥ 131_072;
 *   Bessel/Airy/elliptic/Carlson exports are absent from the policy and stay JS).
 */

export * from './array-dispatch/threshold.js';
export * from './array-dispatch/bessel-fallback.js';
export * from './array-dispatch/airy-fallback.js';
export * from './array-dispatch/bessel.js';
export * from './array-dispatch/airy.js';
export * from './array-dispatch/log-gamma-dd.js';
export * from './array-dispatch/elliptic.js';
export * from './array-dispatch/orthogonal-poly.js';

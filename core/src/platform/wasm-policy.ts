import { isDeterministic } from '@danielsimonjr/mathts-core';

/**
 * Where the AssemblyScript tier runs once a consumer has called `loadWasm()`.
 *
 * Loading the module does not make a function faster by itself: each bridge copies its
 * inputs into WASM memory and its result back out, and V8 already compiles the JS paths
 * well. `tools/benchmark/wasm/opt-in.bench.ts` timed every public function that reaches a
 * bridge with the tier off and on, on Node 22 (V8), reps interleaved, twice. A kernel is
 * listed below only for the sizes where both runs measured the public call faster with the
 * tier on; every other kernel keeps its JavaScript path even when the module is loaded,
 * because the WASM path measured slower (up to 7x for `bitNot`, 4.5x for `welchPSD`) or no
 * faster. To change an entry, re-run the benchmark twice and cite both runs.
 *
 * Keys are the AS kernel export names, as the benchmark's "kernels called" column prints
 * them. A missing key means "never".
 */

/** The sizes at which a kernel dispatches: `min <= n` and, when set, `n < max`. */
export interface WasmBand {
  min: number;
  max?: number;
}

/**
 * Measured 2026-09-26 with opt-in.bench.ts on Node 22 (V8), two runs, sizes 1K/16K/131K/1M
 * (fewer for the costlier kernels). An entry covers the measured sizes where the on/off
 * ratio was below 0.9 in both runs; the comment gives the ratios (run 1 / run 2). A band
 * stops at the first measured size that was not a win in both runs.
 *
 * Kept on JS (ratio on/off in the runs): welch/bartlett PSD 4.0-4.6, resultant and
 * discriminant 3.9-4.3, Newton/Lagrange divided differences 3.9-4.3, chirp-Z 3.2-3.3,
 * polymul 2.6-2.8, bitwise 2.4-3.3, goertzel 1.6-1.8, polynomialQuotient 1.2-1.6, the
 * cubic-spline tridiagonal solve 1.3-1.6, tan/atan/cot/exp/log2/expm1/sinh/tanh 0.94-1.57,
 * Bessel/Airy/elliptic/Carlson 0.93-1.30, erfc 0.98-1.00, argsort 0.92-1.13. apply_window
 * and rank have no public caller.
 *
 * Wave 1.2 (#1803, measured 2026-12-22 on Node 22, two runs, 1K/16K/131K):
 * Kept on JS (did not beat 0.9 in both runs): hermiteH 0.98-1.03 (131K),
 * laguerreL 0.92-0.97, erfi 0.86/0.94 (131K), expIntegralEi 0.87/0.91 (131K),
 * logIntegral 1.00/0.95 (131K).
 */
const WASM_DISPATCH_POLICY: Readonly<Record<string, WasmBand>> = {
  // Element-wise (public `abs`, `sin`, ... on a Float64Array).
  array_abs_ptr: { min: 1024 }, // 0.76/0.55 · 0.44/0.42 · 0.54/0.54 · 0.49/0.71
  array_log10_ptr: { min: 1024 }, // 0.89/0.82 · 0.70/0.77 · 0.70/0.72 · 0.76/0.83
  // G26 #711: n=1e5 measured ~1.0 on/off on Node 22 after loadWasm; band stops below 64K.
  array_sin_ptr: { min: 16384, max: 65536 }, // 0.64–0.79 at 16K–64K in 2026-09-26 opt-in runs
  array_log1p_ptr: { min: 1024, max: 16384 }, // 0.82/0.88 · (1.09/1.24 ...)
  array_cos_ptr: { min: 16384 }, // (1.54/0.79) · 0.64/0.61 · 0.62/0.62 · 0.79/0.69
  array_atanh_ptr: { min: 16384 }, // (0.93/0.85) · 0.70/0.73 · 0.77/0.78 · 0.81/0.83
  array_log_ptr: { min: 16384 }, // (0.92/0.86) · 0.80/0.77 · 0.80/0.79 · 0.84/0.83
  array_sec_ptr: { min: 16384, max: 1048576 }, // 0.76/0.79 · 0.76/0.83 · (0.90/0.88)
  // A fused chain keeps its data in WASM memory between ops: (sin, exp) 0.36-0.49 and
  // (tanh, expm1), both of which lose alone, 0.64-0.77, at every size.
  fused_chain: { min: 1024 },
  // Least-squares fits (public polyFit / chebyshevFit / legendreFit): 0.34-0.67.
  poly_fit_f64: { min: 1024 },
  cheb_fit_f64: { min: 1024 },
  legendre_fit_f64: { min: 1024 },
  // Orthogonal polynomial pointer-ABI array drivers (Wave 1.2, 2026-12-22, Node 22, two runs):
  chebyshev_t_ptr: { min: 1024 }, // 1K 0.22/0.40 · 16K 0.29/0.39 · 131K 0.30/0.29
  legendre_p_ptr: { min: 1024 }, // 1K 0.76/0.78 · 16K 0.65/0.65 · 131K 0.53/0.54
  // Only the largest measured size wins: sort (median, quantile) 0.78/0.81 and 0.77/0.79 at 1M;
  // 131K was 0.90-1.05.
  // lgamma (#1872, the double-double kernel shared with the JS scalar; two runs, 2026-11-30):
  // 1K 0.95/0.92, 16K 1.02/0.90, 131K 0.87/0.86, 1M 0.69/0.77. Faster in both runs from 131K.
  lgamma_f64: { min: 131072 },
  sort_f64: { min: 1048576 },
  // Wave 3.1 (#1803, two runs on Node 22, 2026-12-22):
  // kmeans_assign_ptr (metric n*k*d): 512K 0.415/0.458, 2.56M 0.427/0.476, 10.24M 0.381/0.366.
  // pairwise_sq_dist_ptr (metric nA*nB*d, d >= 16): 8.4M 0.260/0.511, 33.5M 0.519/0.617.
  kmeans_assign_ptr: { min: 262144 },
  pairwise_sq_dist_ptr: { min: 4194304 },
  // Wave 3.2 (#1803, two runs on Node 22, 2026-12-22):
  // csr_matvec_ptr (metric nnz): 10K 0.705/0.805, 100K 0.625/0.610, 1M 0.801/0.868.
  // csr_pagerank_ptr (metric nnz): 80K 0.458/0.514, 200K 0.593/0.714.
  // csr_eigenvector_centrality_ptr (metric nnz): 80K 0.330/0.393, 200K 0.513/0.204.
  csr_matvec_ptr: { min: 10000 },
  csr_pagerank_ptr: { min: 32768 },
  csr_eigenvector_centrality_ptr: { min: 32768 },
  // Wave 3.3 (#1803, two runs on Node 22, 2026-12-22):
  // interpn_linear_ptr (metric nQueries * 2^dims): 262K (3D) 0.544/0.598, 262K (4D) 0.743/0.574.
  interpn_linear_ptr: { min: 131072 },
};

/**
 * AS kernels whose output is bit-identical to the JS path. Deterministic mode keeps
 * only these on WASM. Measured 2026-11-11 on Node 26: 1M inputs including +/-0,
 * subnormals and NaN. `abs` showed 0 bit differences; every other kernel differed.
 * `sort_f64` gives equal values but can order -0 and +0 differently from the JS sort,
 * so it is excluded.
 */
export const DETERMINISTIC_WASM: ReadonlySet<string> = new Set(['array_abs_ptr']);

let overrides: Record<string, WasmBand | null> | null = null;

/**
 * Whether the bridge for `kernel` should call it for an input of size `n`. The bridges
 * check this after their own preconditions and before touching the module; a `false`
 * means the JS path runs, exactly as when the module is not loaded.
 *
 * @param kernel - AssemblyScript export name (for example `array_sin_ptr`).
 * @param n - Element count of the input array.
 * @returns `true` when the kernel is permitted to run on WASM for size `n`.
 */
export function wasmPolicyAllows(kernel: string, n: number): boolean {
  if (isDeterministic() && !DETERMINISTIC_WASM.has(kernel)) return false;
  const own = (o: Record<string, WasmBand | null>, k: string): boolean =>
    Object.prototype.hasOwnProperty.call(o, k);
  const band =
    overrides !== null && own(overrides, kernel)
      ? overrides[kernel]
      : overrides !== null && own(overrides, '*')
        ? overrides['*']
        : WASM_DISPATCH_POLICY[kernel];
  return band != null && n >= band.min && (band.max === undefined || n < band.max);
}

/**
 * Replace the band of some kernels (`null`: never) until the returned function is called.
 * The key `'*'` sets every kernel without its own entry, e.g. `{ '*': { min: 0 } }` lets
 * each bridge's own size threshold decide, as before the policy existed. For tests that
 * must exercise a kernel the policy keeps off, and for benchmarks. Not part of the
 * package's public API.
 *
 * @param entries - Per-kernel band overrides (`null` disables a kernel; `'*'` sets a fallback).
 * @returns Cleanup function that restores the previous override layer.
 */
export function overrideWasmPolicy(entries: Record<string, WasmBand | null>): () => void {
  const previous = overrides;
  overrides = { ...(previous ?? {}), ...entries };
  return () => {
    overrides = previous;
  };
}

/**
 * The measured policy, for tests and documentation.
 *
 * @returns Read-only map of AssemblyScript kernel names to their dispatch bands.
 */
export function wasmDispatchPolicy(): Readonly<Record<string, WasmBand>> {
  return WASM_DISPATCH_POLICY;
}

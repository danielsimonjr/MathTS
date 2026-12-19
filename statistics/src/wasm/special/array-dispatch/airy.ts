import { moduleProvider } from '../../module.js';
import { makeUnaryArrayDispatch } from '../../bridges/common.js';
import { WASM_SPECIAL_THRESHOLD } from './threshold.js';
import { airyAiJS, airyBiJS } from './airy-fallback.js';

/**
 * Dispatch Ai(x) / Bi(x) over an array — AS managed → JS (Phase 6).
 *
 * The AS Airy asymptotic kernel now mirrors the JS reference exactly: its
 * asymptotic sum is capped at the same 13-term (u_0..u_12) truncation as the
 * JS airyUCoeffs table (see `AIRY_U_MAX` in
 * assembly/src/array-kernels/specfun/airy.ts). Previously the AS kernel generated u_k by recurrence
 * and ran to its own optimal truncation (k≈15 near x≈5), diverging ~1e-7 from
 * the JS value it is meant to match. With the cap, AS vs JS agree to ≈4e-16
 * (relative) across the |x|>5 region (verified Phase 6), so these are repointed
 * via the shared `makeUnaryArrayDispatch` factory (JS fallback retained).
 */
export const airyAiDispatch = makeUnaryArrayDispatch({
  threshold: WASM_SPECIAL_THRESHOLD,
  name: 'airy_ai_f64',
  js: airyAiJS,
});

export const airyBiDispatch = makeUnaryArrayDispatch({
  threshold: WASM_SPECIAL_THRESHOLD,
  name: 'airy_bi_f64',
  js: airyBiJS,
});

/**
 * Test-only alias for Airy reset (uses same singleton).
 */
export function resetAiryWasm(): void {
  moduleProvider?.reset();
}

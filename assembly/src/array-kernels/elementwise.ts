/**
 * Unary elementwise transcendental array kernels — POINTER-ABI AssemblyScript.
 *
 * Hybrid-ABI decision: the hot elementwise/fusion path uses a flat-memory
 * pointer ABI — `array_<op>_ptr(inPtr, outPtr, n)` — so the existing lean
 * zero-per-call-alloc bridge (functions/src/wasm/elementwise/wasm-bridge.ts) can
 * drive these AS kernels unchanged. A managed-array (`__new` header) per-call
 * allocation regresses the hot path, so the pointer ABI is used throughout; it
 * stays competitive at scale (benchmarked; spike promoted from
 * _spike/array_sin_ptr.ts).
 *
 * `inPtr` / `outPtr` are byte offsets into linear memory; `n` is the element
 * count. Each kernel is an out-of-place scalar loop: `out[i] = f(in[i])`.
 *
 * Covers all 18 ops in WASM_ELEMENTWISE_OPS:
 *   abs sin cos tan exp log atan sinh tanh atanh expm1 log1p log2 log10
 *   sec csc cot erfc
 *
 * For abs/sin/cos/exp/log the math mirrors the managed `array_<op>` impls in
 * ops/array.ts exactly (bit-identical). For erfc the validated continued-fraction
 * scalar is ported from functions/src/wasm/special/log-gamma-dd.ts (`erfcScalar`), NOT the
 * cheap Abramowitz-&-Stegun rational (~1.5e-7) in functions/src/wasm/special.
 */

// ---------------------------------------------------------------------------
// erfc — validated continued-fraction scalar (port of wasm/special/log-gamma-dd.ts).
//
// _erfSeries: erf(|a|) by Maclaurin series (machine-accurate for a <~ 2).
// _erfcCF:    erfc(a>0) via A&S 7.1.14 continued fraction (modified Lentz);
//             computes the small tail DIRECTLY (no 1 - erf cancellation).
// _erfc:      x<0 reflection erfc(-x)=2-erfc(x); x<1.5 → 1-_erfSeries, else CF.
// ---------------------------------------------------------------------------

function _erfSeries(a: f64): f64 {
  const c: f64 = 2.0 / Math.sqrt(Math.PI);
  let sum: f64 = a;
  let term: f64 = a;
  for (let n: i32 = 1; n < 80; n++) {
    term *= (-a * a) / <f64>n;
    const inc: f64 = term / <f64>(2 * n + 1);
    sum += inc;
    if (Math.abs(inc) < Math.abs(sum) * 1e-17) break;
  }
  return c * sum;
}

function _erfcCF(a: f64): f64 {
  const tiny: f64 = 1e-300;
  let f: f64 = a < tiny ? tiny : a; // b_0 = a
  let C: f64 = f;
  let D: f64 = 0.0;
  for (let i: i32 = 1; i <= 300; i++) {
    const ai: f64 = <f64>i / 2.0; // partial numerator a_i = i/2
    D = a + ai * D;
    if (D == 0.0) D = tiny;
    D = 1.0 / D;
    C = a + ai / C;
    if (C == 0.0) C = tiny;
    const delta: f64 = C * D;
    f *= delta;
    if (Math.abs(delta - 1.0) < 1e-16) break;
  }
  return Math.exp(-a * a) / Math.sqrt(Math.PI) / f;
}

function _erfc(x: f64): f64 {
  if (x != x) return x; // A NaN input gives a NaN output.
  if (!isFinite(x)) return x > 0.0 ? 0.0 : 2.0;
  if (x < 0.0) return 2.0 - _erfc(-x); // erfc(-x) = 2 - erfc(x)
  return x < 1.5 ? 1.0 - _erfSeries(x) : _erfcCF(x);
}

import { checkPairPtr } from '../ops/bounds';

// ---------------------------------------------------------------------------
// Shared f64x2 SIMD inner loops for abs, exp, log.
// Exported as internal helpers so managed `array_<op>` (ops/array.ts) and
// pointer-ABI `array_<op>_ptr` remain bit-identical (`phase2-kernels.test.mjs`).
// ---------------------------------------------------------------------------

/** 4x-unrolled f64x2.abs (bit-identical to scalar abs; deterministic-safe). */
export function _absPtrUnchecked(inPtr: usize, outPtr: usize, n: i32): void {
  let i: i32 = 0;
  const n8: i32 = n & ~7;
  for (; i < n8; i += 8) {
    const off: usize = (<usize>i) << 3;
    v128.store(outPtr + off, f64x2.abs(v128.load(inPtr + off)));
    v128.store(outPtr + off + 16, f64x2.abs(v128.load(inPtr + off + 16)));
    v128.store(outPtr + off + 32, f64x2.abs(v128.load(inPtr + off + 32)));
    v128.store(outPtr + off + 48, f64x2.abs(v128.load(inPtr + off + 48)));
  }
  const n2: i32 = n & ~1;
  for (; i < n2; i += 2) {
    const off: usize = (<usize>i) << 3;
    v128.store(outPtr + off, f64x2.abs(v128.load(inPtr + off)));
  }
  if (i < n) {
    const off: usize = (<usize>i) << 3;
    store<f64>(outPtr + off, abs(load<f64>(inPtr + off)));
  }
}

/**
 * Vectorized f64x2 exp(x) using Cody-Waite range reduction + Estrin degree-13
 * polynomial over |x| <= 708.0 (normal range, <= 1 ULP). Extreme/subnormal/NaN/Inf
 * lanes fall back to scalar Math.exp.
 */
export function _expPtrUnchecked(inPtr: usize, outPtr: usize, n: i32): void {
  const V_MAX_FAST = f64x2.splat(708.0);
  const V_INV_LN2 = f64x2.splat(1.44269504088896340736);
  const V_MAGIC = f64x2.splat(6755399441055744.0); // 2^52 + 2^51
  const V_BIAS_1023 = i64x2.splat(1023);
  const V_LN2_HI = f64x2.splat(6.93147180369123816490e-01); // 0x3fe62e42fee00000
  const V_LN2_LO = f64x2.splat(1.90821492927058770002e-10); // 0x3dea39ef35793c76
  const V_ONE = f64x2.splat(1.0);
  const V_C2 = f64x2.splat(0.5);
  const V_C3 = f64x2.splat(1.66666666666666657415e-01);
  const V_C4 = f64x2.splat(4.16666666666666643537e-02);
  const V_C5 = f64x2.splat(8.33333333333333321769e-03);
  const V_C6 = f64x2.splat(1.38888888888888894186e-03);
  const V_C7 = f64x2.splat(1.98412698412698412525e-04);
  const V_C8 = f64x2.splat(2.48015873015873015657e-05);
  const V_C9 = f64x2.splat(2.75573192239858925114e-06);
  const V_C10 = f64x2.splat(2.75573192239858882749e-07);
  const V_C11 = f64x2.splat(2.50521083854417202255e-08);
  const V_C12 = f64x2.splat(2.08767569878681001879e-09);
  const V_C13 = f64x2.splat(1.60590438368216133409e-10);

  const n2: i32 = n & ~1;
  let i: i32 = 0;
  for (; i < n2; i += 2) {
    const off: usize = (<usize>i) << 3;
    const x = v128.load(inPtr + off);
    if (v128.all_true<i64>(f64x2.le(f64x2.abs(x), V_MAX_FAST))) {
      // Round x / ln2 to nearest even integer k using 2^52 + 2^51 magic bias.
      const t = f64x2.add(f64x2.mul(x, V_INV_LN2), V_MAGIC);
      const k = f64x2.sub(t, V_MAGIC);
      const r = f64x2.sub(f64x2.sub(x, f64x2.mul(k, V_LN2_HI)), f64x2.mul(k, V_LN2_LO));

      // Estrin degree-13 evaluation of exp(r) = 1 + r + c2*r^2 + ... + c13*r^13.
      const r2 = f64x2.mul(r, r);
      const r4 = f64x2.mul(r2, r2);
      const r8 = f64x2.mul(r4, r4);

      const p01 = f64x2.add(V_ONE, r);
      const p23 = f64x2.add(V_C2, f64x2.mul(V_C3, r));
      const p45 = f64x2.add(V_C4, f64x2.mul(V_C5, r));
      const p67 = f64x2.add(V_C6, f64x2.mul(V_C7, r));
      const p89 = f64x2.add(V_C8, f64x2.mul(V_C9, r));
      const p1011 = f64x2.add(V_C10, f64x2.mul(V_C11, r));
      const p1213 = f64x2.add(V_C12, f64x2.mul(V_C13, r));

      const q03 = f64x2.add(p01, f64x2.mul(r2, p23));
      const q47 = f64x2.add(p45, f64x2.mul(r2, p67));
      const q811 = f64x2.add(p89, f64x2.mul(r2, p1011));

      const hi = f64x2.add(q811, f64x2.mul(r4, p1213));
      const lo = f64x2.add(q03, f64x2.mul(r4, q47));
      const expR = f64x2.add(lo, f64x2.mul(r8, hi));

      // Reconstruct 2^k in 2 SIMD instructions (k in [-1022, 1022]).
      const scale = i64x2.shl(i64x2.add(t, V_BIAS_1023), 52);
      v128.store(outPtr + off, f64x2.mul(expR, scale));
    } else {
      store<f64>(outPtr + off, Math.exp(load<f64>(inPtr + off)));
      store<f64>(outPtr + off + 8, Math.exp(load<f64>(inPtr + off + 8)));
    }
  }
  if (i < n) {
    const off: usize = (<usize>i) << 3;
    store<f64>(outPtr + off, Math.exp(load<f64>(inPtr + off)));
  }
}

/**
 * Vectorized f64x2 log(x) using exact fdlibm Remez polynomial (Lg1..Lg7) over
 * normal positive finite x (<= 1 ULP). Non-positive, subnormal, Inf, and NaN
 * lanes fall back to scalar Math.log.
 */
export function _logPtrUnchecked(inPtr: usize, outPtr: usize, n: i32): void {
  const V_MIN_NORM = f64x2.splat(2.2250738585072014e-308); // 2^-1022
  const V_MAX_FIN = f64x2.splat(f64.MAX_VALUE);
  const V_SQRT_HALF_BITS = i64x2.splat(0x3FE6A09E667F3BCD);
  const V_MANT_MASK = i64x2.splat(0x000FFFFFFFFFFFFF);
  const V_MAGIC_I64 = i64x2.splat(0x4338000000000000); // 2^52 + 2^51
  const V_MAGIC_F64 = f64x2.splat(6755399441055744.0);
  const V_ONE = f64x2.splat(1.0);
  const V_TWO = f64x2.splat(2.0);
  const V_HALF = f64x2.splat(0.5);
  const V_LN2_HI = f64x2.splat(6.93147180369123816490e-01);
  const V_LN2_LO = f64x2.splat(1.90821492927058770002e-10);
  const V_LG1 = f64x2.splat(6.666666666666735130e-01);
  const V_LG2 = f64x2.splat(3.999999999940941908e-01);
  const V_LG3 = f64x2.splat(2.857142874366239149e-01);
  const V_LG4 = f64x2.splat(2.222219843214978396e-01);
  const V_LG5 = f64x2.splat(1.818357216161805012e-01);
  const V_LG6 = f64x2.splat(1.531383769920937332e-01);
  const V_LG7 = f64x2.splat(1.479819860511658591e-01);

  const n2: i32 = n & ~1;
  let i: i32 = 0;
  for (; i < n2; i += 2) {
    const off: usize = (<usize>i) << 3;
    const x = v128.load(inPtr + off);
    const inRange = v128.and(f64x2.ge(x, V_MIN_NORM), f64x2.le(x, V_MAX_FIN));
    if (v128.all_true<i64>(inRange)) {
      // Split x = 2^k * m with m in [sqrt(1/2), sqrt(2)).
      const uAdj = i64x2.sub(x, V_SQRT_HALF_BITS);
      const kInt = i64x2.shr_s(uAdj, 52);
      const kf = f64x2.sub(i64x2.add(kInt, V_MAGIC_I64), V_MAGIC_F64);
      const m = i64x2.add(v128.and(uAdj, V_MANT_MASK), V_SQRT_HALF_BITS);

      const f = f64x2.sub(m, V_ONE);
      const hfsq = f64x2.mul(V_HALF, f64x2.mul(f, f));
      const s = f64x2.div(f, f64x2.add(V_TWO, f));
      const z = f64x2.mul(s, s);
      const w = f64x2.mul(z, z);

      const t1 = f64x2.mul(w, f64x2.add(V_LG2, f64x2.mul(w, f64x2.add(V_LG4, f64x2.mul(w, V_LG6)))));
      const t2 = f64x2.mul(
        z,
        f64x2.add(
          V_LG1,
          f64x2.mul(w, f64x2.add(V_LG3, f64x2.mul(w, f64x2.add(V_LG5, f64x2.mul(w, V_LG7)))))
        )
      );
      const R = f64x2.add(t2, t1);
      const inner = f64x2.sub(hfsq, f64x2.add(f64x2.mul(s, f64x2.add(hfsq, R)), f64x2.mul(kf, V_LN2_LO)));
      const res = f64x2.add(f64x2.mul(kf, V_LN2_HI), f64x2.sub(f, inner));
      v128.store(outPtr + off, res);
    } else {
      store<f64>(outPtr + off, Math.log(load<f64>(inPtr + off)));
      store<f64>(outPtr + off + 8, Math.log(load<f64>(inPtr + off + 8)));
    }
  }
  if (i < n) {
    const off: usize = (<usize>i) << 3;
    store<f64>(outPtr + off, Math.log(load<f64>(inPtr + off)));
  }
}

// ---------------------------------------------------------------------------
// Pointer-ABI kernels — array_<op>_ptr(inPtr, outPtr, n).
// ---------------------------------------------------------------------------

export function array_abs_ptr(inPtr: usize, outPtr: usize, n: i32): void {
  checkPairPtr(inPtr, outPtr, n);
  _absPtrUnchecked(inPtr, outPtr, n);
}

export function array_sin_ptr(inPtr: usize, outPtr: usize, n: i32): void {
  checkPairPtr(inPtr, outPtr, n);
  for (let i = 0; i < n; i++) {
    const off = (<usize>i) << 3;
    store<f64>(outPtr + off, Math.sin(load<f64>(inPtr + off)));
  }
}

export function array_cos_ptr(inPtr: usize, outPtr: usize, n: i32): void {
  checkPairPtr(inPtr, outPtr, n);
  for (let i = 0; i < n; i++) {
    const off = (<usize>i) << 3;
    store<f64>(outPtr + off, Math.cos(load<f64>(inPtr + off)));
  }
}

export function array_tan_ptr(inPtr: usize, outPtr: usize, n: i32): void {
  checkPairPtr(inPtr, outPtr, n);
  for (let i = 0; i < n; i++) {
    const off = (<usize>i) << 3;
    store<f64>(outPtr + off, Math.tan(load<f64>(inPtr + off)));
  }
}

export function array_exp_ptr(inPtr: usize, outPtr: usize, n: i32): void {
  checkPairPtr(inPtr, outPtr, n);
  _expPtrUnchecked(inPtr, outPtr, n);
}

export function array_log_ptr(inPtr: usize, outPtr: usize, n: i32): void {
  checkPairPtr(inPtr, outPtr, n);
  _logPtrUnchecked(inPtr, outPtr, n);
}

export function array_atan_ptr(inPtr: usize, outPtr: usize, n: i32): void {
  checkPairPtr(inPtr, outPtr, n);
  for (let i = 0; i < n; i++) {
    const off = (<usize>i) << 3;
    store<f64>(outPtr + off, Math.atan(load<f64>(inPtr + off)));
  }
}

export function array_sinh_ptr(inPtr: usize, outPtr: usize, n: i32): void {
  checkPairPtr(inPtr, outPtr, n);
  for (let i = 0; i < n; i++) {
    const off = (<usize>i) << 3;
    store<f64>(outPtr + off, Math.sinh(load<f64>(inPtr + off)));
  }
}

export function array_tanh_ptr(inPtr: usize, outPtr: usize, n: i32): void {
  checkPairPtr(inPtr, outPtr, n);
  for (let i = 0; i < n; i++) {
    const off = (<usize>i) << 3;
    store<f64>(outPtr + off, Math.tanh(load<f64>(inPtr + off)));
  }
}

export function array_atanh_ptr(inPtr: usize, outPtr: usize, n: i32): void {
  checkPairPtr(inPtr, outPtr, n);
  for (let i = 0; i < n; i++) {
    const off = (<usize>i) << 3;
    store<f64>(outPtr + off, Math.atanh(load<f64>(inPtr + off)));
  }
}

export function array_expm1_ptr(inPtr: usize, outPtr: usize, n: i32): void {
  checkPairPtr(inPtr, outPtr, n);
  for (let i = 0; i < n; i++) {
    const off = (<usize>i) << 3;
    store<f64>(outPtr + off, Math.expm1(load<f64>(inPtr + off)));
  }
}

export function array_log1p_ptr(inPtr: usize, outPtr: usize, n: i32): void {
  checkPairPtr(inPtr, outPtr, n);
  for (let i = 0; i < n; i++) {
    const off = (<usize>i) << 3;
    store<f64>(outPtr + off, Math.log1p(load<f64>(inPtr + off)));
  }
}

export function array_log2_ptr(inPtr: usize, outPtr: usize, n: i32): void {
  checkPairPtr(inPtr, outPtr, n);
  for (let i = 0; i < n; i++) {
    const off = (<usize>i) << 3;
    store<f64>(outPtr + off, Math.log2(load<f64>(inPtr + off)));
  }
}

export function array_log10_ptr(inPtr: usize, outPtr: usize, n: i32): void {
  checkPairPtr(inPtr, outPtr, n);
  for (let i = 0; i < n; i++) {
    const off = (<usize>i) << 3;
    store<f64>(outPtr + off, Math.log10(load<f64>(inPtr + off)));
  }
}

export function array_sec_ptr(inPtr: usize, outPtr: usize, n: i32): void {
  checkPairPtr(inPtr, outPtr, n);
  for (let i = 0; i < n; i++) {
    const off = (<usize>i) << 3;
    store<f64>(outPtr + off, 1.0 / Math.cos(load<f64>(inPtr + off)));
  }
}

export function array_csc_ptr(inPtr: usize, outPtr: usize, n: i32): void {
  checkPairPtr(inPtr, outPtr, n);
  for (let i = 0; i < n; i++) {
    const off = (<usize>i) << 3;
    store<f64>(outPtr + off, 1.0 / Math.sin(load<f64>(inPtr + off)));
  }
}

export function array_cot_ptr(inPtr: usize, outPtr: usize, n: i32): void {
  checkPairPtr(inPtr, outPtr, n);
  for (let i = 0; i < n; i++) {
    const off = (<usize>i) << 3;
    store<f64>(outPtr + off, 1.0 / Math.tan(load<f64>(inPtr + off)));
  }
}

export function array_erfc_ptr(inPtr: usize, outPtr: usize, n: i32): void {
  checkPairPtr(inPtr, outPtr, n);
  for (let i = 0; i < n; i++) {
    const off = (<usize>i) << 3;
    store<f64>(outPtr + off, _erfc(load<f64>(inPtr + off)));
  }
}

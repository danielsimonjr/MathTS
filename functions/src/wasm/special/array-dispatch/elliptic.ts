import { wasmLoader } from '../../WasmLoader.js';
import {
  getWasm,
  isAsWasm,
  withAsF64,
  asReadReturnedF64,
  makeUnaryArrayDispatch,
} from '../../bridges/common.js';
import { ellipticKScalar, ellipticECompleteScalar } from '../scalars.js';
import { wasmPolicyAllows } from '../../policy.js';
import { WASM_SPECIAL_THRESHOLD } from './threshold.js';

// ===========================================================================
// Carlson Symmetric Forms — Slice 6.4
//
// JS fallbacks mirror the duplication-theorem algorithm from the original native
// `special/functions :: carlson_*` (removed in the migration).
// Numerical Recipes §6.11; tolerance 0.0015; ≤ 30 iterations.
// ===========================================================================

function _carlsonRC(x: number, y: number): number {
  // RC is RF(x, y, y) — pure duplication, no external sum accumulation.
  // Algorithm: Carlson (1995) §2, duplication theorem for RC.
  // Reference: DLMF §19.20.3 — RC(x, y) = (1/2)∫_0^∞ (t+x)^{-1/2}(t+y)^{-1} dt
  if (x < 0 || y <= 0) return NaN;
  let xx = x;
  let yy = y;
  for (let i = 0; i < 50; i++) {
    const lam = 2.0 * Math.sqrt(xx * yy) + yy;
    xx = (xx + lam) / 4.0;
    yy = (yy + lam) / 4.0;
    const ave = (xx + 2.0 * yy) / 3.0;
    const dx = (ave - xx) / ave;
    const dy = (ave - yy) / ave;
    if (Math.abs(dx) < 1e-16 && Math.abs(dy) < 1e-16) {
      // Taylor series for RC (Carlson 1995, eq. 2.7)
      const s = dx * dx * (3.0 + dx * (1.0 + dx * (0.75 + dx * (9.0 / 22.0))));
      return (1.0 + s) / Math.sqrt(ave);
    }
  }
  return 1.0 / Math.sqrt(yy);
}

function _carlsonRF(x: number, y: number, z: number): number {
  if (x < 0 || y < 0 || z < 0) return NaN;
  let xx = x;
  let yy = y;
  let zz = z;
  for (let i = 0; i < 50; i++) {
    const sx = Math.sqrt(xx);
    const sy = Math.sqrt(yy);
    const sz = Math.sqrt(zz);
    const lam = sx * sy + sy * sz + sz * sx;
    xx = (xx + lam) / 4.0;
    yy = (yy + lam) / 4.0;
    zz = (zz + lam) / 4.0;
    const ave = (xx + yy + zz) / 3.0;
    const dx = (ave - xx) / ave;
    const dy = (ave - yy) / ave;
    const dz = (ave - zz) / ave;
    if (Math.abs(dx) < 1e-16 && Math.abs(dy) < 1e-16 && Math.abs(dz) < 1e-16) {
      const e2 = dx * dy - dz * dz;
      const e3 = dx * dy * dz;
      return (
        (1.0 + e2 * (-0.1 + (3.0 / 44.0) * e2 - (9.0 / 52.0) * e3) + e3 / 14.0) / Math.sqrt(ave)
      );
    }
  }
  return 1.0 / Math.sqrt(zz);
}

function _carlsonRD(x: number, y: number, z: number): number {
  if (x < 0 || y < 0 || z <= 0) return NaN;
  if (x === 0 && y === 0) return NaN;
  // Degenerate case: x=y=z — algorithm converges prematurely; return exact value.
  if (x === y && y === z) return Math.pow(x, -1.5);
  let xx = x;
  let yy = y;
  let zz = z;
  let sum = 0.0;
  let fac = 1.0;
  for (let i = 0; i < 50; i++) {
    const sx = Math.sqrt(xx);
    const sy = Math.sqrt(yy);
    const sz = Math.sqrt(zz);
    const lam = sx * sy + sy * sz + sz * sx;
    sum += fac / (sz * (zz + lam));
    fac /= 4.0;
    xx = (xx + lam) / 4.0;
    yy = (yy + lam) / 4.0;
    zz = (zz + lam) / 4.0;
    const ave = (xx + yy + 3.0 * zz) / 5.0;
    const dx = (ave - xx) / ave;
    const dy = (ave - yy) / ave;
    const dz = (ave - zz) / ave;
    if (Math.abs(dx) < 1e-16 && Math.abs(dy) < 1e-16 && Math.abs(dz) < 1e-16) {
      const xy = dx * dy;
      const xz = dx * dz;
      const yz = dy * dz;
      const z2 = dz * dz;
      const e2 = xy - xz - yz - z2;
      const e3 = xy * dz + dz * (xz + yz);
      const e4 = xy * z2;
      const e5 = dz * z2 * dz;
      return (
        3.0 * sum +
        (fac *
          (1.0 +
            e2 * (-3.0 / 14.0) +
            e3 / 6.0 +
            e2 * e2 * (9.0 / 88.0) +
            e4 * (-45.0 / 132.0) -
            e5 * (5.0 / 44.0) +
            e3 * e2 * (-3.0 / 44.0))) /
          (ave * ave * Math.sqrt(ave))
      );
    }
  }
  return 3.0 * sum + fac / (zz * zz * Math.sqrt(zz));
}

/** `RC(1, 1 + e)` for `e > -1`. */
function _carlsonRCNearOne(e: number): number {
  if (Math.abs(e) < 1e-3) {
    // atan(sqrt(e)) / sqrt(e)
    return 1 - e * (1 / 3 - e * (1 / 5 - e * (1 / 7 - e * (1 / 9 - e * (1 / 11 - e / 13)))));
  }
  const root = Math.sqrt(Math.abs(e));
  return (e > 0 ? Math.atan(root) : Math.atanh(root)) / root;
}

/** RJ by the duplication theorem of B. C. Carlson, Numer. Algorithms 10 (1995), algorithm 4. */
function _carlsonRJ(x: number, y: number, z: number, p: number): number {
  if (x < 0 || y < 0 || z < 0 || !(p > 0)) return NaN;
  let xx = x;
  let yy = y;
  let zz = z;
  let pp = p;
  let sum = 0;
  let fac = 1;
  // (p - x)(p - y)(p - z) / 64^i, as three factors so that the product keeps its range
  let delta = [p - x, p - y, p - z];
  for (let i = 0; i < 1100; i++) {
    const ave = (xx + yy + zz + 2 * pp) / 5;
    const dx = 1 - xx / ave;
    const dy = 1 - yy / ave;
    const dz = 1 - zz / ave;
    // The terms of order 6 that the series leaves out are below the rounding error.
    if (Math.max(Math.abs(dx), Math.abs(dy), Math.abs(dz), Math.abs(1 - pp / ave)) < 1.5e-3) {
      const dp = -(dx + dy + dz) / 2;
      const p2 = dp * dp;
      const e2 = dx * dy + dx * dz + dy * dz - 3 * p2;
      const e3 = dx * dy * dz + 2 * e2 * dp + 4 * p2 * dp;
      const e4 = (2 * dx * dy * dz + e2 * dp + 3 * p2 * dp) * dp;
      const e5 = dx * dy * dz * p2;
      const series =
        1 -
        (3 * e2) / 14 +
        e3 / 6 +
        (9 * e2 * e2) / 88 -
        (3 * e4) / 22 -
        (9 * e2 * e3) / 52 +
        (3 * e5) / 26;
      return 6 * sum + (fac * series) / (ave * Math.sqrt(ave));
    }
    const sx = Math.sqrt(xx);
    const sy = Math.sqrt(yy);
    const sz = Math.sqrt(zz);
    const sp = Math.sqrt(pp);
    const e =
      (delta[0] / (sp + sx) ** 2) * (delta[1] / (sp + sy) ** 2) * (delta[2] / (sp + sz) ** 2);
    sum += (fac / (sp + sx) / (sp + sy) / (sp + sz)) * _carlsonRCNearOne(e);
    const lam = sx * sy + sy * sz + sz * sx;
    fac /= 4;
    delta = [delta[0] / 4, delta[1] / 4, delta[2] / 4];
    xx = (xx + lam) / 4;
    yy = (yy + lam) / 4;
    zz = (zz + lam) / 4;
    pp = (pp + lam) / 4;
  }
  return NaN;
}

// ---------------------------------------------------------------------------
// Incomplete elliptic integrals via Carlson forms
// ---------------------------------------------------------------------------

function _ellipticFIncomplete(phi: number, m: number): number {
  if (phi === 0) return 0;
  const s = Math.sin(phi);
  const c = Math.cos(phi);
  const s2 = s * s;
  const y = 1.0 - m * s2;
  if (y < 0) return NaN;
  return s * _carlsonRF(c * c, y, 1.0);
}

function _ellipticEIncomplete(phi: number, m: number): number {
  if (phi === 0) return 0;
  const s = Math.sin(phi);
  const c = Math.cos(phi);
  const s2 = s * s;
  const c2 = c * c;
  const y = 1.0 - m * s2;
  if (y < 0) return NaN;
  return s * _carlsonRF(c2, y, 1.0) - (m / 3.0) * s * s2 * _carlsonRD(c2, y, 1.0);
}

function _ellipticPiIncomplete(n: number, phi: number, m: number): number {
  if (phi === 0) return 0;
  const s = Math.sin(phi);
  const c = Math.cos(phi);
  const s2 = s * s;
  const c2 = c * c;
  const y = 1.0 - m * s2;
  const q = 1.0 - n * s2;
  if (y < 0 || q <= 0) return NaN;
  return s * _carlsonRF(c2, y, 1.0) + (n / 3.0) * s * s2 * _carlsonRJ(c2, y, 1.0, q);
}

// ---------------------------------------------------------------------------
// Amplitude reduction for the incomplete elliptic integrals (#1596 BUG-24).
//
// The Carlson forms use sin(phi) and cos(phi), which are periodic, so without
// reduction F(3, 0.5) came back as 0.1418 instead of 3.5663. The integrands of
// F, E and Pi are even and pi-periodic in theta, so for k = round(phi/pi) and
// phi' = phi - k*pi (in [-pi/2, pi/2]):
//   F(phi, m)    = F(phi', m)    + 2k K(m)
//   E(phi, m)    = E(phi', m)    + 2k E(m)
//   Pi(n, phi,m) = Pi(n, phi', m) + 2k Pi(n, pi/2, m)
// Amplitudes within [-pi/2, pi/2] are evaluated exactly as before.
// ---------------------------------------------------------------------------

function _completePeriod(value: number, k: number): number {
  return k === 0 ? 0 : 2 * k * value;
}

function _ellipticFReduced(phi: number, m: number): number {
  if (!(Math.abs(phi) > Math.PI / 2)) return _ellipticFIncomplete(phi, m);
  const k = Math.round(phi / Math.PI);
  return (
    _ellipticFIncomplete(phi - k * Math.PI, m) +
    _completePeriod(_ellipticFIncomplete(Math.PI / 2, m), k)
  );
}

function _ellipticEReduced(phi: number, m: number): number {
  if (!(Math.abs(phi) > Math.PI / 2)) return _ellipticEIncomplete(phi, m);
  const k = Math.round(phi / Math.PI);
  return (
    _ellipticEIncomplete(phi - k * Math.PI, m) +
    _completePeriod(_ellipticEIncomplete(Math.PI / 2, m), k)
  );
}

function _ellipticPiReduced(n: number, phi: number, m: number): number {
  if (!(Math.abs(phi) > Math.PI / 2)) return _ellipticPiIncomplete(n, phi, m);
  const k = Math.round(phi / Math.PI);
  return (
    _ellipticPiIncomplete(n, phi - k * Math.PI, m) +
    _completePeriod(_ellipticPiIncomplete(n, Math.PI / 2, m), k)
  );
}

// ---------------------------------------------------------------------------
// JS fallback array implementations
// ---------------------------------------------------------------------------

/**
 * Compute the Carlson integral RC(x, y) for each pair of elements, in JavaScript.
 *
 * The function reads element `i` of each input array and writes element `i` of a new
 * array. It does not change the inputs.
 * An element with `x < 0` or `y <= 0` gives NaN.
 */
export function carlsonRCJS(xs: Float64Array, ys: Float64Array): Float64Array {
  const out = new Float64Array(xs.length);
  for (let i = 0; i < xs.length; i++) out[i] = _carlsonRC(xs[i], ys[i]);
  return out;
}

/**
 * Compute the Carlson integral RF(x, y, z) for each element triple, in JavaScript.
 *
 * The function reads element `i` of each input array and writes element `i` of a new
 * array. It does not change the inputs.
 * An element with a negative argument gives NaN.
 */
export function carlsonRFJS(xs: Float64Array, ys: Float64Array, zs: Float64Array): Float64Array {
  const out = new Float64Array(xs.length);
  for (let i = 0; i < xs.length; i++) out[i] = _carlsonRF(xs[i], ys[i], zs[i]);
  return out;
}

/**
 * Compute the Carlson integral RD(x, y, z) for each element triple, in JavaScript.
 *
 * The function reads element `i` of each input array and writes element `i` of a new
 * array. It does not change the inputs.
 * An element with `x < 0`, `y < 0`, `z <= 0`, or `x` and `y` both 0 gives NaN.
 */
export function carlsonRDJS(xs: Float64Array, ys: Float64Array, zs: Float64Array): Float64Array {
  const out = new Float64Array(xs.length);
  for (let i = 0; i < xs.length; i++) out[i] = _carlsonRD(xs[i], ys[i], zs[i]);
  return out;
}

/**
 * Compute the Carlson integral RJ(x, y, z, p) for each element set, in JavaScript.
 *
 * The function reads element `i` of each input array and writes element `i` of a new
 * array. It does not change the inputs.
 * An element with a negative `x`, `y` or `z`, or with `p <= 0`, gives NaN.
 */
export function carlsonRJJS(
  xs: Float64Array,
  ys: Float64Array,
  zs: Float64Array,
  ps: Float64Array
): Float64Array {
  const out = new Float64Array(xs.length);
  for (let i = 0; i < xs.length; i++) out[i] = _carlsonRJ(xs[i], ys[i], zs[i], ps[i]);
  return out;
}

/**
 * Compute the incomplete elliptic integral of the first kind F(phi | m) for each element
 * pair, in JavaScript.
 *
 * The function reads element `i` of each input array and writes element `i` of a new
 * array. It does not change the inputs.
 * An element with `1 - m sin^2(phi) < 0` gives NaN.
 */
export function ellipticFIncompleteJS(phis: Float64Array, ms: Float64Array): Float64Array {
  const out = new Float64Array(phis.length);
  for (let i = 0; i < phis.length; i++) out[i] = _ellipticFReduced(phis[i], ms[i]);
  return out;
}

/**
 * Compute the incomplete elliptic integral of the second kind E(phi | m) for each element
 * pair, in JavaScript.
 *
 * The function reads element `i` of each input array and writes element `i` of a new
 * array. It does not change the inputs.
 * An element with `1 - m sin^2(phi) < 0` gives NaN.
 */
export function ellipticEIncompleteJS(phis: Float64Array, ms: Float64Array): Float64Array {
  const out = new Float64Array(phis.length);
  for (let i = 0; i < phis.length; i++) out[i] = _ellipticEReduced(phis[i], ms[i]);
  return out;
}

/**
 * Compute the incomplete elliptic integral of the third kind Pi(n; phi | m) for each
 * element set, in JavaScript.
 *
 * The function reads element `i` of each input array and writes element `i` of a new
 * array. It does not change the inputs.
 * An element with `1 - m sin^2(phi) < 0` or `1 - n sin^2(phi) <= 0` gives NaN.
 */
export function ellipticPiIncompleteJS(
  ns: Float64Array,
  phis: Float64Array,
  ms: Float64Array
): Float64Array {
  const out = new Float64Array(ns.length);
  for (let i = 0; i < ns.length; i++) out[i] = _ellipticPiReduced(ns[i], phis[i], ms[i]);
  return out;
}

// ---------------------------------------------------------------------------
// Scalar exports (for TypedFunction scalar overloads)
// ---------------------------------------------------------------------------

/** Return the Carlson integral RC(x, y). The result is NaN if `x < 0` or `y <= 0`. */
export function carlsonRCScalar(x: number, y: number): number {
  return _carlsonRC(x, y);
}
/** Return the Carlson integral RF(x, y, z). The result is NaN if an argument is negative. */
export function carlsonRFScalar(x: number, y: number, z: number): number {
  return _carlsonRF(x, y, z);
}
/**
 * Return the Carlson integral RD(x, y, z).
 *
 * The result is NaN if `x < 0`, `y < 0`, `z <= 0`, or `x` and `y` are both 0.
 */
export function carlsonRDScalar(x: number, y: number, z: number): number {
  return _carlsonRD(x, y, z);
}
/**
 * Return the Carlson integral RJ(x, y, z, p).
 *
 * The result is NaN if `x`, `y` or `z` is negative, or if `p <= 0`.
 */
export function carlsonRJScalar(x: number, y: number, z: number, p: number): number {
  return _carlsonRJ(x, y, z, p);
}
/**
 * Return the incomplete elliptic integral of the first kind F(phi | m).
 *
 * The result is 0 if `phi` is 0, and NaN if `1 - m sin^2(phi) < 0`.
 */
export function ellipticFIncompleteScalar(phi: number, m: number): number {
  return _ellipticFReduced(phi, m);
}
/**
 * Return the incomplete elliptic integral of the second kind E(phi | m).
 *
 * The result is 0 if `phi` is 0, and NaN if `1 - m sin^2(phi) < 0`.
 */
export function ellipticEIncompleteScalar(phi: number, m: number): number {
  return _ellipticEReduced(phi, m);
}
/**
 * Return the incomplete elliptic integral of the third kind Pi(n; phi | m).
 *
 * The result is 0 if `phi` is 0. It is NaN if `1 - m sin^2(phi) < 0` or
 * `1 - n sin^2(phi) <= 0`.
 */
export function ellipticPiIncompleteScalar(n: number, phi: number, m: number): number {
  return _ellipticPiReduced(n, phi, m);
}

// ---------------------------------------------------------------------------
// WASM dispatch helpers — Carlson R-forms (Slice 6.4)
//
// Multi-array AS kernels use the managed typed-array calling convention (same
// function signatures as the AS exports in assembly/src/array-kernels/specfun/elliptic-carlson.ts), marshalled
// via the shared `withAsF64` helper.
// ---------------------------------------------------------------------------

/**
 * Shared multi-array dispatch for the Carlson R-forms and incomplete elliptic
 * integrals. All share the AS managed ABI: `fn(h1..hN) -> Float64Array`. Under
 * the AS binary the managed call is used; otherwise JS. All AS kernels here
 * tol-match the JS reference to ≤1e-12 (verified Phase 3b).
 */
function multiArrayDispatch(
  name: string,
  inputs: Float64Array[],
  js: () => Float64Array
): Float64Array {
  const n = inputs[0].length;
  if (n >= WASM_SPECIAL_THRESHOLD && wasmPolicyAllows(name, n)) {
    const wasm = getWasm();
    if (wasm && isAsWasm(wasm)) {
      try {
        const out = withAsF64(wasm, inputs, (mod, headers) =>
          asReadReturnedF64(mod, (mod[name] as (...h: number[]) => number)(...headers))
        );
        if (out) return out;
      } catch {
        /* fall through to JS */
      }
    }
  }
  return js();
}

/** Dispatch RC(x, y) element-wise — AS managed → JS. */
export function carlsonRCDispatch(xs: Float64Array, ys: Float64Array): Float64Array {
  return multiArrayDispatch('carlson_rc_f64', [xs, ys], () => carlsonRCJS(xs, ys));
}

/** Dispatch RF(x, y, z) element-wise. */
export function carlsonRFDispatch(
  xs: Float64Array,
  ys: Float64Array,
  zs: Float64Array
): Float64Array {
  return multiArrayDispatch('carlson_rf_f64', [xs, ys, zs], () => carlsonRFJS(xs, ys, zs));
}

/** Dispatch RD(x, y, z) element-wise. */
export function carlsonRDDispatch(
  xs: Float64Array,
  ys: Float64Array,
  zs: Float64Array
): Float64Array {
  return multiArrayDispatch('carlson_rd_f64', [xs, ys, zs], () => carlsonRDJS(xs, ys, zs));
}

/** Dispatch RJ(x, y, z, p) element-wise. */
export function carlsonRJDispatch(
  xs: Float64Array,
  ys: Float64Array,
  zs: Float64Array,
  ps: Float64Array
): Float64Array {
  return multiArrayDispatch('carlson_rj_f64', [xs, ys, zs, ps], () => carlsonRJJS(xs, ys, zs, ps));
}

/** Dispatch F(φ, m) element-wise. */
export function ellipticFIncompleteDispatch(phis: Float64Array, ms: Float64Array): Float64Array {
  return multiArrayDispatch('elliptic_f_incomplete_f64', [phis, ms], () =>
    ellipticFIncompleteJS(phis, ms)
  );
}

/** Dispatch E(φ, m) (incomplete) element-wise. */
export function ellipticEIncompleteDispatch(phis: Float64Array, ms: Float64Array): Float64Array {
  return multiArrayDispatch('elliptic_e_incomplete_f64', [phis, ms], () =>
    ellipticEIncompleteJS(phis, ms)
  );
}

/** Dispatch Π(n, φ, m) element-wise. */
export function ellipticPiIncompleteDispatch(
  ns: Float64Array,
  phis: Float64Array,
  ms: Float64Array
): Float64Array {
  return multiArrayDispatch('elliptic_pi_incomplete_f64', [ns, phis, ms], () =>
    ellipticPiIncompleteJS(ns, phis, ms)
  );
}

/**
 * Test-only alias for Elliptic reset (uses same singleton).
 */
export function resetEllipticWasm(): void {
  wasmLoader.reset();
}

// ---------------------------------------------------------------------------
// Elliptic K / E — pure-JS fallbacks (Slice 5.3)
//
// K(m) via AGM: K = π / (2·agm(1, √(1−m)))
// E(m) via Carlson-Bulirsch AGM (same iteration, accumulates Σ 2^k·c_k²)
//
// Domain: m ∈ [0, 1).  K(1)=+∞, E(1)=1.  m<0 or m>1 → NaN.
// ---------------------------------------------------------------------------

/** JS fallback: K(m) applied element-wise (canonical `ellipticKScalar`). */
export function ellipticKJS(ms: Float64Array): Float64Array {
  const out = new Float64Array(ms.length);
  for (let i = 0; i < ms.length; i++) {
    out[i] = ellipticKScalar(ms[i]);
  }
  return out;
}

/** JS fallback: E(m) applied element-wise (canonical `ellipticECompleteScalar`). */
export function ellipticEJS(ms: Float64Array): Float64Array {
  const out = new Float64Array(ms.length);
  for (let i = 0; i < ms.length; i++) {
    out[i] = ellipticECompleteScalar(ms[i]);
  }
  return out;
}

/** Dispatch K(m) over an array — AS managed → JS. */
export const ellipticKDispatch = makeUnaryArrayDispatch({
  threshold: WASM_SPECIAL_THRESHOLD,
  name: 'elliptic_k_f64',
  js: ellipticKJS,
});

/** Dispatch E(m) over an array — AS managed → JS. */
export const ellipticEDispatch = makeUnaryArrayDispatch({
  threshold: WASM_SPECIAL_THRESHOLD,
  name: 'elliptic_e_f64',
  js: ellipticEJS,
});

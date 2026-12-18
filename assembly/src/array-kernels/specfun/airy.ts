// ---------------------------------------------------------------------------
// Airy scalars — power series + asymptotic expansion
//
// c_k coefficients: c_k = Γ(3k+1/2) / (54^k · k! · Γ(k+1/2))  (DLMF §9.7.1)
//
// Ai(0) = c1 ≈ 0.35502805388781724
// −Ai'(0) = c2 ≈ 0.25881940379280680
// ---------------------------------------------------------------------------

// Asymptotic-series coefficients u_k are generated in-loop by the recurrence
//   u_0 = 1,  u_k = u_{k-1} (6k-5)(6k-3)(6k-1) / ((2k-1) · 216 · k)
// (DLMF 9.7.2). The legacy hardcoded constants had wrong u_5/u_6; generation
// removes that error.
//
// AIRY_U_MAX caps the asymptotic sum at k = 12 so the AS kernel uses EXACTLY the
// same 13-term (u_0..u_12) truncation as airyUCoeffs in functions/src/wasm/special/airy.ts.
// Both also stop early on the first magnitude increase
// (optimal-truncation guard), so the two implementations agree to ≈1e-15 across
// the |x|>5 region. Without the cap, AS would run to k≈15 near x≈5 (its optimal
// truncation) and diverge ~1e-7 from the JS value it is meant to mirror.
export const AIRY_U_MAX: i32 = 12;

// Ai(0)
const AI0: f64 = 0.35502805388781723926;
// −Ai′(0)
const AI_PRIME0: f64 = 0.25881940379280679841;
// |x| threshold for switching from the convergent series to the asymptotic
// expansion. At 5.0 the series still resolves Ai/Bi to <~1e-9 (cancellation
// stays bounded), while beyond it the asymptotic series is accurate.
const XBIG: f64 = 5.0;

// Next u_k from u_{k-1} via DLMF 9.7.2.
// @inline
export function _airyU(uPrev: f64, k: i32): f64 {
  const kf: f64 = <f64>k;
  return (uPrev * (6.0 * kf - 5.0) * (6.0 * kf - 3.0) * (6.0 * kf - 1.0)) /
    ((2.0 * kf - 1.0) * 216.0 * kf);
}

// Large positive x. isAi: Ai(x) ~ e^{-ζ}/(2√π x^{1/4}) Σ (-1)^k u_k/ζ^k;
//                       Bi(x) ~ e^{ζ}/(√π x^{1/4}) Σ u_k/ζ^k.   (DLMF 9.7.5/9.7.7)
function _airyAsymptotePos(x: f64, isAi: bool): f64 {
  const xp: f64 = Math.pow(x, 0.25);
  const zeta: f64 = (2.0 / 3.0) * x * Math.sqrt(x);
  let u: f64 = 1.0;
  let zk: f64 = 1.0;
  let sum: f64 = 1.0;
  let prevMag: f64 = Infinity;
  for (let k: i32 = 1; k <= AIRY_U_MAX; k++) {
    u = _airyU(u, k);
    zk *= zeta;
    const t: f64 = u / zk;
    const mag: f64 = Math.abs(t);
    if (mag > prevMag) break; // optimal asymptotic truncation
    prevMag = mag;
    sum += isAi && (k & 1) == 1 ? -t : t;
  }
  const sp: f64 = Math.sqrt(Math.PI);
  return isAi ? (Math.exp(-zeta) * sum) / (2.0 * sp * xp) : (Math.exp(zeta) * sum) / (sp * xp);
}

// Large negative x (oscillatory). θ = ζ − π/4 with
//   P = Σ (-1)^j u_{2j}/ζ^{2j},  Q = Σ (-1)^j u_{2j+1}/ζ^{2j+1}:
//   Ai(-|x|) ~ (cosθ·P + sinθ·Q)/(√π |x|^{1/4})       (DLMF 9.7.9)
//   Bi(-|x|) ~ (−sinθ·P + cosθ·Q)/(√π |x|^{1/4}).      (DLMF 9.7.10)
function _airyAsymptoteNeg(x: f64, isAi: bool): f64 {
  const ax: f64 = Math.abs(x);
  const axp: f64 = Math.pow(ax, 0.25);
  const zeta: f64 = (2.0 / 3.0) * ax * Math.sqrt(ax);
  let u: f64 = 1.0;
  let zk: f64 = 1.0;
  let P: f64 = 1.0;
  let Q: f64 = 0.0;
  let prevMag: f64 = Infinity;
  for (let k: i32 = 1; k <= AIRY_U_MAX; k++) {
    u = _airyU(u, k);
    zk *= zeta;
    const t: f64 = u / zk;
    const mag: f64 = Math.abs(t);
    if (mag > prevMag) break;
    prevMag = mag;
    const m4: i32 = k & 3;
    const s: f64 = m4 == 1 || m4 == 0 ? 1.0 : -1.0; // (-1)^floor(k/2)
    if ((k & 1) == 1) Q += s * t;
    else P += s * t;
  }
  const theta: f64 = zeta - Math.PI / 4.0;
  const sp: f64 = Math.sqrt(Math.PI);
  return isAi
    ? (Math.cos(theta) * P + Math.sin(theta) * Q) / (sp * axp)
    : (-Math.sin(theta) * P + Math.cos(theta) * Q) / (sp * axp);
}

function _airySeries(x: f64, combine: i32): f64 {
  const x3: f64 = x * x * x;
  let f: f64 = 1.0;
  let g: f64 = x;
  let fTerm: f64 = 1.0;
  let gTerm: f64 = x;
  let factF: f64 = 1.0; // (3k)!
  let factG: f64 = 1.0; // (3k+1)!
  let prodF: f64 = 1.0; // Π(3j-2)
  let prodG: f64 = 1.0; // Π(3j-1)
  for (let k: i32 = 1; k <= 30; k++) {
    const kf: f64 = <f64>k;
    factF *= (3.0 * kf - 2.0) * (3.0 * kf - 1.0) * (3.0 * kf);
    factG *= (3.0 * kf - 1.0) * (3.0 * kf) * (3.0 * kf + 1.0);
    prodF *= 3.0 * kf - 2.0;
    prodG *= 3.0 * kf - 1.0;
    fTerm *= x3;
    gTerm *= x3;
    const df: f64 = fTerm * prodF / factF;
    const dg: f64 = gTerm * prodG / factG;
    f += df;
    g += dg;
    if (Math.abs(df) < Math.abs(f) * 1e-16 && Math.abs(dg) < Math.abs(g) * 1e-16) break;
  }
  if (combine == 0) {
    return AI0 * f - AI_PRIME0 * g;
  }
  return Math.sqrt(3.0) * (AI0 * f + AI_PRIME0 * g);
}

function _airyAiSeries(x: f64): f64 {
  return _airySeries(x, 0);
}

function _airyBiSeries(x: f64): f64 {
  return _airySeries(x, 1);
}

export function _airyAi(x: f64): f64 {
  if (x > XBIG) return _airyAsymptotePos(x, true);
  if (x < -XBIG) return _airyAsymptoteNeg(x, true);
  return _airyAiSeries(x);
}

export function _airyBi(x: f64): f64 {
  if (x > XBIG) return _airyAsymptotePos(x, false);
  if (x < -XBIG) return _airyAsymptoteNeg(x, false);
  return _airyBiSeries(x);
}

// ===========================================================================
// Array exports — Airy
// ===========================================================================

/** Apply Ai(x) element-wise. */
export function airy_ai_f64(xs: Float64Array): Float64Array {
  const out = new Float64Array(xs.length);
  for (let i: i32 = 0; i < xs.length; i++) out[i] = _airyAi(xs[i]);
  return out;
}

/** Apply Bi(x) element-wise. */
export function airy_bi_f64(xs: Float64Array): Float64Array {
  const out = new Float64Array(xs.length);
  for (let i: i32 = 0; i < xs.length; i++) out[i] = _airyBi(xs[i]);
  return out;
}

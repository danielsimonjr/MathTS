/**
 * Internal pure state-space and transfer-function analysis & interconnection
 * kernels shared by LTI model methods and standalone control functions.
 *
 * @packageDocumentation
 */

import { dlyap } from '../numeric/matrix-numerics/control-equations.js';
import type {
  ComplexPoint,
  DampResult,
  HinfNormResult,
  LtiNormType,
  NormalizedStateSpace,
} from './types.js';
import {
  addMat,
  blockDiagMat,
  cAbs,
  ctrlCAdd,
  ctrlCDiv,
  ctrlCMul,
  cloneMat,
  complexMaxSingularValue,
  eyeMat,
  frobeniusNorm,
  hcatMat,
  invertMatrix,
  matrixEigvals,
  matrixSingularValues,
  mulMat,
  polyEvalReal,
  scaleMat,
  solveComplexMatrixSystem,
  solveContinuousLyapunov,
  solveMatrixSystem,
  subMat,
  traceMat,
  transposeMat,
  trimPoly,
  vcatMat,
  zerosMat,
} from './linalg-helpers.js';
import { ssToTfSisoRaw } from './conversions.js';

// ---------------------------------------------------------------------------
// Controllability & Observability matrices
// ---------------------------------------------------------------------------

/** Compute controllability matrix `[B, A B, ..., A^(n-1) B]` (`n x (n*m)`). */
export function ctrbRaw(
  A: readonly (readonly number[])[],
  B: readonly (readonly number[])[]
): number[][] {
  const n = A.length;
  if (n === 0) return [];
  const m = B[0]?.length ?? 0;
  if (m === 0) return zerosMat(n, 0);
  const out = zerosMat(n, n * m);
  let block = cloneMat(B);
  for (let k = 0; k < n; k++) {
    for (let i = 0; i < n; i++) {
      for (let j = 0; j < m; j++) {
        out[i][k * m + j] = block[i][j];
      }
    }
    if (k + 1 < n) {
      block = mulMat(A, block);
    }
  }
  return out;
}

/** Compute observability matrix `[C; C A; ...; C A^(n-1)]` (`(n*p) x n`). */
export function obsvRaw(
  A: readonly (readonly number[])[],
  C: readonly (readonly number[])[]
): number[][] {
  const n = A.length;
  if (n === 0) return [];
  const p = C.length;
  if (p === 0) return [];
  const out = zerosMat(n * p, n);
  let block = cloneMat(C);
  for (let k = 0; k < n; k++) {
    for (let i = 0; i < p; i++) {
      for (let j = 0; j < n; j++) {
        out[k * p + i][j] = block[i][j];
      }
    }
    if (k + 1 < n) {
      block = mulMat(block, A);
    }
  }
  return out;
}

// ---------------------------------------------------------------------------
// Damping & DC gain
// ---------------------------------------------------------------------------

interface DampRow {
  pole: ComplexPoint;
  wn: number;
  zeta: number;
  tau: number;
}

/** Compute natural frequency, damping ratio, and time constants from poles. */
export function dampRaw(poles: readonly ComplexPoint[], dt = 0): DampResult {
  const rows: DampRow[] = poles.map((pole) => {
    if (dt === 0) {
      const wn = cAbs(pole);
      if (wn === 0) {
        return { pole, wn: 0, zeta: -1, tau: Number.POSITIVE_INFINITY };
      }
      const zetaRaw = -pole.re / wn;
      const zeta = zetaRaw === 0 ? 0 : zetaRaw;
      const tau = pole.re === 0 ? Number.POSITIVE_INFINITY : -1 / pole.re;
      return { pole, wn, zeta, tau };
    }
    const r = cAbs(pole);
    if (r === 0) {
      return { pole, wn: Number.POSITIVE_INFINITY, zeta: 1, tau: 0 };
    }
    if (Math.abs(pole.re - 1) < 1e-15 && Math.abs(pole.im) < 1e-15) {
      return { pole, wn: 0, zeta: -1, tau: Number.POSITIVE_INFINITY };
    }
    const sRe = Math.log(r) / dt;
    const sIm = Math.atan2(pole.im, pole.re) / dt;
    const wn = Math.hypot(sRe, sIm);
    if (wn === 0) {
      return { pole, wn: 0, zeta: -1, tau: Number.POSITIVE_INFINITY };
    }
    const zetaRaw = -sRe / wn;
    const zeta = zetaRaw === 0 ? 0 : zetaRaw;
    const tau = sRe === 0 ? Number.POSITIVE_INFINITY : -1 / sRe;
    return { pole, wn, zeta, tau };
  });

  rows.sort((a, b) => {
    if (a.wn !== b.wn) return a.wn - b.wn;
    if (Math.abs(a.zeta - b.zeta) > 1e-12) return a.zeta - b.zeta;
    if (Math.abs(a.pole.re - b.pole.re) > 1e-12) return a.pole.re - b.pole.re;
    return a.pole.im - b.pole.im;
  });

  return {
    poles: rows.map((r) => ({ re: r.pole.re, im: r.pole.im })),
    wn: rows.map((r) => r.wn),
    zeta: rows.map((r) => r.zeta),
    timeConstant: rows.map((r) => r.tau),
  };
}

/** Synthetic division of polynomial `p` by `(x - r)`. */
function deflateAtRoot(p: readonly number[], r: number): number[] {
  const out = new Array<number>(p.length - 1);
  let acc = p[0];
  out[0] = acc;
  for (let i = 1; i < p.length - 1; i++) {
    acc = acc * r + p[i];
    out[i] = acc;
  }
  return trimPoly(out);
}

/** DC gain of a SISO transfer function `num / den` (`H(0)` continuous, `H(1)` discrete). */
export function dcgainTfSisoRaw(
  numIn: readonly number[],
  denIn: readonly number[],
  dt = 0
): number {
  let num = trimPoly(numIn);
  let den = trimPoly(denIn);
  if (num.length === 1 && num[0] === 0) return 0;

  if (dt === 0) {
    // Cancel common factors of s (trailing zeros).
    while (
      num.length > 1 &&
      den.length > 1 &&
      num[num.length - 1] === 0 &&
      den[den.length - 1] === 0
    ) {
      num = num.slice(0, -1);
      den = den.slice(0, -1);
    }
    const n0 = num[num.length - 1];
    const d0 = den[den.length - 1];
    if (d0 !== 0) return n0 / d0;
    // Find lowest-order nonzero denominator term for sign of limit as s -> 0+.
    let idx = den.length - 1;
    while (idx > 0 && den[idx] === 0) idx--;
    const sign = Math.sign(n0) * Math.sign(den[idx]);
    return sign >= 0 ? Number.POSITIVE_INFINITY : Number.NEGATIVE_INFINITY;
  }

  // Discrete: evaluate at z = 1, cancelling common (z - 1) factors.
  const scale = Math.max(1, ...num.map((v) => Math.abs(v)), ...den.map((v) => Math.abs(v)));
  while (
    num.length > 1 &&
    den.length > 1 &&
    Math.abs(polyEvalReal(num, 1)) <= 1e-12 * scale &&
    Math.abs(polyEvalReal(den, 1)) <= 1e-12 * scale
  ) {
    num = deflateAtRoot(num, 1);
    den = deflateAtRoot(den, 1);
  }
  const n1 = polyEvalReal(num, 1);
  const d1 = polyEvalReal(den, 1);
  if (Math.abs(d1) > 1e-13 * scale) return n1 / d1;
  if (Math.abs(n1) <= 1e-13 * scale) return 0;
  // Sign of limit as z -> 1+ from first nonzero derivative of den at z = 1.
  let cur = den;
  let dSign = 1;
  while (cur.length > 1) {
    cur = deflateAtRoot(cur, 1);
    const val = polyEvalReal(cur, 1);
    if (Math.abs(val) > 1e-13 * scale) {
      dSign = Math.sign(val);
      break;
    }
  }
  return Math.sign(n1) * dSign >= 0 ? Number.POSITIVE_INFINITY : Number.NEGATIVE_INFINITY;
}

/** DC gain matrix (`p x m`) of a state-space model. */
export function dcgainSsRaw(sys: NormalizedStateSpace, dt = 0): number[][] {
  const n = sys.A.length;
  const p = sys.D.length;
  const m = p > 0 ? sys.D[0].length : 0;
  if (n === 0) return cloneMat(sys.D);
  const op = dt === 0 ? sys.A : subMat(eyeMat(n), sys.A);
  try {
    const sol = solveMatrixSystem(op, sys.B, 'dcgain');
    const cSol = mulMat(sys.C, sol, m);
    return dt === 0 ? subMat(sys.D, cSol) : addMat(sys.D, cSol);
  } catch {
    // Singular A (continuous integrator) or singular (I - A) (discrete integrator): evaluate per channel.
    const out = zerosMat(p, m);
    for (let i = 0; i < p; i++) {
      for (let j = 0; j < m; j++) {
        const tfCell = ssToTfSisoRaw(sys.A, sys.B, sys.C, sys.D, j, i);
        out[i][j] = dcgainTfSisoRaw(tfCell.num, tfCell.den, dt);
      }
    }
    return out;
  }
}

// ---------------------------------------------------------------------------
// Frequency response matrix G(s) = C (s I - A)^{-1} B + D
// ---------------------------------------------------------------------------

/** Evaluate state-space transfer matrix `G(s) = C (s I - A)^{-1} B + D` at complex `s`. */
export function evalfrSsRaw(sys: NormalizedStateSpace, s: ComplexPoint): ComplexPoint[][] {
  const n = sys.A.length;
  const p = sys.D.length;
  const m = p > 0 ? sys.D[0].length : 0;
  if (n === 0) {
    return sys.D.map((row) => row.map((v) => ({ re: v, im: 0 })));
  }
  const sIminusA: ComplexPoint[][] = Array.from({ length: n }, (_, i) =>
    Array.from({ length: n }, (_, j) => ({
      re: (i === j ? s.re : 0) - sys.A[i][j],
      im: i === j ? s.im : 0,
    }))
  );
  const Bc: ComplexPoint[][] = sys.B.map((row) => row.map((v) => ({ re: v, im: 0 })));
  const X = solveComplexMatrixSystem(sIminusA, Bc, 'evalfr');
  const out: ComplexPoint[][] = Array.from({ length: p }, (_, i) =>
    Array.from({ length: m }, (_, j) => {
      let acc: ComplexPoint = { re: sys.D[i][j], im: 0 };
      for (let k = 0; k < n; k++) {
        const cik = sys.C[i][k];
        if (cik === 0) continue;
        acc = ctrlCAdd(acc, { re: cik * X[k][j].re, im: cik * X[k][j].im });
      }
      return acc;
    })
  );
  return out;
}

// ---------------------------------------------------------------------------
// H2 and H-infinity norms
// ---------------------------------------------------------------------------

/** Compute the H2 norm of a continuous or discrete state-space system. */
export function h2NormRaw(sys: NormalizedStateSpace, dt = 0): number {
  const n = sys.A.length;
  const poles = matrixEigvals(sys.A);

  if (dt === 0) {
    for (const p of poles) {
      if (p.re >= -1e-12) return Number.POSITIVE_INFINITY;
    }
    if (frobeniusNorm(sys.D) > 1e-14) {
      return Number.POSITIVE_INFINITY;
    }
    if (n === 0) return 0;
    const BBt = mulMat(sys.B, transposeMat(sys.B, sys.D[0]?.length ?? 0));
    const P = solveContinuousLyapunov(sys.A, BBt);
    const val = traceMat(mulMat(mulMat(sys.C, P), transposeMat(sys.C, n)));
    return Math.sqrt(Math.max(0, val));
  }

  for (const p of poles) {
    if (cAbs(p) >= 1 - 1e-12) return Number.POSITIVE_INFINITY;
  }
  const DDt = mulMat(sys.D, transposeMat(sys.D, sys.D[0]?.length ?? 0));
  if (n === 0) {
    return Math.sqrt(Math.max(0, traceMat(DDt)));
  }
  const BBt = mulMat(sys.B, transposeMat(sys.B, sys.D[0]?.length ?? 0));
  const P = dlyap(sys.A, BBt) as number[][];
  const CPCt = mulMat(mulMat(sys.C, P), transposeMat(sys.C, n));
  return Math.sqrt(Math.max(0, traceMat(addMat(CPCt, DDt))));
}

/** Continuous-time H-infinity norm via Bruinsma-Steinbuch (1990) Hamiltonian iteration. */
function hinfNormContinuousRaw(sys: NormalizedStateSpace, tol: number): HinfNormResult {
  const n = sys.A.length;
  const p = sys.D.length;
  const m = p > 0 ? sys.D[0].length : 0;
  const poles = matrixEigvals(sys.A);
  for (const pole of poles) {
    if (pole.re >= -1e-12) {
      return { norm: Number.POSITIVE_INFINITY, frequency: Number.NaN };
    }
  }
  const dNorm = matrixSingularValues(sys.D)[0] ?? 0;
  if (n === 0) {
    return { norm: dNorm, frequency: 0 };
  }

  const evalGain = (w: number): number => {
    try {
      const H = evalfrSsRaw(sys, { re: 0, im: w });
      return complexMaxSingularValue(H);
    } catch {
      return Number.POSITIVE_INFINITY;
    }
  };

  // Build candidate frequency set from poles and log-spaced sweep.
  const candSet = new Set<number>([0]);
  let minPos = Number.POSITIVE_INFINITY;
  let maxPos = 0;
  for (const pole of poles) {
    const mag = cAbs(pole);
    if (mag > 0) {
      candSet.add(mag);
      candSet.add(0.5 * mag);
      candSet.add(2 * mag);
      minPos = Math.min(minPos, mag);
      maxPos = Math.max(maxPos, mag);
    }
    if (Math.abs(pole.im) > 0) {
      candSet.add(Math.abs(pole.im));
      minPos = Math.min(minPos, Math.abs(pole.im));
      maxPos = Math.max(maxPos, Math.abs(pole.im));
    }
  }
  const loExp = Number.isFinite(minPos) && minPos > 0 ? Math.floor(Math.log10(minPos)) - 2 : -2;
  const hiExp = maxPos > 0 ? Math.ceil(Math.log10(maxPos)) + 2 : 2;
  const gridN = 80;
  for (let i = 0; i < gridN; i++) {
    const e = loExp + ((hiExp - loExp) * i) / (gridN - 1);
    candSet.add(Math.pow(10, e));
  }

  let gammaLb = dNorm;
  let wPeak = dNorm > 0 ? Number.POSITIVE_INFINITY : 0;
  for (const w of candSet) {
    const g = evalGain(w);
    if (g > gammaLb) {
      gammaLb = g;
      wPeak = w;
    }
  }
  if (gammaLb === 0) {
    return { norm: 0, frequency: 0 };
  }

  const Bt = transposeMat(sys.B, m);
  const Ct = transposeMat(sys.C, n);
  const Dt = transposeMat(sys.D, m);
  const DtD = mulMat(Dt, sys.D, m);
  const DDt = mulMat(sys.D, Dt, p);
  const DtC = mulMat(Dt, sys.C, n);

  const refineLocal = (aIn: number, bIn: number): { w: number; g: number } => {
    let a = aIn;
    let b = bIn;
    const phi = (Math.sqrt(5) - 1) / 2;
    let c = b - phi * (b - a);
    let d = a + phi * (b - a);
    let fc = evalGain(c);
    let fd = evalGain(d);
    for (let k = 0; k < 35; k++) {
      if (fc < fd) {
        a = c;
        c = d;
        fc = fd;
        d = a + phi * (b - a);
        fd = evalGain(d);
      } else {
        b = d;
        d = c;
        fd = fc;
        c = b - phi * (b - a);
        fc = evalGain(c);
      }
      if (b - a <= 1e-12 * Math.max(1, a + b)) break;
    }
    const mid = 0.5 * (a + b);
    const fm = evalGain(mid);
    if (fc >= fd && fc >= fm) return { w: c, g: fc };
    if (fd >= fm) return { w: d, g: fd };
    return { w: mid, g: fm };
  };

  for (let iter = 0; iter < 50; iter++) {
    const gamma = Math.max(gammaLb * (1 + tol), dNorm * (1 + 1e-9));
    const g2 = gamma * gamma;
    const R = subMat(scaleMat(eyeMat(m), g2), DtD);
    const S = subMat(scaleMat(eyeMat(p), g2), DDt);
    let Rinv: number[][];
    let Sinv: number[][];
    try {
      Rinv = invertMatrix(R, 'hinfNorm');
      Sinv = invertMatrix(S, 'hinfNorm');
    } catch {
      break;
    }

    const BRinv = mulMat(sys.B, Rinv, m);
    const H11 = addMat(sys.A, mulMat(BRinv, DtC, n));
    const H12 = mulMat(BRinv, Bt, n);
    const H21 = scaleMat(mulMat(mulMat(Ct, Sinv, p), sys.C, n), -g2);
    const H22 = scaleMat(transposeMat(H11, n), -1);

    const H = vcatMat(hcatMat(H11, H12), hcatMat(H21, H22));
    const eigs = matrixEigvals(H);
    const imagFreqs: number[] = [];
    for (const ev of eigs) {
      if (ev.im > 0 && Math.abs(ev.re) <= 1e-6 * Math.max(1, ev.im)) {
        imagFreqs.push(ev.im);
      }
    }
    if (imagFreqs.length === 0) {
      break;
    }
    imagFreqs.sort((a, b) => a - b);

    // Deduplicate nearly identical crossing frequencies.
    const uniqueFreqs: number[] = [];
    for (const w of imagFreqs) {
      if (
        uniqueFreqs.length === 0 ||
        Math.abs(w - uniqueFreqs[uniqueFreqs.length - 1]) > 1e-9 * Math.max(1, w)
      ) {
        uniqueFreqs.push(w);
      }
    }

    let bestG = gammaLb;
    let bestW = wPeak;
    const intervals: [number, number][] = [];
    if (uniqueFreqs.length === 1) {
      intervals.push([0, uniqueFreqs[0]]);
      intervals.push([uniqueFreqs[0], uniqueFreqs[0] * 2]);
    } else {
      for (let k = 0; k + 1 < uniqueFreqs.length; k++) {
        intervals.push([uniqueFreqs[k], uniqueFreqs[k + 1]]);
      }
      if (uniqueFreqs[0] > 0) intervals.push([0, uniqueFreqs[0]]);
    }

    for (const [lo, hi] of intervals) {
      const mid = 0.5 * (lo + hi);
      const gm = evalGain(mid);
      if (gm > bestG) {
        bestG = gm;
        bestW = mid;
      }
      const ref = refineLocal(lo, hi);
      if (ref.g > bestG) {
        bestG = ref.g;
        bestW = ref.w;
      }
    }

    if (bestG <= gammaLb * (1 + 1e-13)) {
      gammaLb = bestG;
      wPeak = bestW;
      break;
    }
    gammaLb = bestG;
    wPeak = bestW;
  }

  return { norm: gammaLb, frequency: wPeak };
}

/** Compute the H-infinity norm and peak frequency (`rad/s`) of a continuous or discrete state-space model. */
export function hinfNormRaw(sys: NormalizedStateSpace, dt = 0, tol = 1e-9): HinfNormResult {
  if (!(tol > 0 && Number.isFinite(tol))) {
    throw new RangeError(`hinfNorm: tolerance must be a finite positive number, got ${tol}`);
  }
  if (dt === 0) {
    return hinfNormContinuousRaw(sys, tol);
  }
  const poles = matrixEigvals(sys.A);
  for (const pole of poles) {
    if (cAbs(pole) >= 1 - 1e-12) {
      return { norm: Number.POSITIVE_INFINITY, frequency: Number.NaN };
    }
  }
  const n = sys.A.length;
  if (n === 0) {
    return { norm: matrixSingularValues(sys.D)[0] ?? 0, frequency: 0 };
  }
  // Exact Cayley / inverse bilinear map z = (1 + s) / (1 - s) preserves H-infinity norm identically.
  const M = invertMatrix(addMat(eyeMat(n), sys.A), 'hinfNorm');
  const Ac = mulMat(subMat(sys.A, eyeMat(n)), M, n);
  const s2 = Math.SQRT2;
  const Bc = scaleMat(mulMat(M, sys.B, sys.D[0]?.length ?? 0), s2);
  const Cc = scaleMat(mulMat(sys.C, M, n), s2);
  const Dc = subMat(sys.D, mulMat(mulMat(sys.C, M, n), sys.B, sys.D[0]?.length ?? 0));
  const contRes = hinfNormContinuousRaw({ A: Ac, B: Bc, C: Cc, D: Dc }, tol);
  const theta = Number.isFinite(contRes.frequency) ? 2 * Math.atan(contRes.frequency) : Math.PI;
  return {
    norm: contRes.norm,
    frequency: theta / dt,
  };
}

/** Dispatch `ltiNorm` for `p = 2` or `p = Infinity`. */
export function ltiNormRaw(
  sys: NormalizedStateSpace,
  dt = 0,
  p: LtiNormType = 2,
  tol = 1e-9
): number {
  if (p === 2 || p === 'H2') return h2NormRaw(sys, dt);
  if (p === Number.POSITIVE_INFINITY || p === 'inf' || p === 'Inf' || p === 'Hinf') {
    return hinfNormRaw(sys, dt, tol).norm;
  }
  throw new RangeError(`ltiNorm: unsupported norm type '${String(p)}' (expected 2 or Infinity)`);
}

// ---------------------------------------------------------------------------
// State-space block interconnections (series, parallel, feedback)
// ---------------------------------------------------------------------------

/** Series interconnection `sys2 * sys1` in state space (full or indexed partial). */
export function seriesSsRaw(
  s1: NormalizedStateSpace,
  s2: NormalizedStateSpace,
  outputs1?: readonly number[],
  inputs2?: readonly number[]
): NormalizedStateSpace {
  const n1 = s1.A.length;
  const n2 = s2.A.length;
  const p1 = s1.D.length;
  const m1 = p1 > 0 ? s1.D[0].length : 0;
  const p2 = s2.D.length;
  const m2 = p2 > 0 ? s2.D[0].length : 0;

  let C1sel: number[][];
  let D1sel: number[][];
  let B2sel: number[][];
  let D2sel: number[][];

  if (outputs1 === undefined && inputs2 === undefined) {
    if (p1 !== m2) {
      throw new RangeError(`seriesConnect: sys1 outputs (${p1}) must equal sys2 inputs (${m2})`);
    }
    C1sel = s1.C;
    D1sel = s1.D;
    B2sel = s2.B;
    D2sel = s2.D;
  } else {
    if (!outputs1 || !inputs2 || outputs1.length !== inputs2.length) {
      throw new RangeError('seriesConnect: outputs1 and inputs2 must have equal length');
    }
    for (const o of outputs1) {
      if (!Number.isInteger(o) || o < 0 || o >= p1) {
        throw new RangeError(`seriesConnect: output index ${o} out of range [0, ${p1 - 1}]`);
      }
    }
    for (const inp of inputs2) {
      if (!Number.isInteger(inp) || inp < 0 || inp >= m2) {
        throw new RangeError(`seriesConnect: input index ${inp} out of range [0, ${m2 - 1}]`);
      }
    }
    C1sel = outputs1.map((o) => (n1 > 0 ? s1.C[o].slice() : []));
    D1sel = outputs1.map((o) => s1.D[o].slice());
    B2sel = s2.B.map((row) => inputs2.map((inp) => row[inp]));
    D2sel = s2.D.map((row) => inputs2.map((inp) => row[inp]));
  }

  const A11 = cloneMat(s1.A);
  const A12 = zerosMat(n1, n2);
  const A21 = mulMat(B2sel, C1sel, n1);
  const A22 = cloneMat(s2.A);
  const A =
    n1 + n2 === 0
      ? []
      : n1 === 0
        ? A22
        : n2 === 0
          ? A11
          : vcatMat(hcatMat(A11, A12), hcatMat(A21, A22));

  const B2D1 = mulMat(B2sel, D1sel, m1);
  const B = n1 + n2 === 0 ? [] : n1 === 0 ? B2D1 : n2 === 0 ? cloneMat(s1.B) : vcatMat(s1.B, B2D1);

  const D2C1 = mulMat(D2sel, C1sel, n1);
  const C =
    n1 + n2 === 0
      ? zerosMat(p2, 0)
      : n1 === 0
        ? cloneMat(s2.C)
        : n2 === 0
          ? D2C1
          : hcatMat(D2C1, s2.C);

  const D = mulMat(D2sel, D1sel, m1);
  return { A, B, C, D };
}

/** Parallel interconnection `sys1 + sys2` in state space (full addition). */
export function parallelSsRaw(
  s1: NormalizedStateSpace,
  s2: NormalizedStateSpace
): NormalizedStateSpace {
  const n1 = s1.A.length;
  const n2 = s2.A.length;
  const p1 = s1.D.length;
  const m1 = p1 > 0 ? s1.D[0].length : 0;
  const p2 = s2.D.length;
  const m2 = p2 > 0 ? s2.D[0].length : 0;
  if (p1 !== p2 || m1 !== m2) {
    throw new RangeError(
      `parallel: systems must have identical I/O dimensions (got ${p1}x${m1} and ${p2}x${m2})`
    );
  }
  const A =
    n1 + n2 === 0
      ? []
      : n1 === 0
        ? cloneMat(s2.A)
        : n2 === 0
          ? cloneMat(s1.A)
          : blockDiagMat(s1.A, s2.A);
  const B =
    n1 + n2 === 0
      ? []
      : n1 === 0
        ? cloneMat(s2.B)
        : n2 === 0
          ? cloneMat(s1.B)
          : vcatMat(s1.B, s2.B);
  const C =
    n1 + n2 === 0
      ? zerosMat(p1, 0)
      : n1 === 0
        ? cloneMat(s2.C)
        : n2 === 0
          ? cloneMat(s1.C)
          : hcatMat(s1.C, s2.C);
  const D = addMat(s1.D, s2.D);
  return { A, B, C, D };
}

/** Feedback interconnection of `sys1` (forward) and `sys2` (feedback) with sign `-1` or `+1`. */
export function feedbackSsRaw(
  s1: NormalizedStateSpace,
  s2: NormalizedStateSpace,
  sign: 1 | -1 = -1
): NormalizedStateSpace {
  const n1 = s1.A.length;
  const n2 = s2.A.length;
  const p1 = s1.D.length;
  const m1 = p1 > 0 ? s1.D[0].length : 0;
  const p2 = s2.D.length;
  const m2 = p2 > 0 ? s2.D[0].length : 0;
  if (p1 !== m2 || m1 !== p2) {
    throw new RangeError(
      `feedback: incompatible dimensions (forward ${p1}x${m1}, feedback ${p2}x${m2})`
    );
  }

  // (I - sign * D2 * D1) u1 = sign * D2 * C1 * x1 + sign * C2 * x2 + r
  const D2D1 = mulMat(s2.D, s1.D, m1);
  const loopMat = subMat(eyeMat(m1), scaleMat(D2D1, sign));
  let M: number[][];
  try {
    M = invertMatrix(loopMat, 'feedback');
  } catch {
    throw new RangeError(
      'feedback: algebraic loop is singular (I - sign * D2 * D1 is not invertible)'
    );
  }

  const sM = scaleMat(M, sign);
  const D2C1 = n1 > 0 ? mulMat(s2.D, s1.C, n1) : zerosMat(m1, 0);
  const D1M = mulMat(s1.D, M, m1);

  const A11 = n1 > 0 ? addMat(s1.A, mulMat(mulMat(s1.B, sM, m1), D2C1, n1)) : [];
  const A12 = n1 > 0 && n2 > 0 ? mulMat(mulMat(s1.B, sM, m1), s2.C, n2) : zerosMat(n1, n2);
  const B2D1M = n2 > 0 ? mulMat(s2.B, D1M, m1) : [];
  const A21 =
    n2 > 0 && n1 > 0
      ? addMat(mulMat(s2.B, s1.C, n1), scaleMat(mulMat(B2D1M, D2C1, n1), sign))
      : zerosMat(n2, n1);
  const A22 = n2 > 0 ? addMat(s2.A, scaleMat(mulMat(B2D1M, s2.C, n2), sign)) : [];

  const A =
    n1 + n2 === 0
      ? []
      : n1 === 0
        ? A22
        : n2 === 0
          ? A11
          : vcatMat(hcatMat(A11, A12), hcatMat(A21, A22));

  const B1 = n1 > 0 ? mulMat(s1.B, M, m1) : [];
  const B2 = n2 > 0 ? B2D1M : [];
  const B = n1 + n2 === 0 ? [] : n1 === 0 ? B2 : n2 === 0 ? B1 : vcatMat(B1, B2);

  const C1 = n1 > 0 ? addMat(s1.C, scaleMat(mulMat(D1M, D2C1, n1), sign)) : zerosMat(p1, 0);
  const C2 = n2 > 0 ? scaleMat(mulMat(D1M, s2.C, n2), sign) : zerosMat(p1, 0);
  const C = n1 + n2 === 0 ? zerosMat(p1, 0) : n1 === 0 ? C2 : n2 === 0 ? C1 : hcatMat(C1, C2);

  return { A, B, C, D: D1M };
}

/** Evaluate complex scalar rational function `num(s) / den(s)`. */
export function evalRationalComplex(
  num: readonly number[],
  den: readonly number[],
  s: ComplexPoint
): ComplexPoint {
  let nr = 0;
  let ni = 0;
  for (let i = 0; i < num.length; i++) {
    const tr = nr * s.re - ni * s.im + num[i];
    ni = nr * s.im + ni * s.re;
    nr = tr;
  }
  let dr = 0;
  let di = 0;
  for (let i = 0; i < den.length; i++) {
    const tr = dr * s.re - di * s.im + den[i];
    di = dr * s.im + di * s.re;
    dr = tr;
  }
  return ctrlCDiv({ re: nr, im: ni }, { re: dr, im: di });
}

/** Evaluate complex scalar ZPK rational function `k * prod(s - z) / prod(s - p)`. */
export function evalZpkComplex(
  zeros: readonly ComplexPoint[],
  poles: readonly ComplexPoint[],
  gain: number,
  s: ComplexPoint
): ComplexPoint {
  let num: ComplexPoint = { re: gain, im: 0 };
  for (const z of zeros) {
    num = ctrlCMul(num, { re: s.re - z.re, im: s.im - z.im });
  }
  let den: ComplexPoint = { re: 1, im: 0 };
  for (const p of poles) {
    den = ctrlCMul(den, { re: s.re - p.re, im: s.im - p.im });
  }
  return ctrlCDiv(num, den);
}

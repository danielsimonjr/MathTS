/**
 * Extremal frequency-domain measures: peak gain, passivity indices, transmission
 * zeros and spectral factorization.
 *
 * @packageDocumentation
 */

import { notSquareError } from '@danielsimonjr/mathts-core/internal';
import {
  addMat,
  blockDiagMat,
  cAbs,
  ctrlCAdd,
  ctrlCMul,
  eyeMat,
  hcatMat,
  invertMatrix,
  matrixEigvals,
  matrixSingularValues,
  mulMat,
  negMat,
  scaleMat,
  solveComplexMatrixSystem,
  subMat,
  symmetrizeMat,
  toFiniteMatrix,
  transposeMat,
  vcatMat,
  zerosMat,
} from '../linalg-helpers.js';
import { evalfrSsRaw } from '../kernels-analysis.js';
import { abcdNormalize } from '../conversions.js';
import { type LtiModelInput, StateSpaceModel, toLtiModel, withSeparableDelays } from '../models.js';
import type { ComplexPoint, ControlMatrixInput, NormalizedStateSpace } from '../types.js';
import {
  isStableMatrix,
  solveGeneralizedCare,
  solveGeneralizedDare,
} from '../system-kernels/equations.js';
import { toDesignModel, toStateSpaceModel } from '../system-kernels/model-access.js';
import { descriptorZeros, invariantZeros } from '../system-kernels/structure.js';
import { DescriptorStateSpaceModel, descriptorStateSpace } from '../model-data/descriptor.js';
import { stablePart } from '../state-realizations/gramians.js';
import { minimalRealization } from '../state-realizations/reduction.js';
import { toWeightMatrix, type WeightMatrixInput } from '../design.js';
import { complexSingularValues } from './response-curves.js';

/** Result of {@link getPeakGain}. */
export interface PeakGainResult {
  /** Peak of the largest singular value of the frequency response. */
  gpeak: number;
  /** Frequency of the peak in rad/s (`Infinity` when the peak is the high-frequency gain). */
  fpeak: number;
}

/** Index computed by {@link getPassiveIndex}. */
export type PassivityIndexType = 'relative' | 'input' | 'output' | 'io';

/** Result of {@link getPassiveIndex}. */
export interface PassivityIndexResult {
  /** Passivity index. */
  index: number;
  /** Frequency in rad/s where the index is attained. */
  frequency: number;
}

/** Result of {@link tzero}. */
export interface TransmissionZerosResult {
  /** Finite invariant zeros. */
  z: ComplexPoint[];
  /** Normal rank of the transfer matrix. */
  nrank: number;
}

/** Result of {@link spectralfact}. */
export interface SpectralFactorResult {
  /** Stable, minimum-phase factor with unit high-frequency gain. */
  G: StateSpaceModel;
  /** Symmetric gain. */
  S: number[][];
}

/** Map a discrete realization to continuous time by `z = (1 + s)/(1 - s)`, which preserves boundary values. */
function toHalfPlane(sys: NormalizedStateSpace, dt: number, name: string): NormalizedStateSpace {
  const n = sys.A.length;
  if (dt === 0 || n === 0) return sys;
  let inv: number[][];
  try {
    inv = invertMatrix(addMat(sys.A, eyeMat(n)), name);
  } catch {
    throw new RangeError(`${name}: poles at z = -1 are not supported`);
  }
  const CI = mulMat(sys.C, inv);
  return {
    A: mulMat(inv, subMat(sys.A, eyeMat(n))),
    B: scaleMat(mulMat(inv, sys.B), 2),
    C: CI,
    D: subMat(sys.D, mulMat(CI, sys.B)),
  };
}

const toHalfPlaneFrequency = (w: number, dt: number): number =>
  dt === 0 ? w : Math.tan(Math.min((w * dt) / 2, Math.PI / 2 - 1e-15));
const fromHalfPlaneFrequency = (v: number, dt: number): number =>
  dt === 0 ? v : (2 / dt) * Math.atan(v);

/** Nonnegative imaginary parts of the eigenvalues that lie on the imaginary axis. */
function axisFrequencies(ev: readonly ComplexPoint[]): number[] {
  const scale = ev.reduce((m, z) => Math.max(m, cAbs(z)), 0);
  const tol = (z: ComplexPoint): number => 1e-7 * cAbs(z) + 1e-12 * scale;
  return ev
    .filter((z) => z.im >= 0 && Math.abs(z.re) <= tol(z))
    .map((z) => z.im)
    .sort((a, b) => a - b);
}

/** Starting frequencies: zero, the band ends, and a neighbourhood of every pole. */
function candidateFrequencies(A: number[][], lo: number, hi: number): number[] {
  const out = new Set<number>([lo, Number.isFinite(hi) ? hi : 0]);
  let scale = 1;
  for (const z of matrixEigvals(A)) {
    const r = cAbs(z);
    scale = Math.max(scale, r);
    const damped = Math.sqrt(Math.max(0, z.im * z.im - z.re * z.re));
    for (const f of [Math.abs(z.im), damped, r]) out.add(f);
  }
  for (let k = -3; k <= 3; k++) out.add(scale * 10 ** k);
  return [...out].filter((f) => f >= lo && f <= hi);
}

/**
 * Maximize `f` over the frequencies `[lo, hi]` by the level-set method: `crossings(level)`
 * returns every frequency where `f` equals the level, and `f` is sampled at the midpoints
 * of the intervals between them.
 */
function levelSetMaximum(
  f: (w: number) => number,
  crossings: (level: number) => number[],
  start: readonly number[],
  lo: number,
  hi: number,
  tol: number,
  limit: number
): { value: number; at: number } {
  let value = limit;
  let at = Number.POSITIVE_INFINITY;
  const visit = (w: number): void => {
    const v = f(w);
    if (v > value) {
      value = v;
      at = w;
    }
  };
  for (const w of start) visit(w);
  for (let k = 0; k < 60 && Number.isFinite(value); k++) {
    const level = value + tol * Math.max(Math.abs(value), 1e-12);
    const cuts = crossings(level).filter((w) => w > lo && w < hi);
    if (cuts.length === 0) break;
    const before = value;
    const pts = [lo, ...cuts, Number.isFinite(hi) ? hi : 2 * cuts[cuts.length - 1] + 1];
    for (let i = 0; i + 1 < pts.length; i++) visit((pts[i] + pts[i + 1]) / 2);
    if (!(value > before)) break;
  }
  return { value, at };
}

/** Peak gain of a realization over `[lo, hi]` rad/s; poles on the boundary give `Infinity`. */
export function peakGain(
  sys: NormalizedStateSpace,
  dt: number,
  lo: number,
  hi: number,
  tol: number,
  name: string
): PeakGainResult {
  const c = toHalfPlane(sys, dt, name);
  const n = c.A.length;
  const vlo = toHalfPlaneFrequency(lo, dt);
  const full = hi === Number.POSITIVE_INFINITY || (dt > 0 && hi * dt >= Math.PI * (1 - 1e-12));
  const vhi = full ? Number.POSITIVE_INFINITY : toHalfPlaneFrequency(hi, dt);
  const top = c.D.length > 0 && c.D[0].length > 0 ? (matrixSingularValues(c.D)[0] ?? 0) : 0;
  const infinityFrequency = dt === 0 ? Number.POSITIVE_INFINITY : Math.PI / dt;
  if (n === 0) return { gpeak: top, fpeak: lo };
  const onAxis = axisFrequencies(matrixEigvals(c.A)).filter((w) => w >= vlo && w <= vhi);
  if (onAxis.length > 0) {
    return { gpeak: Number.POSITIVE_INFINITY, fpeak: fromHalfPlaneFrequency(onAxis[0], dt) };
  }
  const gain = (w: number): number => complexSingularValues(evalfrSsRaw(c, { re: 0, im: w }))[0];
  const Bt = transposeMat(c.B);
  const Ct = transposeMat(c.C);
  const Dt = transposeMat(c.D);
  const crossings = (g: number): number[] => {
    if (!(g > 0)) return [];
    const Ri = invertMatrix(subMat(scaleMat(eyeMat(Dt.length), g * g), mulMat(Dt, c.D)), name);
    const F = addMat(c.A, mulMat(mulMat(mulMat(c.B, Ri), Dt), c.C));
    const W = addMat(eyeMat(c.D.length), mulMat(mulMat(c.D, Ri), Dt));
    const H = vcatMat(
      hcatMat(F, scaleMat(mulMat(mulMat(c.B, Ri), Bt), g)),
      hcatMat(scaleMat(mulMat(mulMat(Ct, W), c.C), -1 / g), negMat(transposeMat(F)))
    );
    return axisFrequencies(matrixEigvals(H));
  };
  const best = levelSetMaximum(
    gain,
    crossings,
    candidateFrequencies(c.A, vlo, vhi),
    vlo,
    vhi,
    tol,
    full ? top : Number.NEGATIVE_INFINITY
  );
  return {
    gpeak: best.value,
    fpeak:
      best.at === Number.POSITIVE_INFINITY
        ? infinityFrequency
        : fromHalfPlaneFrequency(best.at, dt),
  };
}

/**
 * Peak gain of the frequency response (MATLAB `getPeakGain`).
 *
 * The largest singular value of `G(j w)` over all frequencies or over a band. Unlike the
 * H-infinity norm, unstable systems give a finite value. Poles on the stability boundary
 * inside the band give `Infinity`. Method: level sets of the Hamiltonian matrix
 * (Bruinsma-Steinbuch).
 *
 * @param sys - LTI model
 * @param tol - Relative accuracy (default `1e-9`)
 * @param fband - Frequency band `[fmin, fmax]` in rad/s (default: all frequencies)
 * @returns `{ gpeak, fpeak }`
 *
 * @example
 * getPeakGain(tf([1], [1, 0.2, 1])).gpeak; // => 5.0252
 */
export function getPeakGain(
  sys: LtiModelInput,
  tol = 1e-9,
  fband?: readonly [number, number]
): PeakGainResult {
  const name = 'getPeakGain';
  if (typeof tol !== 'number' || !(tol > 0) || tol >= 1) {
    throw new RangeError(`getPeakGain: tol must be in (0, 1), got ${String(tol)}`);
  }
  let lo = 0;
  let hi = Number.POSITIVE_INFINITY;
  if (fband !== undefined) {
    [lo, hi] = fband;
    if (typeof lo !== 'number' || typeof hi !== 'number' || !(lo >= 0) || !(hi > lo)) {
      throw new RangeError('getPeakGain: fband must be [fmin, fmax] with 0 <= fmin < fmax');
    }
  }
  const g = withSeparableDelays(toStateSpaceModel(sys, name), name);
  if (g.dt > 0 && lo * g.dt >= Math.PI) {
    throw new RangeError('getPeakGain: the band lies above the Nyquist frequency');
  }
  return peakGain(g, g.dt, lo, hi, tol, name);
}

/** Smallest eigenvalue of a Hermitian matrix, through its real embedding. */
function hermitianMinimum(M: ComplexPoint[][]): number {
  const E = [
    ...M.map((r) => [...r.map((z) => z.re), ...r.map((z) => -z.im)]),
    ...M.map((r) => [...r.map((z) => z.im), ...r.map((z) => z.re)]),
  ];
  return matrixEigvals(symmetrizeMat(E)).reduce(
    (m, z) => Math.min(m, z.re),
    Number.POSITIVE_INFINITY
  );
}

/**
 * Smallest `lambda_min` over all frequencies of a passivity form. The index `x` is the
 * largest value with `(G + G^H)/2 >= x (wi I + wo G^H G)`.
 */
function passivityMinimum(
  c: NormalizedStateSpace,
  wi: number,
  wo: number
): { value: number; at: number } {
  const n = c.A.length;
  const m = c.D.length;
  const Dt = transposeMat(c.D);
  const Ct = transposeMat(c.C, n);
  const herm = (G: ComplexPoint[][]): { P: ComplexPoint[][]; W: ComplexPoint[][] } => {
    const P = G.map((r, i) =>
      r.map((z, j) => ({ re: (z.re + G[j][i].re) / 2, im: (z.im - G[j][i].im) / 2 }))
    );
    const W = G.map((r, i) =>
      r.map((_, j) => {
        let acc: ComplexPoint = { re: i === j ? wi : 0, im: 0 };
        if (wo !== 0) {
          for (let k = 0; k < m; k++) {
            const q = ctrlCMul({ re: G[k][i].re, im: -G[k][i].im }, G[k][j]);
            acc = ctrlCAdd(acc, { re: wo * q.re, im: wo * q.im });
          }
        }
        return acc;
      })
    );
    return { P, W };
  };
  const f = (w: number): number => {
    const G = evalfrSsRaw(c, { re: 0, im: w });
    const { P, W } = herm(G);
    if (wo === 0) return hermitianMinimum(P) / wi;
    if (wi === 0) {
      // Congruence with G^-1 keeps accuracy where G is small: (G^-1 + G^-H)/2.
      try {
        const I = eyeMat(m).map((r) => r.map((v) => ({ re: v, im: 0 })));
        return hermitianMinimum(herm(solveComplexMatrixSystem(G, I, 'getPassiveIndex')).P) / wo;
      } catch {
        return Number.NEGATIVE_INFINITY;
      }
    }
    // Whiten with the Cholesky factor of W (positive definite because wi > 0).
    const L: ComplexPoint[][] = W.map((r) => r.map(() => ({ re: 0, im: 0 })));
    for (let j = 0; j < m; j++) {
      let d = W[j][j].re;
      for (let k = 0; k < j; k++) d -= L[j][k].re ** 2 + L[j][k].im ** 2;
      const s = Math.sqrt(d);
      L[j][j] = { re: s, im: 0 };
      for (let i = j + 1; i < m; i++) {
        let z = W[i][j];
        for (let k = 0; k < j; k++) {
          const q = ctrlCMul(L[i][k], { re: L[j][k].re, im: -L[j][k].im });
          z = { re: z.re - q.re, im: z.im - q.im };
        }
        L[i][j] = { re: z.re / s, im: z.im / s };
      }
    }
    const X = solveComplexMatrixSystem(L, P, 'getPassiveIndex');
    const Xh = X[0].map((_, j) => X.map((r) => ({ re: r[j].re, im: -r[j].im })));
    return hermitianMinimum(solveComplexMatrixSystem(L, Xh, 'getPassiveIndex'));
  };
  const crossings = (level: number): number[] => {
    // Zeros of P(s) - level W(s) on the imaginary axis; `level` is the negated index.
    const x = -level;
    const Q = scaleMat(mulMat(Ct, c.C), -x * wo);
    const S = subMat(scaleMat(Ct, 0.5), scaleMat(mulMat(Ct, c.D), x * wo));
    const R = subMat(
      scaleMat(addMat(c.D, Dt), 0.5),
      addMat(scaleMat(eyeMat(m), x * wi), scaleMat(mulMat(Dt, c.D), x * wo))
    );
    const { zeros } = invariantZeros({
      A: addMat(
        blockDiagMat(c.A, negMat(transposeMat(c.A))),
        vcatMat(zerosMat(n, 2 * n), hcatMat(negMat(Q), zerosMat(n, n)))
      ),
      B: vcatMat(c.B, negMat(S)),
      C: hcatMat(transposeMat(S), transposeMat(c.B)),
      D: R,
    });
    return axisFrequencies(zeros);
  };
  if (n === 0) return { value: f(0), at: 0 };
  const start = candidateFrequencies(c.A, 0, Number.POSITIVE_INFINITY);
  const far = 1e4 * start.reduce((m2, w) => Math.max(m2, w), 1);
  const [f1, f2] = [f(far), f(10 * far)];
  if (f2 < 0 && f2 < 5 * f1 && Math.abs(f2) > 1) {
    return { value: Number.NEGATIVE_INFINITY, at: Number.POSITIVE_INFINITY };
  }
  const best = levelSetMaximum(
    (w) => -f(w),
    crossings,
    start,
    0,
    Number.POSITIVE_INFINITY,
    1e-9,
    -f2
  );
  return { value: -best.value, at: best.at };
}

/**
 * Passivity index of a square LTI system (MATLAB `getPassiveIndex`).
 *
 * - `'relative'` (default): peak gain of `(I - G)(I + G)^-1`; the system is passive when
 *   it is at most 1. `Infinity` when `I + G` is not minimum phase.
 * - `'input'`: largest `nu` with `(G + G^H)/2 >= nu I`; negative means a shortage.
 * - `'output'`: largest `rho` with `(G + G^H)/2 >= rho G^H G`.
 * - `'io'`: largest `tau` with `(G + G^H)/2 >= tau (I + G^H G)`.
 *
 * The last three are `-Infinity` for unstable systems (for `'output'`: when the inverse
 * is unstable).
 *
 * @param sys - Square LTI model
 * @param type - Index type
 * @returns `{ index, frequency }`
 *
 * @example
 * getPassiveIndex(tf([1], [1, 1]), 'output').index; // => 1
 */
export function getPassiveIndex(
  sys: LtiModelInput,
  type: PassivityIndexType = 'relative'
): PassivityIndexResult {
  const name = 'getPassiveIndex';
  const model = toLtiModel(sys, 'any', name);
  const g = toStateSpaceModel(model, name);
  if (g.inputs !== g.outputs) throw notSquareError('getPassiveIndex: the system must be square');
  if ([...g.inputDelay, ...g.outputDelay, ...(g.ioDelay ?? []).flat()].some((d) => d !== 0)) {
    throw new RangeError('getPassiveIndex: models with delays are not supported');
  }
  const min = minimalRealization(g, 1e-10);
  const stable = isStableMatrix(min.A, g.dt);
  const none: PassivityIndexResult = { index: Number.NEGATIVE_INFINITY, frequency: Number.NaN };
  if (type === 'relative') {
    const I = eyeMat(g.inputs);
    let Di: number[][];
    try {
      Di = invertMatrix(addMat(I, min.D), name);
    } catch {
      return { index: Number.POSITIVE_INFINITY, frequency: Number.NaN };
    }
    // (I - G)(I + G)^-1 = 2 (I + G)^-1 - I.
    const A = min.A.length > 0 ? subMat(min.A, mulMat(mulMat(min.B, Di), min.C)) : [];
    if (!isStableMatrix(A, g.dt)) {
      return { index: Number.POSITIVE_INFINITY, frequency: Number.NaN };
    }
    const T: NormalizedStateSpace = {
      A,
      B: mulMat(min.B, Di),
      C: scaleMat(mulMat(Di, min.C, A.length), -2),
      D: subMat(scaleMat(Di, 2), I),
    };
    const peak = peakGain(T, g.dt, 0, Number.POSITIVE_INFINITY, 1e-9, name);
    return { index: peak.gpeak, frequency: peak.fpeak };
  }
  if (type !== 'input' && type !== 'output' && type !== 'io') {
    throw new RangeError(
      `getPassiveIndex: type must be 'relative', 'input', 'output' or 'io', got '${String(type)}'`
    );
  }
  if (type === 'output') {
    const zeros = invariantZeros(min);
    const bad = zeros.zeros.some((z) => (g.dt === 0 ? z.re >= 0 : cAbs(z) >= 1));
    if (bad || zeros.normalRank < g.inputs) return none;
  } else if (!stable) {
    return none;
  }
  const c = toHalfPlane(min, g.dt, name);
  const r = passivityMinimum(c, type === 'output' ? 0 : 1, type === 'input' ? 0 : 1);
  const at =
    r.at === Number.POSITIVE_INFINITY && g.dt > 0
      ? Math.PI / g.dt
      : fromHalfPlaneFrequency(r.at, g.dt);
  return { index: r.value, frequency: at };
}

/**
 * Passivity test of a square LTI system (MATLAB `isPassive`).
 *
 * `isPassive(G)` checks `G(j w) + G(j w)^H >= 0` at every frequency for a stable `G`.
 * With `nu` and `rho` it checks the sector
 * `(G + G^H)/2 >= nu I + rho G^H G` (input passivity `nu`, output passivity `rho`).
 *
 * @param sys - Square LTI model
 * @param nu - Input passivity level (default 0)
 * @param rho - Output passivity level (default 0)
 * @returns Whether the system is passive
 *
 * @example
 * isPassive(tf([1], [1, 1])); // => true
 */
export function isPassive(sys: LtiModelInput, nu = 0, rho = 0): boolean {
  for (const [label, v] of [
    ['nu', nu],
    ['rho', rho],
  ] as const) {
    if (typeof v !== 'number' || !Number.isFinite(v)) {
      throw new RangeError(`isPassive: ${label} must be finite, got ${String(v)}`);
    }
  }
  if (nu === 0 && rho === 0) return getPassiveIndex(sys, 'relative').index <= 1 + 1e-8;
  const g = toStateSpaceModel(sys, 'isPassive');
  if (g.inputs !== g.outputs) throw notSquareError('isPassive: the system must be square');
  const min = minimalRealization(g, 1e-10);
  if (!isStableMatrix(min.A, g.dt)) return false;
  // (G + G^H)/2 - nu I - rho G^H G >= 0 is the input index of the same form at level 0.
  const c = toHalfPlane(min, g.dt, 'isPassive');
  if (rho === 0) return passivityMinimum(c, 1, 0).value >= nu - 1e-9 * Math.max(1, Math.abs(nu));
  if (nu === 0) return passivityMinimum(c, 0, 1).value >= rho - 1e-9 * Math.max(1, Math.abs(rho));
  if (rho < 0 || nu < 0) return sectorHolds(c, nu, rho);
  return passivityMinimum(c, nu, rho).value >= 1 - 1e-9;
}

/** Check the sector form for weights of mixed sign on a grid refined at its axis zeros. */
function sectorHolds(c: NormalizedStateSpace, nu: number, rho: number): boolean {
  const m = c.D.length;
  const n = c.A.length;
  const Ct = transposeMat(c.C, n);
  const Dt = transposeMat(c.D);
  const form = (w: number): number => {
    const G = evalfrSsRaw(c, { re: 0, im: w });
    return hermitianMinimum(
      G.map((r, i) =>
        r.map((z, j) => {
          let re = (z.re + G[j][i].re) / 2 - (i === j ? nu : 0);
          let im = (z.im - G[j][i].im) / 2;
          for (let k = 0; k < m; k++) {
            const q = ctrlCMul({ re: G[k][i].re, im: -G[k][i].im }, G[k][j]);
            re -= rho * q.re;
            im -= rho * q.im;
          }
          return { re, im };
        })
      )
    );
  };
  if (n === 0) return form(0) >= -1e-9;
  const Q = scaleMat(mulMat(Ct, c.C), -rho);
  const S = subMat(scaleMat(Ct, 0.5), scaleMat(mulMat(Ct, c.D), rho));
  const R = subMat(
    scaleMat(addMat(c.D, Dt), 0.5),
    addMat(scaleMat(eyeMat(m), nu), scaleMat(mulMat(Dt, c.D), rho))
  );
  const zeros = axisFrequencies(
    invariantZeros({
      A: addMat(
        blockDiagMat(c.A, negMat(transposeMat(c.A))),
        vcatMat(zerosMat(n, 2 * n), hcatMat(negMat(Q), zerosMat(n, n)))
      ),
      B: vcatMat(c.B, negMat(S)),
      C: hcatMat(transposeMat(S), transposeMat(c.B)),
      D: R,
    }).zeros
  );
  // The form keeps its sign between consecutive axis zeros.
  const cuts = [0, ...zeros];
  const pts = cuts.map((w, i) => (i + 1 < cuts.length ? (w + cuts[i + 1]) / 2 : 2 * w + 1));
  return [0, ...pts].every((w) => form(w) >= -1e-9);
}

/**
 * Finite invariant zeros and normal rank (MATLAB `tzero`).
 *
 * Handles multi-input multi-output, non-square, and descriptor models with the
 * Emami-Naeini/Van Dooren reduction of the system pencil. For a minimal realization the
 * invariant zeros are the transmission zeros.
 *
 * @param sysOrA - LTI or descriptor model, or the state matrix `A`
 * @param B - Input matrix (with matrices only)
 * @param C - Output matrix
 * @param D - Feedthrough matrix
 * @param E - Optional descriptor matrix
 * @returns `{ z, nrank }`
 *
 * @example
 * tzero(tf([1, 3], [1, 3, 2])).z; // => [{ re: -3, im: 0 }]
 */
export function tzero(
  sysOrA: LtiModelInput | DescriptorStateSpaceModel | ControlMatrixInput,
  B?: ControlMatrixInput,
  C?: ControlMatrixInput,
  D?: ControlMatrixInput,
  E?: ControlMatrixInput
): TransmissionZerosResult {
  let res: { zeros: ComplexPoint[]; normalRank: number };
  if (B !== undefined) {
    if (C === undefined || D === undefined) {
      throw new TypeError('tzero: expected (sys) or (A, B, C, D, E?)');
    }
    const s = abcdNormalize(sysOrA as ControlMatrixInput, B, C, D);
    res = E === undefined ? invariantZeros(s) : descriptorZeros(s, toFiniteMatrix(E, 'tzero'));
  } else {
    const model =
      sysOrA instanceof DescriptorStateSpaceModel
        ? sysOrA
        : withSeparableDelays(toLtiModel(sysOrA as LtiModelInput, 'any', 'tzero'), 'tzero');
    if (model instanceof DescriptorStateSpaceModel) res = descriptorZeros(model, model.E);
    else if (!model.isProper) {
      const d = descriptorStateSpace(model);
      res = descriptorZeros(d, d.E);
    } else if (model instanceof StateSpaceModel) res = invariantZeros(model);
    else if (model.inputs === 1 && model.outputs === 1) {
      const z = model.zeros();
      const g = model.toTf();
      res = { zeros: z, normalRank: g.num.some((v) => v !== 0) ? 1 : 0 };
    } else {
      // The block realization of a transfer matrix is not minimal; its hidden modes are not zeros.
      res = invariantZeros(minimalRealization(model.toSs(), 1e-10));
    }
  }
  return { z: res.zeros, nrank: res.normalRank };
}

/**
 * Spectral factorization of a para-Hermitian system (MATLAB `spectralfact`).
 *
 * `spectralfact(H)` factors `H = G~ S G`, where `H = H~ >= 0` has no poles or zeros on the
 * stability boundary; `spectralfact(F, R)` factors `F~ R F` for a stable `F`. The factor
 * `G` is stable and minimum phase with `G(infinity) = I`. (`G~(s) = G(-s)^T`, or
 * `G(1/z)^T` in discrete time.)
 *
 * @param sys - Para-Hermitian system `H`, or the stable factor `F`
 * @param R - Symmetric middle weight for the `F` form
 * @returns `{ G, S }`
 *
 * @example
 * // H = (4 - s^2)/(1 - s^2) gives G = (s + 2)/(s + 1), S = 1
 * spectralfact(tf([-1, 0, 4], [-1, 0, 1])).S; // => [[1]]
 */
export function spectralfact(sys: LtiModelInput, R?: WeightMatrixInput): SpectralFactorResult {
  const name = 'spectralfact';
  const g = toDesignModel(sys, name);
  const dt = g.dt;
  let A: number[][];
  let B: number[][];
  let Q: number[][];
  let S: number[][];
  let W: number[][];
  const m = g.inputs;
  if (R !== undefined) {
    const weight = symmetrizeMat(toWeightMatrix(R, name));
    if (weight.length !== g.outputs) {
      throw new RangeError(`spectralfact: R must be ${g.outputs} x ${g.outputs}`);
    }
    if (!isStableMatrix(g.A, dt)) throw new RangeError('spectralfact: F must be stable');
    const Ct = transposeMat(g.C, g.states);
    A = g.A;
    B = g.B;
    Q = mulMat(mulMat(Ct, weight), g.C);
    S = mulMat(mulMat(Ct, weight), g.D);
    W = symmetrizeMat(mulMat(mulMat(transposeMat(g.D), weight), g.D));
  } else {
    if (m !== g.outputs) throw notSquareError('spectralfact: H must be square');
    const pts: ComplexPoint[] =
      dt === 0
        ? [
            { re: 0, im: 0.7 },
            { re: 0, im: 3.1 },
          ]
        : [
            { re: 0.6, im: 0.8 },
            { re: -0.28, im: 0.96 },
          ];
    for (const s of pts) {
      const H = evalfrSsRaw(g, s);
      const size = Math.max(...H.flat().map(cAbs), 1e-300);
      const skew = H.some((r, i) =>
        r.some((z, j) => Math.hypot(z.re - H[j][i].re, z.im + H[j][i].im) > 1e-8 * size)
      );
      if (skew) throw new RangeError('spectralfact: H must be para-Hermitian, H = H~');
    }
    const min = minimalRealization(g, 1e-9);
    const { stable } = stablePart(min, dt, name);
    if (2 * stable.A.length !== min.A.length) {
      throw new RangeError('spectralfact: H must not have poles on the stability boundary');
    }
    A = stable.A;
    B = stable.B;
    Q = zerosMat(A.length, A.length);
    S = transposeMat(stable.C, A.length);
    if (dt === 0) {
      W = symmetrizeMat(g.D);
    } else {
      const at = { re: 1, im: 0 };
      const total = evalfrSsRaw(g, at).map((r) => r.map((z) => z.re));
      const half = evalfrSsRaw({ A, B, C: stable.C, D: zerosMat(m, m) }, at).map((r) =>
        r.map((z) => z.re)
      );
      W = symmetrizeMat(subMat(total, addMat(half, transposeMat(half))));
    }
  }
  const meta = { dt, inputName: g.inputName, outputName: g.inputName.map((s) => `${s}_f`) };
  const n = A.length;
  if (n === 0) return { G: new StateSpaceModel([], [], [], eyeMat(m), meta), S: W };
  const problem = { A, B, Q, R: W, S, E: eyeMat(n) };
  const sol = dt === 0 ? solveGeneralizedCare(problem, name) : solveGeneralizedDare(problem, name);
  const gain = dt === 0 ? W : symmetrizeMat(addMat(W, mulMat(mulMat(transposeMat(B), sol.X), B)));
  return { G: new StateSpaceModel(A, B, sol.K, eyeMat(m), meta), S: gain };
}

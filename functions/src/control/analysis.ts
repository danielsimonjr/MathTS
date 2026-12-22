/**
 * Structural, modal, and norm analysis of LTI control systems:
 * `ctrb`, `controllabilityMatrix`, `obsv`, `observabilityMatrix`,
 * `pole`, `zero`, `dcgain`, `damp`, `h2Norm`, `hinfNorm`, and `ltiNorm`.
 *
 * @packageDocumentation
 */

import type {
  ControlComplexInput,
  ComplexPoint,
  ControlMatrixInput,
  DampResult,
  HinfNormResult,
  LtiNormType,
} from './types.js';
import { assertSquareMat, toComplexPoint, toFiniteMatrix } from './linalg-helpers.js';
import {
  ctrbRaw,
  dampRaw,
  h2NormRaw,
  hinfNormRaw,
  ltiNormRaw,
  obsvRaw,
} from './kernels-analysis.js';
import { type LtiModelInput, isLtiModel, toLtiModel } from './models.js';

/**
 * Compute the controllability matrix `[B, A B, A^2 B, ..., A^(n-1) B]` (`n x (n*m)`),
 * matching MATLAB `ctrb(A, B)` / `ctrb(sys)`.
 *
 * @param aOrSys - State matrix `A` (`n x n`) or an LTI system model
 * @param BInput - Input matrix `B` (`n x m`) when `A` is passed directly
 * @returns Controllability matrix (`n x (n*m)`)
 *
 * @example
 * ctrb([[0, 1], [-2, -3]], [[0], [1]]); // => [[0, 1], [1, -3]]
 */
export function ctrb(
  aOrSys: ControlMatrixInput | LtiModelInput,
  BInput?: ControlMatrixInput
): number[][] {
  if (BInput === undefined) {
    const sys = toLtiModel(aOrSys as LtiModelInput, 'any', 'ctrb').toSs();
    return ctrbRaw(sys.A, sys.B);
  }
  const A = toFiniteMatrix(aOrSys as ControlMatrixInput, 'ctrb');
  const B = toFiniteMatrix(BInput, 'ctrb');
  const n = assertSquareMat(A, 'ctrb');
  if (B.length !== n) {
    throw new RangeError(`ctrb: B must have ${n} rows matching A (got ${B.length})`);
  }
  return ctrbRaw(A, B);
}

/**
 * Mathematica-compatible controllability matrix (`ControllabilityMatrix[sys]` or `ControllabilityMatrix[A, B]`).
 *
 * @param aOrSys - LTI model or state matrix `A`
 * @param BInput - Optional input matrix `B` when `A` is provided directly
 * @returns Controllability matrix `[B, A B, ..., A^(n-1) B]`
 */
export function controllabilityMatrix(
  aOrSys: ControlMatrixInput | LtiModelInput,
  BInput?: ControlMatrixInput
): number[][] {
  return ctrb(aOrSys, BInput);
}

/**
 * Compute the observability matrix `[C; C A; C A^2; ...; C A^(n-1)]` (`(n*p) x n`),
 * matching MATLAB `obsv(A, C)` / `obsv(sys)`.
 *
 * @param aOrSys - State matrix `A` (`n x n`) or an LTI system model
 * @param CInput - Output matrix `C` (`p x n`) when `A` is passed directly
 * @returns Observability matrix (`(n*p) x n`)
 *
 * @example
 * obsv([[0, 1], [-2, -3]], [[1, 0]]); // => [[1, 0], [0, 1]]
 */
export function obsv(
  aOrSys: ControlMatrixInput | LtiModelInput,
  CInput?: ControlMatrixInput
): number[][] {
  if (CInput === undefined) {
    const sys = toLtiModel(aOrSys as LtiModelInput, 'any', 'obsv').toSs();
    return obsvRaw(sys.A, sys.C);
  }
  const A = toFiniteMatrix(aOrSys as ControlMatrixInput, 'obsv');
  const C = toFiniteMatrix(CInput, 'obsv');
  const n = assertSquareMat(A, 'obsv');
  if (C.length > 0 && C[0].length !== n) {
    throw new RangeError(`obsv: C must have ${n} columns matching A (got ${C[0].length})`);
  }
  return obsvRaw(A, C);
}

/**
 * Mathematica-compatible observability matrix (`ObservabilityMatrix[sys]` or `ObservabilityMatrix[A, C]`).
 *
 * @param aOrSys - LTI model or state matrix `A`
 * @param CInput - Optional output matrix `C` when `A` is provided directly
 * @returns Observability matrix `[C; C A; ...; C A^(n-1)]`
 */
export function observabilityMatrix(
  aOrSys: ControlMatrixInput | LtiModelInput,
  CInput?: ControlMatrixInput
): number[][] {
  return obsv(aOrSys, CInput);
}

/**
 * Compute the poles of an LTI system, matching MATLAB `pole(sys)`.
 *
 * @param sys - LTI model, `{ A, B, C, D }` record, or SciPy tuple
 * @returns Sorted array of complex poles `{ re, im }`
 *
 * @example
 * pole(tf([1], [1, 3, 2])); // => [{ re: -2, im: 0 }, { re: -1, im: 0 }]
 */
export function pole(sys: LtiModelInput): ComplexPoint[] {
  return toLtiModel(sys, 'any', 'pole').poles();
}

/**
 * Compute the zeros (or transmission zeros) of an LTI system, matching MATLAB `zero(sys)`.
 *
 * @param sys - LTI model, `{ A, B, C, D }` record, or SciPy tuple
 * @returns Sorted array of complex zeros `{ re, im }`
 *
 * @example
 * zero(tf([1, 2], [1, 3, 2])); // => [{ re: -2, im: 0 }]
 */
export function zero(sys: LtiModelInput): ComplexPoint[] {
  return toLtiModel(sys, 'any', 'zero').zeros();
}

/**
 * Compute the steady-state (DC) gain of an LTI system, matching MATLAB `dcgain(sys)`.
 *
 * Evaluates `H(0)` for continuous-time systems and `H(1)` for discrete-time systems.
 * Returns `Infinity` / `-Infinity` for integrators (poles at `s = 0` or `z = 1`).
 *
 * @param sys - LTI model, `{ A, B, C, D }` record, or SciPy tuple
 * @returns Scalar DC gain for SISO systems or `outputs x inputs` matrix for MIMO systems
 *
 * @example
 * dcgain(tf([4], [1, 3, 2])); // => 2
 */
export function dcgain(sys: LtiModelInput): number | number[][] {
  return toLtiModel(sys, 'any', 'dcgain').dcgain();
}

/**
 * Compute natural frequencies, damping ratios, and time constants of an LTI system
 * or an explicit array of poles, matching MATLAB `damp(sys)`.
 *
 * For discrete-time poles (`dt > 0`), converts via `s = ln(z) / dt`.
 *
 * @param sysOrPoles - LTI model or array of real/complex pole values
 * @param dt - Optional sample period when passing a raw pole array (`0` continuous, `> 0` discrete)
 * @returns `{ poles, wn, zeta, timeConstant }` sorted by ascending `wn`
 *
 * @example
 * damp(tf([4], [1, 2, 4])); // wn = [2, 2], zeta = [0.5, 0.5]
 */
export function damp(
  sysOrPoles: LtiModelInput | readonly ControlComplexInput[],
  dt = 0
): DampResult {
  if (typeof dt !== 'number' || !Number.isFinite(dt) || dt < 0) {
    throw new RangeError(`damp: dt must be 0 or a finite positive number, got ${String(dt)}`);
  }
  if (isLtiModel(sysOrPoles)) {
    return sysOrPoles.damp();
  }
  // Check whether input is a raw array of scalar/complex poles vs an LTI tuple.
  if (
    Array.isArray(sysOrPoles) &&
    (sysOrPoles.length === 0 ||
      typeof sysOrPoles[0] === 'number' ||
      (typeof sysOrPoles[0] === 'object' &&
        sysOrPoles[0] !== null &&
        're' in sysOrPoles[0] &&
        'im' in sysOrPoles[0]))
  ) {
    const pts = (sysOrPoles as readonly ControlComplexInput[]).map((p) =>
      toComplexPoint(p, 'damp')
    );
    return dampRaw(pts, dt);
  }
  return toLtiModel(sysOrPoles as LtiModelInput, 'any', 'damp').damp();
}

/**
 * Compute the H2 system norm `||G||_2` of a continuous- or discrete-time LTI model.
 *
 * Returns `Infinity` if the system is unstable (or non-strictly-proper in continuous time).
 *
 * @param sys - LTI model, `{ A, B, C, D }` record, or SciPy tuple
 * @returns H2 norm (`>= 0`, or `Infinity`)
 *
 * @example
 * h2Norm(tf([1], [1, 1])); // => 1 / sqrt(2)
 */
export function h2Norm(sys: LtiModelInput): number {
  const m = toLtiModel(sys, 'any', 'h2Norm');
  if (!m.isProper) return Number.POSITIVE_INFINITY;
  const ssModel = m.toSs();
  return h2NormRaw(ssModel, ssModel.dt);
}

/**
 * Compute the H-infinity peak gain `||G||_inf` and peak frequency (`rad/s`)
 * of a continuous- or discrete-time LTI model via Bruinsma-Steinbuch Hamiltonian iteration.
 *
 * Returns `{ norm: Infinity, frequency: NaN }` if the system is unstable or has poles
 * on the stability boundary.
 *
 * @param sys - LTI model, `{ A, B, C, D }` record, or SciPy tuple
 * @param tol - Relative accuracy tolerance (default `1e-9`)
 * @returns `{ norm, frequency }`
 *
 * @example
 * hinfNorm(tf([1], [1, 0.2, 1])); // resonant peak near w ~ 0.99 rad/s
 */
export function hinfNorm(sys: LtiModelInput, tol = 1e-9): HinfNormResult {
  const m = toLtiModel(sys, 'any', 'hinfNorm');
  if (!m.isProper) {
    return { norm: Number.POSITIVE_INFINITY, frequency: Number.NaN };
  }
  const ssModel = m.toSs();
  return hinfNormRaw(ssModel, ssModel.dt, tol);
}

/**
 * Compute the LTI system norm (`p = 2` for H2 or `p = Infinity` for H-infinity),
 * matching MATLAB `norm(sys, p)`.
 *
 * Named `ltiNorm` to preserve the existing vector/matrix `norm` export in
 * `@danielsimonjr/mathts-functions`. All LTI model instances also expose `.norm(p)`.
 *
 * @param sys - LTI model, `{ A, B, C, D }` record, or SciPy tuple
 * @param p - Norm type: `2` / `'H2'` (default) or `Infinity` / `'inf'` / `'Hinf'`
 * @param tol - Relative accuracy tolerance for H-infinity norm (default `1e-9`)
 * @returns System norm value
 *
 * @example
 * ltiNorm(tf([1], [1, 1]), 2);        // => 1 / sqrt(2)
 * ltiNorm(tf([1], [1, 1]), Infinity); // => 1
 */
export function ltiNorm(sys: LtiModelInput, p: LtiNormType = 2, tol = 1e-9): number {
  const m = toLtiModel(sys, 'any', 'ltiNorm');
  if (!m.isProper) return Number.POSITIVE_INFINITY;
  const ssModel = m.toSs();
  return ltiNormRaw(ssModel, ssModel.dt, p, tol);
}

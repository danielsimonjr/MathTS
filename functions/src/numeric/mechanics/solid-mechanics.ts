/**
 * Continuum solid-mechanics operators and boundary-condition descriptors (Wolfram Language parity):
 * - {@link SolidDisplacementCondition}: Dirichlet displacement boundary condition descriptor
 * - {@link SolidFixedCondition}: clamped / zero-displacement boundary condition descriptor
 * - {@link SolidMechanicsStrain}: infinitesimal (Cauchy) and finite (Green–Lagrange) strain tensors
 * - {@link SolidMechanicsStress}: isotropic (E/ν, λ/μ, K/G) & anisotropic Hooke's law stress tensors
 * - {@link VonMisesStress}: von Mises equivalent scalar stress from 2-D/3-D tensors or Voigt vectors
 *
 * @packageDocumentation
 */

import { vectorCoordinates, type ScientificVector } from '@danielsimonjr/mathts-matrix/internal';
import {
  nativeMatrixRows,
  type NativeMatrixInput,
} from '../../matrix-functions/acceleration/native-matrix-rows.js';

// =============================================================================
// Internal numeric & tensor helpers
// =============================================================================

/** Symmetric 2x2 or 3x3 eigenvalues via cyclic Jacobi iteration, sorted descending. */
function symmetricEigenvaluesDesc(S: readonly (readonly number[])[]): number[] {
  const n = S.length;
  if (n === 2) {
    const a = S[0][0];
    const b = S[0][1];
    const d = S[1][1];
    const tr = a + d;
    const disc = Math.hypot(a - d, 2 * b);
    return [0.5 * (tr + disc), 0.5 * (tr - disc)];
  }
  const A = S.map((row) => row.slice());
  for (let sweep = 0; sweep < 50; sweep++) {
    let maxOff = 0;
    for (let p = 0; p < n; p++) {
      for (let q = p + 1; q < n; q++) {
        maxOff = Math.max(maxOff, Math.abs(A[p][q]));
      }
    }
    if (maxOff <= 1e-15 * Math.max(1, Math.abs(A[0][0]) + Math.abs(A[1][1]) + Math.abs(A[2][2]))) {
      break;
    }
    for (let p = 0; p < n; p++) {
      for (let q = p + 1; q < n; q++) {
        const apq = A[p][q];
        if (Math.abs(apq) <= 1e-30) continue;
        const tau = (A[q][q] - A[p][p]) / (2 * apq);
        const t =
          tau >= 0 ? 1 / (tau + Math.sqrt(1 + tau * tau)) : -1 / (-tau + Math.sqrt(1 + tau * tau));
        const c = 1 / Math.sqrt(1 + t * t);
        const s = t * c;
        const app = A[p][p];
        const aqq = A[q][q];
        A[p][p] = app - t * apq;
        A[q][q] = aqq + t * apq;
        A[p][q] = 0;
        A[q][p] = 0;
        for (let r = 0; r < n; r++) {
          if (r === p || r === q) continue;
          const arp = A[r][p];
          const arq = A[r][q];
          A[r][p] = c * arp - s * arq;
          A[p][r] = A[r][p];
          A[r][q] = s * arp + c * arq;
          A[q][r] = A[r][q];
        }
      }
    }
  }
  const vals = Array.from({ length: n }, (_, i) => A[i][i]);
  vals.sort((a, b) => b - a);
  return vals;
}

function checkFiniteSquareTensor(fn: string, name: string, M: number[][]): 2 | 3 {
  const n = M.length;
  if ((n !== 2 && n !== 3) || M.some((row) => row.length !== n)) {
    throw new RangeError(`${fn}: ${name} must be a 2x2 or 3x3 matrix`);
  }
  for (let i = 0; i < n; i++) {
    for (let j = 0; j < n; j++) {
      if (!Number.isFinite(M[i][j])) {
        throw new RangeError(`${fn}: ${name}[${i}][${j}] must be finite`);
      }
    }
  }
  return n;
}

function checkSymmetricTensor(fn: string, name: string, M: number[][]): void {
  const n = M.length;
  let scale = 1;
  for (let i = 0; i < n; i++) {
    for (let j = 0; j < n; j++) scale = Math.max(scale, Math.abs(M[i][j]));
  }
  for (let i = 0; i < n; i++) {
    for (let j = i + 1; j < n; j++) {
      if (Math.abs(M[i][j] - M[j][i]) > 1e-8 * scale) {
        throw new RangeError(
          `${fn}: ${name} must be symmetric (${name}[${i}][${j}]=${M[i][j]} !== ${name}[${j}][${i}]=${M[j][i]})`
        );
      }
    }
  }
}

/** 4th-order central-difference displacement gradient H[i][j] = ∂u_i / ∂x_j at `point`. */
function displacementGradientAt(
  fn: string,
  field: (x: number[]) => number[],
  point: readonly number[],
  step: number
): number[][] {
  const d = point.length;
  if (d !== 2 && d !== 3) {
    throw new RangeError(`${fn}: point dimension must be 2 or 3 (got ${d})`);
  }
  const H: number[][] = Array.from({ length: d }, () => new Array<number>(d).fill(0));
  const evalAt = (coords: number[]): number[] => {
    const u = field(coords);
    if (!Array.isArray(u) || u.length !== d || !u.every(Number.isFinite)) {
      throw new RangeError(`${fn}: displacement field must return a finite length-${d} vector`);
    }
    return u;
  };
  for (let j = 0; j < d; j++) {
    const xm2 = point.slice();
    const xm1 = point.slice();
    const xp1 = point.slice();
    const xp2 = point.slice();
    xm2[j] -= 2 * step;
    xm1[j] -= step;
    xp1[j] += step;
    xp2[j] += 2 * step;
    const um2 = evalAt(xm2);
    const um1 = evalAt(xm1);
    const up1 = evalAt(xp1);
    const up2 = evalAt(xp2);
    for (let i = 0; i < d; i++) {
      H[i][j] = (um2[i] - 8 * um1[i] + 8 * up1[i] - up2[i]) / (12 * step);
    }
  }
  return H;
}

// =============================================================================
// 1. SolidDisplacementCondition (Row 2)
// =============================================================================

/** Region predicate accepted by {@link SolidDisplacementCondition} and {@link SolidFixedCondition}. */
export type SolidBoundaryPredicate = string | ((x: number[]) => boolean);

/** Prescribed displacement vector (`null` marks an unconstrained free component). */
export type PrescribedDisplacement =
  readonly (number | null)[] | ((x: number[]) => readonly (number | null)[]);

/** Options for {@link SolidDisplacementCondition}. */
export interface SolidDisplacementConditionOptions {
  /** Optional descriptive region label. */
  label?: string;
}

/** Structured Dirichlet displacement boundary condition returned by {@link SolidDisplacementCondition}. */
export interface SolidDisplacementConditionSpec {
  /** Discriminant tag. */
  readonly kind: 'SolidDisplacementCondition';
  /** Boundary membership predicate or symbolic region expression. */
  readonly predicate: SolidBoundaryPredicate;
  /** Prescribed displacement vector or field (`null` = unconstrained DOF). */
  readonly displacement: PrescribedDisplacement;
  /** Optional label for reporting. */
  readonly label?: string;
  /** Test whether coordinate point `x` lies on the constrained boundary. */
  isActive: (x: ScientificVector) => boolean;
  /** Evaluate the prescribed displacement vector at `x` (`null` entries remain unconstrained). */
  evaluate: (x: ScientificVector) => (number | null)[];
  /** Compute Dirichlet residual `u[i] - uBar[i]` for constrained DOFs (`0` for unconstrained DOFs). */
  residual: (x: ScientificVector, u: ScientificVector) => number[];
}

function validateDisplacementValues(
  fn: string,
  vals: readonly (number | null)[]
): (number | null)[] {
  if (vals.length === 0) {
    throw new RangeError(`${fn}: displacement vector must be non-empty`);
  }
  return vals.map((v, idx) => {
    if (v === null) return null;
    if (typeof v !== 'number') {
      throw new TypeError(`${fn}: displacement[${idx}] must be a number or null`);
    }
    if (!Number.isFinite(v)) {
      throw new RangeError(`${fn}: displacement[${idx}] must be finite`);
    }
    return v;
  });
}

/**
 * Create a Dirichlet displacement boundary-condition descriptor (Wolfram Language
 * `SolidDisplacementCondition` parity).
 *
 * Constrains specified displacement components (`null` leaves a component free) on the boundary
 * defined by `predicate`, and exposes `isActive(x)`, `evaluate(x)`, and `residual(x, u)` for
 * boundary assembly and verification.
 *
 * @param predicate - Boundary predicate function `(x) => boolean` or symbolic region label
 * @param displacement - Prescribed displacement vector `(number | null)[]` or field `(x) => (number | null)[]`
 * @param options - Optional {@link SolidDisplacementConditionOptions}
 * @returns The {@link SolidDisplacementConditionSpec} descriptor
 */
export function SolidDisplacementCondition(
  predicate: SolidBoundaryPredicate,
  displacement: PrescribedDisplacement,
  options: SolidDisplacementConditionOptions = {}
): SolidDisplacementConditionSpec {
  if (
    typeof predicate !== 'function' &&
    (typeof predicate !== 'string' || predicate.trim() === '')
  ) {
    throw new TypeError(
      'SolidDisplacementCondition: predicate must be a function or non-empty region string'
    );
  }
  const fixedValues =
    typeof displacement === 'function'
      ? null
      : Array.isArray(displacement)
        ? validateDisplacementValues('SolidDisplacementCondition', displacement)
        : null;
  if (typeof displacement !== 'function' && fixedValues === null) {
    throw new TypeError(
      'SolidDisplacementCondition: displacement must be an array of numbers/nulls or a function'
    );
  }

  const isActive = (xInput: ScientificVector): boolean => {
    const x = vectorCoordinates('SolidDisplacementCondition.isActive', xInput);
    if (!x.every(Number.isFinite)) {
      throw new RangeError('SolidDisplacementCondition.isActive: point coordinates must be finite');
    }
    return typeof predicate === 'function' ? Boolean(predicate(x)) : true;
  };

  const evaluate = (xInput: ScientificVector): (number | null)[] => {
    const x = vectorCoordinates('SolidDisplacementCondition.evaluate', xInput);
    if (!x.every(Number.isFinite)) {
      throw new RangeError('SolidDisplacementCondition.evaluate: point coordinates must be finite');
    }
    if (fixedValues !== null) return fixedValues.slice();
    const raw = (displacement as (pt: number[]) => readonly (number | null)[])(x);
    if (!Array.isArray(raw)) {
      throw new TypeError('SolidDisplacementCondition: displacement callback must return an array');
    }
    return validateDisplacementValues('SolidDisplacementCondition', raw);
  };

  const residual = (xInput: ScientificVector, uInput: ScientificVector): number[] => {
    const u = vectorCoordinates('SolidDisplacementCondition.residual', uInput);
    if (!u.every(Number.isFinite)) {
      throw new RangeError('SolidDisplacementCondition.residual: displacement u must be finite');
    }
    const target = evaluate(xInput);
    if (u.length !== target.length) {
      throw new RangeError(
        `SolidDisplacementCondition.residual: u length (${u.length}) must match prescribed length (${target.length})`
      );
    }
    return target.map((val, i) => (val === null ? 0 : u[i] - val));
  };

  return {
    kind: 'SolidDisplacementCondition',
    predicate,
    displacement: fixedValues !== null ? fixedValues.slice() : displacement,
    label: options.label,
    isActive,
    evaluate,
    residual,
  };
}

// =============================================================================
// 2. SolidFixedCondition (Row 3)
// =============================================================================

/** Options for {@link SolidFixedCondition}. */
export interface SolidFixedConditionOptions {
  /** Spatial dimension (`2` or `3`; defaults to `3` or inferred from point coordinates). */
  dimension?: 2 | 3;
  /** Optional descriptive region label. */
  label?: string;
}

/** Clamped zero-displacement boundary condition returned by {@link SolidFixedCondition}. */
export interface SolidFixedConditionSpec {
  /** Discriminant tag. */
  readonly kind: 'SolidFixedCondition';
  /** Boundary membership predicate or region string. */
  readonly predicate: SolidBoundaryPredicate;
  /** Spatial dimension when explicitly fixed (`2` or `3`), or `undefined` to infer from `x`. */
  readonly dimension?: 2 | 3;
  /** Optional region label. */
  readonly label?: string;
  /** Test whether point `x` lies on the clamped boundary. */
  isActive: (x: ScientificVector) => boolean;
  /** Evaluate the zero displacement vector at `x`. */
  evaluate: (x: ScientificVector) => number[];
  /** Compute Dirichlet residual `u - 0 = u` at `x`. */
  residual: (x: ScientificVector, u: ScientificVector) => number[];
}

/**
 * Create a clamped (zero-displacement) boundary-condition descriptor (Wolfram Language
 * `SolidFixedCondition` parity).
 *
 * Constrains every displacement component to zero on the boundary defined by `predicate`.
 *
 * @param predicate - Boundary predicate function `(x) => boolean` or symbolic region label
 * @param dimensionOrOptions - Spatial dimension (`2` or `3`) or {@link SolidFixedConditionOptions}
 * @returns The {@link SolidFixedConditionSpec} descriptor
 */
export function SolidFixedCondition(
  predicate: SolidBoundaryPredicate,
  dimensionOrOptions?: 2 | 3 | SolidFixedConditionOptions
): SolidFixedConditionSpec {
  if (
    typeof predicate !== 'function' &&
    (typeof predicate !== 'string' || predicate.trim() === '')
  ) {
    throw new TypeError(
      'SolidFixedCondition: predicate must be a function or non-empty region string'
    );
  }
  let dimension: 2 | 3 | undefined;
  let label: string | undefined;
  if (typeof dimensionOrOptions === 'number') {
    if (dimensionOrOptions !== 2 && dimensionOrOptions !== 3) {
      throw new RangeError('SolidFixedCondition: dimension must be 2 or 3');
    }
    dimension = dimensionOrOptions;
  } else if (dimensionOrOptions !== undefined) {
    if (typeof dimensionOrOptions !== 'object' || dimensionOrOptions === null) {
      throw new TypeError('SolidFixedCondition: options must be a dimension (2|3) or object');
    }
    if (
      dimensionOrOptions.dimension !== undefined &&
      dimensionOrOptions.dimension !== 2 &&
      dimensionOrOptions.dimension !== 3
    ) {
      throw new RangeError('SolidFixedCondition: options.dimension must be 2 or 3');
    }
    dimension = dimensionOrOptions.dimension;
    label = dimensionOrOptions.label;
  }

  const base = SolidDisplacementCondition(
    predicate,
    (x) => new Array<number>(dimension ?? x.length).fill(0),
    { label }
  );

  return {
    kind: 'SolidFixedCondition',
    predicate,
    dimension,
    label,
    isActive: base.isActive,
    evaluate: (x) => base.evaluate(x).map((v) => v ?? 0),
    residual: base.residual,
  };
}

// =============================================================================
// 3. SolidMechanicsStrain (Row 4)
// =============================================================================

/** Options for {@link SolidMechanicsStrain}. */
export interface SolidMechanicsStrainOptions {
  /**
   * Strain formulation:
   * - `'linear'` (default): infinitesimal Cauchy strain `ε = (1/2)(∇u + ∇uᵀ)`
   * - `'greenLagrange'`: finite Green–Lagrange strain `E = (1/2)(∇u + ∇uᵀ + ∇uᵀ ∇u)`
   */
  model?: 'linear' | 'greenLagrange';
  /** Finite-difference step size when differentiating a displacement field callback (default `1e-5`). */
  step?: number;
}

/** Strain tensor and invariants returned by {@link SolidMechanicsStrain}. */
export interface SolidMechanicsStrainResult {
  /** Symmetric Cauchy or Green–Lagrange strain tensor (`2x2` or `3x3`). */
  tensor: number[][];
  /**
   * Engineering Voigt strain vector:
   * - 2-D: `[ε_xx, ε_yy, γ_xy]` where `γ_xy = 2 ε_xy`
   * - 3-D: `[ε_xx, ε_yy, ε_zz, γ_yz, γ_xz, γ_xy]` where `γ_ij = 2 ε_ij`
   */
  voigt: number[];
  /** Volumetric strain `tr(ε)`. */
  volumetric: number;
  /** Principal strains sorted descending (`ε_1 >= ε_2 (>= ε_3)`). */
  principal: number[];
  /** Deviatoric strain tensor `ε' = ε − (tr(ε)/d) I`. */
  deviatoric: number[][];
  /** Equivalent (von Mises) strain `sqrt((2/3) ε' : ε')` (3-D; `sqrt((2/3) Σ (ε'_ij)^2)`). */
  effective: number;
  /** Strain model used (`'linear'` or `'greenLagrange'`). */
  model: 'linear' | 'greenLagrange';
}

/**
 * Compute the continuum strain tensor and invariants (Wolfram Language `SolidMechanicsStrain`).
 *
 * Accepts either:
 * - A `2x2` or `3x3` displacement gradient matrix `H = ∇u` (`H[i][j] = ∂u_i / ∂x_j`), or
 * - A displacement vector field `u(x)` together with an evaluation coordinate `point` (`2-D` or `3-D`),
 *   differentiated with 4th-order central finite differences.
 *
 * Computes either the infinitesimal Cauchy strain `ε = (1/2)(H + Hᵀ)` (`model: 'linear'`, default)
 * or the finite Green–Lagrange strain `E = (1/2)(H + Hᵀ + Hᵀ H)` (`model: 'greenLagrange'`).
 *
 * @param input - Displacement gradient matrix `∇u` (`2x2` or `3x3`) or displacement callback `u(x)`
 * @param pointOrOptions - Evaluation point `x` when `input` is a callback, or {@link SolidMechanicsStrainOptions}
 * @param maybeOptions - {@link SolidMechanicsStrainOptions} when `input` is a callback
 * @returns The {@link SolidMechanicsStrainResult} containing `tensor`, `voigt`, `principal`, `volumetric`, `deviatoric`, and `effective`
 */
export function SolidMechanicsStrain(
  input: NativeMatrixInput<number[][]>,
  options?: SolidMechanicsStrainOptions
): SolidMechanicsStrainResult;
export function SolidMechanicsStrain(
  field: (x: number[]) => number[],
  point: ScientificVector,
  options?: SolidMechanicsStrainOptions
): SolidMechanicsStrainResult;
export function SolidMechanicsStrain(
  input: NativeMatrixInput<number[][]> | ((x: number[]) => number[]),
  pointOrOptions?: ScientificVector | SolidMechanicsStrainOptions,
  maybeOptions?: SolidMechanicsStrainOptions
): SolidMechanicsStrainResult {
  let H: number[][];
  let options: SolidMechanicsStrainOptions;
  if (typeof input === 'function') {
    if (pointOrOptions === undefined) {
      throw new TypeError(
        'SolidMechanicsStrain: evaluation point is required when first argument is a displacement field'
      );
    }
    const point = vectorCoordinates('SolidMechanicsStrain', pointOrOptions as ScientificVector);
    if (!point.every(Number.isFinite)) {
      throw new RangeError('SolidMechanicsStrain: evaluation point must be finite');
    }
    options = maybeOptions ?? {};
    const step = options.step ?? 1e-5;
    if (typeof step !== 'number' || !Number.isFinite(step) || step <= 0) {
      throw new RangeError('SolidMechanicsStrain: step must be finite and positive');
    }
    H = displacementGradientAt('SolidMechanicsStrain', input, point, step);
  } else {
    H = nativeMatrixRows(input);
    options = (pointOrOptions as SolidMechanicsStrainOptions | undefined) ?? {};
  }

  const d = checkFiniteSquareTensor('SolidMechanicsStrain', 'displacementGradient', H);
  const model = options.model ?? 'linear';
  if (model !== 'linear' && model !== 'greenLagrange') {
    throw new TypeError(`SolidMechanicsStrain: model must be 'linear' or 'greenLagrange'`);
  }

  const tensor: number[][] = Array.from({ length: d }, (_, i) =>
    Array.from({ length: d }, (_, j) => {
      let val = 0.5 * (H[i][j] + H[j][i]);
      if (model === 'greenLagrange') {
        let quad = 0;
        for (let k = 0; k < d; k++) quad += H[k][i] * H[k][j];
        val += 0.5 * quad;
      }
      return val;
    })
  );

  const voigt =
    d === 2
      ? [tensor[0][0], tensor[1][1], 2 * tensor[0][1]]
      : [
          tensor[0][0],
          tensor[1][1],
          tensor[2][2],
          2 * tensor[1][2],
          2 * tensor[0][2],
          2 * tensor[0][1],
        ];

  let volumetric = 0;
  for (let i = 0; i < d; i++) volumetric += tensor[i][i];
  const meanStrain = volumetric / d;
  const deviatoric = tensor.map((row, i) => row.map((v, j) => (i === j ? v - meanStrain : v)));
  let devSq = 0;
  for (let i = 0; i < d; i++) {
    for (let j = 0; j < d; j++) devSq += deviatoric[i][j] * deviatoric[i][j];
  }
  const effective = Math.sqrt((2 / 3) * devSq);
  const principal = symmetricEigenvaluesDesc(tensor);

  return { tensor, voigt, volumetric, principal, deviatoric, effective, model };
}

// =============================================================================
// 4. VonMisesStress (Row 11)
// =============================================================================

/** Accepted stress input forms for {@link VonMisesStress}. */
export type VonMisesStressInput =
  NativeMatrixInput<number[][]> | ScientificVector | { tensor: number[][]; sigmaZZ?: number };

/** Options for {@link VonMisesStress}. */
export interface VonMisesStressOptions {
  /** Out-of-plane normal stress `σ_zz` for 2-D tensors or 3-component Voigt vectors (default `0`, plane stress). */
  sigmaZZ?: number;
}

/**
 * Compute the von Mises equivalent scalar stress `σ_v` (Wolfram Language `VonMisesStress`).
 *
 * Accepts:
 * - A symmetric `3x3` Cauchy stress tensor `σ`:
 *   `σ_v = sqrt(0.5 * [(σ_xx - σ_yy)² + (σ_yy - σ_zz)² + (σ_zz - σ_xx)² + 6(σ_xy² + σ_yz² + σ_zx²)])`
 * - A symmetric `2x2` plane stress tensor (with optional `options.sigmaZZ`, default `0`)
 * - A 6-component 3-D Voigt vector `[σ_xx, σ_yy, σ_zz, σ_yz, σ_xz, σ_xy]`
 * - A 3-component 2-D Voigt vector `[σ_xx, σ_yy, σ_xy]`
 * - A {@link SolidMechanicsStressResult} object exposing `{ tensor, sigmaZZ? }`
 *
 * @param stressInput - Stress tensor, Voigt vector, or {@link SolidMechanicsStressResult}
 * @param options - Optional {@link VonMisesStressOptions}
 * @returns The non-negative von Mises equivalent stress scalar `σ_v`
 */
export function VonMisesStress(
  stressInput: VonMisesStressInput,
  options: VonMisesStressOptions = {}
): number {
  if (stressInput === null || stressInput === undefined) {
    throw new TypeError('VonMisesStress: stress input is required');
  }

  let sxx: number;
  let syy: number;
  let szz: number;
  let syz = 0;
  let sxz = 0;
  let sxy = 0;

  let raw: unknown = stressInput;
  let defaultSzz = options.sigmaZZ;
  if (typeof stressInput === 'object' && !Array.isArray(stressInput) && 'tensor' in stressInput) {
    raw = stressInput.tensor;
    if (defaultSzz === undefined && typeof stressInput.sigmaZZ === 'number') {
      defaultSzz = stressInput.sigmaZZ;
    }
  }

  if (Array.isArray(raw) && raw.length > 0 && typeof raw[0] === 'number') {
    const v = vectorCoordinates('VonMisesStress', [...(raw as number[])]);
    if (!v.every(Number.isFinite)) {
      throw new RangeError('VonMisesStress: stress vector entries must be finite');
    }
    if (v.length === 6) {
      [sxx, syy, szz, syz, sxz, sxy] = v;
    } else if (v.length === 3) {
      [sxx, syy, sxy] = v;
      szz = defaultSzz ?? 0;
      if (!Number.isFinite(szz)) throw new RangeError('VonMisesStress: sigmaZZ must be finite');
    } else {
      throw new RangeError(
        `VonMisesStress: Voigt vector must have length 3 (2-D) or 6 (3-D), got ${v.length}`
      );
    }
  } else {
    const M = nativeMatrixRows(raw as NativeMatrixInput<number[][]>);
    const d = checkFiniteSquareTensor('VonMisesStress', 'stress', M);
    checkSymmetricTensor('VonMisesStress', 'stress', M);
    if (d === 3) {
      sxx = M[0][0];
      syy = M[1][1];
      szz = M[2][2];
      sxy = M[0][1];
      sxz = M[0][2];
      syz = M[1][2];
    } else {
      sxx = M[0][0];
      syy = M[1][1];
      sxy = M[0][1];
      szz = defaultSzz ?? 0;
      if (!Number.isFinite(szz)) throw new RangeError('VonMisesStress: sigmaZZ must be finite');
    }
  }

  const d1 = sxx - syy;
  const d2 = syy - szz;
  const d3 = szz - sxx;
  const shear = sxy * sxy + syz * syz + sxz * sxz;
  return Math.sqrt(0.5 * (d1 * d1 + d2 * d2 + d3 * d3) + 3 * shear);
}

// =============================================================================
// 5. SolidMechanicsStress (Row 5)
// =============================================================================

/** Isotropic or general linear-elastic material parameters for {@link SolidMechanicsStress}. */
export interface SolidMechanicsMaterial {
  /** Young's modulus `E > 0`. */
  youngModulus?: number;
  /** Poisson's ratio `ν` (`-1 < ν < 0.5` in 3-D / plane strain; `-1 < ν < 1` in plane stress). */
  poissonRatio?: number;
  /** Lamé first parameter `λ`. */
  lambda?: number;
  /** Lamé second parameter / shear modulus `μ = G > 0`. */
  mu?: number;
  /** Bulk modulus `K > 0`. */
  bulkModulus?: number;
  /** Shear modulus `G > 0` (alias for `mu`). */
  shearModulus?: number;
  /** Explicit symmetric Voigt stiffness matrix `C` (`3x3` for 2-D or `6x6` for 3-D). */
  stiffnessMatrix?: NativeMatrixInput<number[][]>;
  /** Optional coefficient of linear thermal expansion `α`. */
  thermalExpansion?: number;
  /** Optional temperature change `ΔT` (applied as thermal strain `α ΔT I`). */
  deltaT?: number;
}

/** Options for {@link SolidMechanicsStress}. */
export interface SolidMechanicsStressOptions {
  /** Constitutive reduction for 2-D inputs: `'planeStress'` (default for 2-D), `'planeStrain'`, or `'3d'`. */
  planeCondition?: 'planeStress' | 'planeStrain' | '3d';
  /** If `true`, treat the input matrix as a displacement gradient `∇u` rather than a strain tensor `ε`. */
  fromDisplacementGradient?: boolean;
  /** Strain model when `fromDisplacementGradient` is `true` (default `'linear'`). */
  strainModel?: 'linear' | 'greenLagrange';
}

/** Cauchy stress tensor and invariants returned by {@link SolidMechanicsStress}. */
export interface SolidMechanicsStressResult {
  /** Symmetric Cauchy stress tensor (`2x2` or `3x3`). */
  tensor: number[][];
  /**
   * Voigt stress vector:
   * - 2-D: `[σ_xx, σ_yy, σ_xy]`
   * - 3-D: `[σ_xx, σ_yy, σ_zz, σ_yz, σ_xz, σ_xy]`
   */
  voigt: number[];
  /** Out-of-plane normal stress `σ_zz` (`0` in plane stress, `ν(σ_xx + σ_yy)` in plane strain, `σ[2][2]` in 3-D). */
  sigmaZZ: number;
  /** Principal stresses sorted descending (`σ_1 >= σ_2 >= σ_3`). */
  principal: number[];
  /** Hydrostatic / mean stress `p = (σ_xx + σ_yy + σ_zz) / 3`. */
  hydrostatic: number;
  /** Deviatoric stress tensor `s = σ − p I` (`2x2` or `3x3`). */
  deviatoric: number[][];
  /** von Mises equivalent stress `σ_v`. */
  vonMises: number;
  /** Tresca maximum shear stress `σ_1 − σ_3`. */
  tresca: number;
}

function resolveIsotropicConstants(
  mat: SolidMechanicsMaterial,
  planeCondition: 'planeStress' | 'planeStrain' | '3d'
): { E: number; nu: number; lambda: number; mu: number } {
  const E = mat.youngModulus;
  const nu = mat.poissonRatio;
  if (E !== undefined && nu !== undefined) {
    if (!Number.isFinite(E) || E <= 0) {
      throw new RangeError('SolidMechanicsStress: youngModulus must be finite and positive');
    }
    const maxNu = planeCondition === 'planeStress' ? 1 : 0.5;
    if (!Number.isFinite(nu) || !(nu > -1 && nu < maxNu)) {
      throw new RangeError(
        `SolidMechanicsStress: poissonRatio must lie in (-1, ${maxNu}) for ${planeCondition}`
      );
    }
    const mu = E / (2 * (1 + nu));
    const lambda =
      planeCondition === 'planeStress'
        ? (E * nu) / (1 - nu * nu)
        : (E * nu) / ((1 + nu) * (1 - 2 * nu));
    return { E, nu, lambda, mu };
  }

  const muRaw = mat.mu ?? mat.shearModulus;
  if (mat.lambda !== undefined && muRaw !== undefined) {
    const lam = mat.lambda;
    if (!Number.isFinite(lam) || !Number.isFinite(muRaw) || muRaw <= 0) {
      throw new RangeError('SolidMechanicsStress: lambda must be finite and mu must be positive');
    }
    if (3 * lam + 2 * muRaw <= 0) {
      throw new RangeError('SolidMechanicsStress: 3*lambda + 2*mu must be positive');
    }
    const nuOut = lam / (2 * (lam + muRaw));
    const Eout = (muRaw * (3 * lam + 2 * muRaw)) / (lam + muRaw);
    return { E: Eout, nu: nuOut, lambda: lam, mu: muRaw };
  }

  if (mat.bulkModulus !== undefined && muRaw !== undefined) {
    const K = mat.bulkModulus;
    if (!Number.isFinite(K) || K <= 0 || !Number.isFinite(muRaw) || muRaw <= 0) {
      throw new RangeError('SolidMechanicsStress: bulkModulus and shearModulus must be positive');
    }
    const lam = K - (2 / 3) * muRaw;
    const Eout = (9 * K * muRaw) / (3 * K + muRaw);
    const nuOut = (3 * K - 2 * muRaw) / (2 * (3 * K + muRaw));
    return { E: Eout, nu: nuOut, lambda: lam, mu: muRaw };
  }

  throw new TypeError(
    'SolidMechanicsStress: material must provide { youngModulus, poissonRatio }, { lambda, mu }, { bulkModulus, shearModulus }, or { stiffnessMatrix }'
  );
}

/**
 * Compute the Cauchy stress tensor and invariants from a strain tensor (or strain result) under
 * isotropic or anisotropic linear elasticity (Wolfram Language `SolidMechanicsStress`).
 *
 * Supports:
 * - 3-D Hooke's law: `σ = λ tr(ε) I + 2 μ ε`
 * - 2-D plane stress (`σ_zz = 0`) and 2-D plane strain (`σ_zz = ν(σ_xx + σ_yy)`)
 * - General anisotropic Voigt stiffness matrix `C` (`3x3` for 2-D or `6x6` for 3-D)
 * - Optional thermoelastic strain shift `ε_mech = ε − α ΔT I`
 *
 * @param strainInput - Symmetric strain tensor (`2x2` or `3x3`), {@link SolidMechanicsStrainResult}, or displacement gradient (with `options.fromDisplacementGradient: true`)
 * @param material - Elastic material parameters ({@link SolidMechanicsMaterial})
 * @param options - Optional {@link SolidMechanicsStressOptions}
 * @returns The {@link SolidMechanicsStressResult} containing `tensor`, `voigt`, `principal`, `hydrostatic`, `deviatoric`, `vonMises`, and `tresca`
 */
export function SolidMechanicsStress(
  strainInput: NativeMatrixInput<number[][]> | SolidMechanicsStrainResult,
  material: SolidMechanicsMaterial,
  options: SolidMechanicsStressOptions = {}
): SolidMechanicsStressResult {
  if (typeof material !== 'object' || material === null) {
    throw new TypeError('SolidMechanicsStress: material must be an object');
  }

  let eps: number[][];
  if (
    typeof strainInput === 'object' &&
    strainInput !== null &&
    !Array.isArray(strainInput) &&
    'tensor' in strainInput
  ) {
    eps = strainInput.tensor.map((r) => r.slice());
  } else if (options.fromDisplacementGradient) {
    eps = SolidMechanicsStrain(strainInput, { model: options.strainModel ?? 'linear' }).tensor;
  } else {
    eps = nativeMatrixRows(strainInput);
    checkSymmetricTensor('SolidMechanicsStress', 'strain', eps);
  }
  const d = checkFiniteSquareTensor('SolidMechanicsStress', 'strain', eps);

  // Subtract isotropic thermal strain α ΔT I when specified
  const thermal =
    material.thermalExpansion !== undefined && material.deltaT !== undefined
      ? material.thermalExpansion * material.deltaT
      : 0;
  if (!Number.isFinite(thermal)) {
    throw new RangeError('SolidMechanicsStress: thermalExpansion * deltaT must be finite');
  }
  const epsMech = eps.map((row, i) => row.map((v, j) => (i === j ? v - thermal : v)));

  const planeCondition = options.planeCondition ?? (d === 3 ? '3d' : 'planeStress');
  if (d === 3 && planeCondition !== '3d') {
    throw new RangeError('SolidMechanicsStress: 3x3 strain tensor requires planeCondition="3d"');
  }

  let tensor: number[][];
  let voigt: number[];
  let sigmaZZ: number;

  if (material.stiffnessMatrix !== undefined) {
    const C = nativeMatrixRows(material.stiffnessMatrix);
    const expectedDim = d === 2 ? 3 : 6;
    if (
      C.length !== expectedDim ||
      C.some((r) => r.length !== expectedDim || !r.every(Number.isFinite))
    ) {
      throw new RangeError(
        `SolidMechanicsStress: stiffnessMatrix must be a finite ${expectedDim}x${expectedDim} matrix`
      );
    }
    const eVoigt =
      d === 2
        ? [epsMech[0][0], epsMech[1][1], 2 * epsMech[0][1]]
        : [
            epsMech[0][0],
            epsMech[1][1],
            epsMech[2][2],
            2 * epsMech[1][2],
            2 * epsMech[0][2],
            2 * epsMech[0][1],
          ];
    voigt = C.map((row) => row.reduce((acc, v, j) => acc + v * eVoigt[j], 0));
    if (d === 2) {
      tensor = [
        [voigt[0], voigt[2]],
        [voigt[2], voigt[1]],
      ];
      sigmaZZ = 0;
    } else {
      tensor = [
        [voigt[0], voigt[5], voigt[4]],
        [voigt[5], voigt[1], voigt[3]],
        [voigt[4], voigt[3], voigt[2]],
      ];
      sigmaZZ = voigt[2];
    }
  } else {
    const { E, nu, lambda, mu } = resolveIsotropicConstants(material, planeCondition);
    if (d === 3) {
      const tr = epsMech[0][0] + epsMech[1][1] + epsMech[2][2];
      tensor = epsMech.map((row, i) =>
        row.map((v, j) => (i === j ? lambda * tr + 2 * mu * v : 2 * mu * v))
      );
      voigt = [tensor[0][0], tensor[1][1], tensor[2][2], tensor[1][2], tensor[0][2], tensor[0][1]];
      sigmaZZ = tensor[2][2];
    } else if (planeCondition === 'planeStress') {
      const c = E / (1 - nu * nu);
      const sxx = c * (epsMech[0][0] + nu * epsMech[1][1]);
      const syy = c * (nu * epsMech[0][0] + epsMech[1][1]);
      const sxy = 2 * mu * epsMech[0][1];
      tensor = [
        [sxx, sxy],
        [sxy, syy],
      ];
      voigt = [sxx, syy, sxy];
      sigmaZZ = 0;
    } else {
      // Plane strain: ε_zz = 0, σ_zz = ν (σ_xx + σ_yy) − E α ΔT
      const tr2 = epsMech[0][0] + epsMech[1][1];
      const sxx = lambda * (tr2 - thermal) + 2 * mu * epsMech[0][0];
      const syy = lambda * (tr2 - thermal) + 2 * mu * epsMech[1][1];
      const sxy = 2 * mu * epsMech[0][1];
      tensor = [
        [sxx, sxy],
        [sxy, syy],
      ];
      voigt = [sxx, syy, sxy];
      sigmaZZ = lambda * (tr2 - thermal) - 2 * mu * thermal;
    }
  }

  const tensor3: number[][] =
    d === 3
      ? tensor
      : [
          [tensor[0][0], tensor[0][1], 0],
          [tensor[1][0], tensor[1][1], 0],
          [0, 0, sigmaZZ],
        ];
  const hydrostatic = (tensor3[0][0] + tensor3[1][1] + tensor3[2][2]) / 3;
  const deviatoric = tensor.map((row, i) => row.map((v, j) => (i === j ? v - hydrostatic : v)));
  const principal = symmetricEigenvaluesDesc(tensor3);
  const vonMises = VonMisesStress(tensor3);
  const tresca = principal[0] - principal[principal.length - 1];

  return { tensor, voigt, sigmaZZ, principal, hydrostatic, deviatoric, vonMises, tresca };
}

/**
 * Wolfram-compatible PDE components for magnetic fields and solid mechanics:
 * `MagneticPDEComponent`, `MagnetostaticPDEComponent` and
 * `SolidMechanicsPDEComponent`.
 *
 * @packageDocumentation
 */

import type {
  PDECoeffCallback,
  PDECoeffValue,
  PDECoefficientsOptions,
  PDEComponentDescriptor,
} from '../pde-core/types.js';
import { assertFiniteNumber, assertPositiveNumber } from '../pde-core/validation.js';
import { assertKnownParameters } from './pde-boundary-fluxes.js';
import {
  buildPDEComponent,
  mapScalarCoefficient,
  timeDerivativeTerm,
} from './pde-scalar-components.js';
import { ReactionPDETerm, SourcePDETerm, assertPDECoefficient } from './pde-source-terms.js';
import {
  DiffusionPDETerm,
  formatVarName,
  normalizePDEVariables,
  type PDEVariableSpec,
  type PDEVariablesInput,
} from './pde-terms.js';

/** Vacuum permeability `μ0` in H/m (CODATA 2018). */
const VACUUM_PERMEABILITY = 1.25663706212e-6;

/** Number of space dimensions of a field component; only 2 and 3 exist. */
function spaceDimension(fn: string, v: PDEVariableSpec): 2 | 3 {
  const dim = v.independent.length;
  if (dim !== 2 && dim !== 3) {
    throw new RangeError(`${fn}: expected 2 or 3 independent variables (got ${dim})`);
  }
  return dim;
}

/** Widen a coefficient to a vector of `size`, with zeros after the given components. */
function padVector(
  fn: string,
  name: string,
  value: PDECoeffValue,
  components: number,
  size: number
): PDECoeffValue {
  const pad = (raw: number | number[] | number[][]): number[] => {
    const list = typeof raw === 'number' ? [raw] : raw;
    if (
      !list.every((x): x is number => typeof x === 'number') ||
      (list.length !== components && list.length !== size)
    ) {
      throw new RangeError(`${fn}: ${name} must have ${components} component(s)`);
    }
    return list.concat(new Array<number>(size - list.length).fill(0));
  };
  if (typeof value !== 'function') {
    const out = pad(value);
    return size === 1 ? out[0] : out;
  }
  if (size === 1) return value;
  const callback: PDECoeffCallback = (location, state) => pad(value(location, state));
  return callback;
}

/** Parameters accepted by {@link MagneticPDEComponent}. */
export interface PDEMagneticParams {
  /** Relative permeability `μr` (default `1`): a number, or in 2-D also a callback. */
  RelativePermeability?: PDECoeffValue;
  /** Vacuum permeability `μ0` in H/m (default `1.25663706212e-6`). */
  VacuumPermeability?: number;
  /** External current density: `J_z` in 2-D, `[Jx, Jy, Jz]` in 3-D (default `0`). */
  ExternalCurrentSource?: PDECoeffValue;
  /** Electrical conductivity `σ` (default `1`); needs a time variable or `Frequency`. */
  ElectricalConductivity?: number;
  /** Angular frequency `ω` in rad/s of a time-harmonic field. */
  Frequency?: number;
}

/**
 * Create a Wolfram `MagneticPDEComponent[vars, pars]` operator for the magnetic
 * vector potential `A` with `B = ∇×A`:
 * - 2-D: `σ ∂A_z/∂t - ∇·(ν ∇A_z) - J_z = 0`, with `ν = 1 / (μ0 μr)`
 * - 3-D: `σ ∂A/∂t - ν ∇²A - J = 0`, three equations. This is `∇×(ν ∇×A)` in the
 *   Coulomb gauge for a constant `ν`; a `μr` callback is a `RangeError` in 3-D.
 * - `Frequency` (no time variable): `σ ∂/∂t` becomes `iωσ`, and the equations are
 *   doubled into real parts followed by imaginary parts.
 */
export function MagneticPDEComponent(
  vars: PDEVariablesInput,
  pars: PDEMagneticParams = {}
): PDEComponentDescriptor {
  const fn = 'MagneticPDEComponent';
  const v = normalizePDEVariables(fn, vars);
  assertKnownParameters(fn, pars, [
    'RelativePermeability',
    'VacuumPermeability',
    'ExternalCurrentSource',
    'ElectricalConductivity',
    'Frequency',
  ]);
  const dim = spaceDimension(fn, v);
  const mu0 = assertPositiveNumber(
    fn,
    'VacuumPermeability',
    pars.VacuumPermeability ?? VACUUM_PERMEABILITY
  );
  const mur = assertPDECoefficient(fn, 'RelativePermeability', pars.RelativePermeability ?? 1);
  if (dim === 3 && typeof mur !== 'number') {
    throw new RangeError(`${fn}: RelativePermeability must be a constant in 3-D`);
  }
  const reluctivity = mapScalarCoefficient(
    fn,
    'RelativePermeability',
    mur,
    (x) => 1 / (mu0 * assertPositiveNumber(fn, 'RelativePermeability', x))
  );
  const { Frequency } = pars;
  if (Frequency !== undefined && v.time !== undefined) {
    throw new TypeError(`${fn}: give either a time variable or Frequency`);
  }
  const dynamic = v.time !== undefined || Frequency !== undefined;
  if (!dynamic && pars.ElectricalConductivity !== undefined) {
    throw new TypeError(`${fn}: ElectricalConductivity needs a time variable or Frequency`);
  }
  const sigma = assertFiniteNumber(fn, 'ElectricalConductivity', pars.ElectricalConductivity ?? 1);
  if (sigma < 0) throw new RangeError(`${fn}: ElectricalConductivity must not be negative`);
  const components = dim === 2 ? 1 : 3;
  const size = Frequency === undefined ? components : 2 * components;
  const current = assertPDECoefficient(
    fn,
    'ExternalCurrentSource',
    pars.ExternalCurrentSource ?? new Array<number>(components).fill(0)
  );
  const f = padVector(fn, 'ExternalCurrentSource', current, components, size);
  const terms = [DiffusionPDETerm(v, reluctivity), SourcePDETerm(v, f)];
  const coefficients: PDECoefficientsOptions = { m: 0, d: 0, c: reluctivity, a: 0, f };
  if (v.time !== undefined) {
    coefficients.d = sigma;
    terms.unshift(timeDerivativeTerm(v, 1, sigma));
  }
  if (Frequency !== undefined) {
    const coupling = assertFiniteNumber(fn, 'Frequency', Frequency) * sigma;
    const a = Array.from({ length: size }, (_, i) =>
      Array.from({ length: size }, (_, j) =>
        j === i + components ? -coupling : j === i - components ? coupling : 0
      )
    );
    coefficients.a = a;
    terms.push(ReactionPDETerm(v, a));
  }
  return buildPDEComponent(
    fn,
    v,
    {
      RelativePermeability: mur,
      VacuumPermeability: mu0,
      ExternalCurrentSource: current,
      ElectricalConductivity: dynamic ? sigma : undefined,
      Frequency,
    },
    terms,
    coefficients,
    size
  );
}

/** Parameters accepted by {@link MagnetostaticPDEComponent}. */
export interface PDEMagnetostaticParams {
  /** Relative permeability `μr` (default `1`): scalar, tensor or callback. */
  RelativePermeability?: PDECoeffValue;
  /** Vacuum permeability `μ0` in H/m (default `1.25663706212e-6`). */
  VacuumPermeability?: number;
  /** Magnetic charge density `ρ_m = -μ0 ∇·M` of a magnetization `M` (default `0`). */
  MagneticChargeDensity?: PDECoeffValue;
}

/**
 * Create a Wolfram `MagnetostaticPDEComponent[vars, pars]` operator for the
 * magnetic scalar potential of a current-free region, `H = -∇V_m`:
 * `-∇·(μ0 μr ∇V_m) - ρ_m = 0`.
 */
export function MagnetostaticPDEComponent(
  vars: PDEVariablesInput,
  pars: PDEMagnetostaticParams = {}
): PDEComponentDescriptor {
  const fn = 'MagnetostaticPDEComponent';
  const v = normalizePDEVariables(fn, vars);
  assertKnownParameters(fn, pars, [
    'RelativePermeability',
    'VacuumPermeability',
    'MagneticChargeDensity',
  ]);
  const mu0 = assertPositiveNumber(
    fn,
    'VacuumPermeability',
    pars.VacuumPermeability ?? VACUUM_PERMEABILITY
  );
  const mur = assertPDECoefficient(fn, 'RelativePermeability', pars.RelativePermeability ?? 1);
  const scale = (raw: number | number[] | number[][]): number | number[] | number[][] => {
    if (typeof raw === 'number') return mu0 * raw;
    return raw.map((x) => (typeof x === 'number' ? mu0 * x : x.map((y) => mu0 * y))) as
      number[] | number[][];
  };
  const c: PDECoeffValue =
    typeof mur === 'function' ? (location, state) => scale(mur(location, state)) : scale(mur);
  const f = assertPDECoefficient(fn, 'MagneticChargeDensity', pars.MagneticChargeDensity ?? 0);
  return buildPDEComponent(
    fn,
    v,
    { RelativePermeability: mur, VacuumPermeability: mu0, MagneticChargeDensity: f },
    f === 0 ? [DiffusionPDETerm(v, c)] : [DiffusionPDETerm(v, c), SourcePDETerm(v, f)],
    { m: 0, d: 0, c, a: 0, f }
  );
}

/** Parameters accepted by {@link SolidMechanicsPDEComponent}. */
export interface PDESolidMechanicsParams {
  /** Young's modulus `E`, with `PoissonRatio`. */
  YoungModulus?: number;
  /** Poisson's ratio `ν`, `-1 < ν < 0.5`. */
  PoissonRatio?: number;
  /** Lamé parameter `λ`, with `ShearModulus`. */
  LameParameter?: number;
  /** Bulk modulus `K`, with `ShearModulus`. */
  BulkModulus?: number;
  /** Shear modulus `G`, with `LameParameter` or `BulkModulus`. */
  ShearModulus?: number;
  /** Mass density `ρ` (default `1`); used with a time variable. */
  MassDensity?: number;
  /** 2-D formulation (default `'PlaneStress'`). */
  SolidMechanicsModelForm?: 'PlaneStress' | 'PlaneStrain';
  /** Body force per volume, one component per axis (default zeros). */
  BodyForce?: PDECoeffValue;
}

/** Young's modulus and Poisson's ratio from one of the three accepted pairs of constants. */
function elasticConstants(fn: string, pars: PDESolidMechanicsParams): [number, number] {
  const { YoungModulus, PoissonRatio, LameParameter, BulkModulus, ShearModulus } = pars;
  const given = [YoungModulus, PoissonRatio, LameParameter, BulkModulus, ShearModulus].filter(
    (x) => x !== undefined
  ).length;
  if (given !== 2) {
    throw new TypeError(
      `${fn}: give exactly one pair: YoungModulus and PoissonRatio, LameParameter and ShearModulus, or BulkModulus and ShearModulus`
    );
  }
  let young: number;
  let poisson: number;
  if (YoungModulus !== undefined && PoissonRatio !== undefined) {
    young = assertPositiveNumber(fn, 'YoungModulus', YoungModulus);
    poisson = assertFiniteNumber(fn, 'PoissonRatio', PoissonRatio);
  } else if (ShearModulus !== undefined && LameParameter !== undefined) {
    const g = assertPositiveNumber(fn, 'ShearModulus', ShearModulus);
    const lambda = assertFiniteNumber(fn, 'LameParameter', LameParameter);
    young = (g * (3 * lambda + 2 * g)) / (lambda + g);
    poisson = lambda / (2 * (lambda + g));
  } else if (ShearModulus !== undefined && BulkModulus !== undefined) {
    const g = assertPositiveNumber(fn, 'ShearModulus', ShearModulus);
    const k = assertPositiveNumber(fn, 'BulkModulus', BulkModulus);
    young = (9 * k * g) / (3 * k + g);
    poisson = (3 * k - 2 * g) / (2 * (3 * k + g));
  } else {
    throw new TypeError(`${fn}: the two given elastic constants are not a supported pair`);
  }
  if (!(poisson > -1) || !(poisson < 0.5)) {
    throw new RangeError(`${fn}: Poisson's ratio must be in (-1, 0.5) (got ${poisson})`);
  }
  return [young, poisson];
}

/**
 * Create a Wolfram `SolidMechanicsPDEComponent[vars, pars]` operator for small
 * displacements of a linear isotropic solid: `ρ ∂²u/∂t² - ∇·σ(u) - F = 0`.
 *
 * `toCoefficients()` carries the elastic constants in `Elasticity`, which
 * `specifyCoefficients` applies to the model (`createpde(2)` or `createpde(3)`).
 * `terms` holds the inertia and body force terms; the stress term appears in
 * `symbolicForm` only.
 */
export function SolidMechanicsPDEComponent(
  vars: PDEVariablesInput,
  pars: PDESolidMechanicsParams
): PDEComponentDescriptor {
  const fn = 'SolidMechanicsPDEComponent';
  const v = normalizePDEVariables(fn, vars);
  assertKnownParameters(fn, pars, [
    'YoungModulus',
    'PoissonRatio',
    'LameParameter',
    'BulkModulus',
    'ShearModulus',
    'MassDensity',
    'SolidMechanicsModelForm',
    'BodyForce',
  ]);
  const dim = spaceDimension(fn, v);
  if (Array.isArray(v.dependent) && v.dependent.length !== dim) {
    throw new RangeError(`${fn}: expected ${dim} displacement variables`);
  }
  const [young, poisson] = elasticConstants(fn, pars);
  const rho = assertPositiveNumber(fn, 'MassDensity', pars.MassDensity ?? 1);
  const form = pars.SolidMechanicsModelForm;
  if (form !== undefined && form !== 'PlaneStress' && form !== 'PlaneStrain') {
    throw new TypeError(`${fn}: SolidMechanicsModelForm must be 'PlaneStress' or 'PlaneStrain'`);
  }
  if (form !== undefined && dim === 3) {
    throw new TypeError(`${fn}: SolidMechanicsModelForm applies to 2-D only`);
  }
  const f = padVector(
    fn,
    'BodyForce',
    assertPDECoefficient(fn, 'BodyForce', pars.BodyForce ?? new Array<number>(dim).fill(0)),
    dim,
    dim
  );
  const transient = v.time !== undefined;
  const terms = [SourcePDETerm(v, f)];
  if (transient) terms.unshift(timeDerivativeTerm(v, 2, rho));
  const coords = `{${v.independent.join(', ')}}`;
  const stress = `Inactive[Div][-SolidMechanicsStress[${formatVarName(v.dependent)}, ${coords}], ${coords}]`;
  return buildPDEComponent(
    fn,
    v,
    {
      YoungModulus: young,
      PoissonRatio: poisson,
      MassDensity: rho,
      SolidMechanicsModelForm: dim === 3 ? undefined : (form ?? 'PlaneStress'),
      BodyForce: f,
    },
    terms,
    {
      m: transient ? rho : 0,
      d: 0,
      c: 1,
      a: 0,
      f,
      Elasticity: {
        YoungsModulus: young,
        PoissonsRatio: poisson,
        MassDensity: rho,
        PlaneType: form === 'PlaneStrain' ? 'planeStrain' : 'planeStress',
      },
    },
    dim,
    [stress, ...terms.map((t) => t.symbolicForm)].join(' + ')
  );
}

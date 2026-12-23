/**
 * Wolfram-compatible PDE components for scalar transport and wave problems:
 * `PoissonPDEComponent`, `MassTransportPDEComponent`, `WavePDEComponent` and
 * `SchrodingerPDEComponent`.
 *
 * Every component gives the coefficients of
 * `m ∂²u/∂t² + d ∂u/∂t - ∇·(c ∇u) + v·∇u + a u = f` through `toCoefficients()`.
 *
 * @packageDocumentation
 */

import type {
  PDECoeffCallback,
  PDECoeffValue,
  PDECoefficientsOptions,
  PDEComponentDescriptor,
  PDETermDescriptor,
} from '../pde-core/types.js';
import { assertFiniteNumberArray, assertPositiveNumber } from '../pde-core/validation.js';
import {
  assertKnownParameters,
  assertModelForm,
  type PDEBoundaryVector,
  type PDEMassTransportModelForm,
} from './pde-boundary-fluxes.js';
import { ReactionPDETerm, SourcePDETerm, assertPDECoefficient } from './pde-source-terms.js';
import {
  ConservativeConvectionPDETerm,
  ConvectionPDETerm,
  DerivativePDETerm,
  DiffusionPDETerm,
  normalizePDEVariables,
  type PDEVariableSpec,
  type PDEVariablesInput,
} from './pde-terms.js';

/** Assemble a component descriptor; the symbolic form is the sum of the terms, equal to zero. */
export function buildPDEComponent(
  kind: PDEComponentDescriptor['kind'],
  variables: PDEVariableSpec,
  parameters: Readonly<Record<string, unknown>>,
  terms: readonly PDETermDescriptor[],
  coefficients: PDECoefficientsOptions,
  numEquations = 1,
  symbolicForm = terms.map((t) => t.symbolicForm).join(' + ')
): PDEComponentDescriptor {
  return {
    kind,
    variables,
    parameters,
    terms,
    coefficients,
    numEquations,
    symbolicForm,
    toCoefficients: () => ({ ...coefficients }),
  };
}

/** Time derivative term of the given order. */
export function timeDerivativeTerm(
  v: PDEVariableSpec,
  order: 1 | 2,
  coefficient: PDECoeffValue
): PDETermDescriptor {
  return DerivativePDETerm(v, [order, ...v.independent.map(() => 0)], coefficient);
}

/** Apply `transform` to a scalar coefficient, now or at each evaluation of a callback. */
export function mapScalarCoefficient(
  fn: string,
  name: string,
  value: PDECoeffValue,
  transform: (x: number) => number
): number | PDECoeffCallback {
  if (typeof value === 'number') return transform(value);
  if (typeof value !== 'function') {
    throw new TypeError(`${fn}: ${name} must be a number or a callback that returns a number`);
  }
  return (location, state) => {
    const x = value(location, state);
    if (typeof x !== 'number') throw new TypeError(`${fn}: ${name} must return a number`);
    return transform(x);
  };
}

const isZero = (c: PDECoeffValue): boolean => c === 0;

/** Parameters accepted by {@link PoissonPDEComponent}. */
export interface PDEPoissonParams {
  /** Source `f` (default `1`). */
  PoissonSourceTerm?: PDECoeffValue;
}

/** Create a Wolfram `PoissonPDEComponent[vars, pars]` operator: `-∇²u - f = 0`. */
export function PoissonPDEComponent(
  vars: PDEVariablesInput,
  pars: PDEPoissonParams = {}
): PDEComponentDescriptor {
  const fn = 'PoissonPDEComponent';
  const v = normalizePDEVariables(fn, vars);
  assertKnownParameters(fn, pars, ['PoissonSourceTerm']);
  const f = assertPDECoefficient(fn, 'PoissonSourceTerm', pars.PoissonSourceTerm ?? 1);
  return buildPDEComponent(
    fn,
    v,
    { PoissonSourceTerm: f },
    [DiffusionPDETerm(v, 1), SourcePDETerm(v, f)],
    { m: 0, d: 0, c: 1, a: 0, f }
  );
}

/** Parameters accepted by {@link MassTransportPDEComponent}. */
export interface PDEMassTransportParams {
  /** Diffusion coefficient `D` (default `1`): scalar, tensor or callback. */
  DiffusionCoefficient?: PDECoeffValue;
  /** Convection velocity `v` (default: no convection). */
  MassConvectionVelocity?: PDEBoundaryVector;
  /** Reaction rate `R` in `R c`; a positive value consumes the species (default `0`). */
  MassReactionRate?: PDECoeffValue;
  /** Source `S` (default `0`). */
  MassSource?: PDECoeffValue;
  /** Form of the convection term (default `'NonConservative'`). */
  ModelForm?: PDEMassTransportModelForm;
}

/**
 * Create a Wolfram `MassTransportPDEComponent[vars, pars]` operator for a dilute species:
 * - `ModelForm: 'NonConservative'`: `∂c/∂t - ∇·(D ∇c) + v·∇c + R c - S = 0`
 * - `ModelForm: 'Conservative'`: `∂c/∂t + ∇·(-D ∇c + v c) + R c - S = 0`
 *
 * The time derivative is present when `vars` names a time variable.
 */
export function MassTransportPDEComponent(
  vars: PDEVariablesInput,
  pars: PDEMassTransportParams = {}
): PDEComponentDescriptor {
  const fn = 'MassTransportPDEComponent';
  const v = normalizePDEVariables(fn, vars);
  assertKnownParameters(fn, pars, [
    'DiffusionCoefficient',
    'MassConvectionVelocity',
    'MassReactionRate',
    'MassSource',
    'ModelForm',
  ]);
  const form = assertModelForm(fn, pars.ModelForm);
  const c = assertPDECoefficient(fn, 'DiffusionCoefficient', pars.DiffusionCoefficient ?? 1);
  const a = assertPDECoefficient(fn, 'MassReactionRate', pars.MassReactionRate ?? 0);
  const f = assertPDECoefficient(fn, 'MassSource', pars.MassSource ?? 0);
  const rawVelocity = pars.MassConvectionVelocity;
  let velocity: PDECoefficientsOptions['convection'];
  if (typeof rawVelocity === 'function') velocity = rawVelocity;
  else if (rawVelocity !== undefined) {
    velocity = assertFiniteNumberArray(fn, 'MassConvectionVelocity', rawVelocity);
    if (velocity.length !== v.independent.length) {
      throw new RangeError(
        `${fn}: MassConvectionVelocity must have ${v.independent.length} components`
      );
    }
  }
  const terms: PDETermDescriptor[] = [];
  if (v.time !== undefined) terms.push(timeDerivativeTerm(v, 1, 1));
  terms.push(DiffusionPDETerm(v, c));
  if (velocity !== undefined) {
    terms.push(
      form === 'Conservative'
        ? ConservativeConvectionPDETerm(v, velocity)
        : ConvectionPDETerm(v, velocity)
    );
  }
  if (!isZero(a)) terms.push(ReactionPDETerm(v, a));
  if (!isZero(f)) terms.push(SourcePDETerm(v, f));
  return buildPDEComponent(
    fn,
    v,
    {
      DiffusionCoefficient: c,
      MassConvectionVelocity: rawVelocity,
      MassReactionRate: a,
      MassSource: f,
      ModelForm: form,
    },
    terms,
    {
      m: 0,
      d: v.time === undefined ? 0 : 1,
      c,
      a,
      f,
      convection: velocity,
      conservativeConvection: form === 'Conservative',
    }
  );
}

/** Parameters accepted by {@link WavePDEComponent}. */
export interface PDEWaveParams {
  /** Propagation speed `c` (default `1`): a number or a callback. */
  WavePropagationSpeed?: PDECoeffValue;
  /** Damping `γ` in `γ ∂u/∂t` (default `0`). */
  DampingCoefficient?: PDECoeffValue;
  /** Source `f` (default `0`). */
  WaveSource?: PDECoeffValue;
}

/**
 * Create a Wolfram `WavePDEComponent[vars, pars]` operator:
 * `∂²u/∂t² + γ ∂u/∂t - ∇·(c² ∇u) - f = 0`. `vars` must name a time variable.
 */
export function WavePDEComponent(
  vars: PDEVariablesInput,
  pars: PDEWaveParams = {}
): PDEComponentDescriptor {
  const fn = 'WavePDEComponent';
  const v = normalizePDEVariables(fn, vars);
  if (v.time === undefined) throw new TypeError(`${fn}: vars must name a time variable`);
  assertKnownParameters(fn, pars, ['WavePropagationSpeed', 'DampingCoefficient', 'WaveSource']);
  const speed = assertPDECoefficient(fn, 'WavePropagationSpeed', pars.WavePropagationSpeed ?? 1);
  const c = mapScalarCoefficient(fn, 'WavePropagationSpeed', speed, (x) => x * x);
  const d = assertPDECoefficient(fn, 'DampingCoefficient', pars.DampingCoefficient ?? 0);
  const f = assertPDECoefficient(fn, 'WaveSource', pars.WaveSource ?? 0);
  const terms = [timeDerivativeTerm(v, 2, 1)];
  if (!isZero(d)) terms.push(timeDerivativeTerm(v, 1, d));
  terms.push(DiffusionPDETerm(v, c));
  if (!isZero(f)) terms.push(SourcePDETerm(v, f));
  return buildPDEComponent(
    fn,
    v,
    { WavePropagationSpeed: speed, DampingCoefficient: d, WaveSource: f },
    terms,
    { m: 1, d, c, a: 0, f }
  );
}

/** Parameters accepted by {@link SchrodingerPDEComponent}. */
export interface PDESchrodingerParams {
  /** Reduced Planck constant `ħ` (default `1`, natural units). */
  ReducedPlanckConstant?: number;
  /** Planck constant `h = 2π ħ`, an alternative to `ReducedPlanckConstant`. */
  PlanckConstant?: number;
  /** Particle mass (default `1`), or one effective mass per axis. */
  Mass?: number | readonly number[];
  /** Real potential energy `V` (default `0`): a number or a callback. */
  SchrodingerPotential?: PDECoeffValue;
}

/**
 * Create a Wolfram `SchrodingerPDEComponent[vars, pars]` operator `H ψ`, with
 * `H = -ħ²/(2m) ∇² + V`.
 *
 * - Without a time variable: one real equation with `d = 1`, so that
 *   `solvepdeeig` gives the energies of `H ψ = E ψ`.
 * - With a time variable: `i ħ ∂ψ/∂t = H ψ` as two real equations for
 *   `ψ = u₁ + i u₂`: `H u₁ + ħ ∂u₂/∂t = 0` and `H u₂ - ħ ∂u₁/∂t = 0`.
 */
export function SchrodingerPDEComponent(
  vars: PDEVariablesInput,
  pars: PDESchrodingerParams = {}
): PDEComponentDescriptor {
  const fn = 'SchrodingerPDEComponent';
  const v = normalizePDEVariables(fn, vars);
  assertKnownParameters(fn, pars, [
    'ReducedPlanckConstant',
    'PlanckConstant',
    'Mass',
    'SchrodingerPotential',
  ]);
  if (pars.ReducedPlanckConstant !== undefined && pars.PlanckConstant !== undefined) {
    throw new TypeError(`${fn}: give either ReducedPlanckConstant or PlanckConstant`);
  }
  const hbar =
    pars.PlanckConstant !== undefined
      ? assertPositiveNumber(fn, 'PlanckConstant', pars.PlanckConstant) / (2 * Math.PI)
      : assertPositiveNumber(fn, 'ReducedPlanckConstant', pars.ReducedPlanckConstant ?? 1);
  const mass = pars.Mass ?? 1;
  const dim = v.independent.length;
  const masses = typeof mass === 'number' ? [mass] : assertFiniteNumberArray(fn, 'Mass', mass);
  if (masses.length !== 1 && masses.length !== dim) {
    throw new RangeError(`${fn}: Mass must be a number or have ${dim} components`);
  }
  const stiffness = masses.map((x) => (hbar * hbar) / (2 * assertPositiveNumber(fn, 'Mass', x)));
  const isotropic = stiffness.every((x) => x === stiffness[0]);
  const potential = assertPDECoefficient(
    fn,
    'SchrodingerPotential',
    pars.SchrodingerPotential ?? 0
  );
  const a = mapScalarCoefficient(fn, 'SchrodingerPotential', potential, (x) => x);
  const parameters = { ReducedPlanckConstant: hbar, Mass: mass, SchrodingerPotential: potential };
  const c: PDECoeffValue = isotropic ? stiffness[0] : stiffness;
  const terms = [DiffusionPDETerm(v, c)];
  if (!isZero(a)) terms.push(ReactionPDETerm(v, a));
  if (v.time === undefined) {
    return buildPDEComponent(fn, v, parameters, terms, { m: 0, d: 1, c, a, f: 0 });
  }
  if (!isotropic) {
    throw new RangeError(`${fn}: the time-dependent equation needs one mass for all axes`);
  }
  const d = [
    [0, hbar],
    [-hbar, 0],
  ];
  return buildPDEComponent(
    fn,
    v,
    parameters,
    [timeDerivativeTerm(v, 1, d), ...terms],
    { m: 0, d, c, a, f: [0, 0] },
    2
  );
}

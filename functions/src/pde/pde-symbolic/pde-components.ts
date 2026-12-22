/**
 * Wolfram-compatible physics PDE component builders:
 * `HeatTransferPDEComponent`, `HelmholtzPDEComponent`, `AcousticPDEComponent`,
 * `ElectrostaticPDEComponent`, `ElectricCurrentPDEComponent`, and
 * `FluidFlowPDEComponent`.
 *
 * Each component produces a structured {@link PDEComponentDescriptor} with its
 * constituent terms, symbolic operator form, and `.toCoefficients()` adapter
 * so it can be passed directly into `specifyCoefficients(model, comp.toCoefficients())`
 * and solved numerically by `solvepde` / `solvepdeeig`.
 *
 * @packageDocumentation
 */

import type {
  PDECoeffValue,
  PDECoefficientsOptions,
  PDEComponentDescriptor,
  PDETermDescriptor,
} from '../pde-core/types.js';
import { assertFiniteNumber, assertObject } from '../pde-core/validation.js';
import {
  ConservativeConvectionPDETerm,
  ConvectionPDETerm,
  DerivativePDETerm,
  DiffusionPDETerm,
  normalizePDEVariables,
  type PDEVariablesInput,
} from './pde-terms.js';

/** Parameters accepted by {@link HeatTransferPDEComponent}. */
export interface PDEHeatTransferParams {
  /** Thermal conductivity `k` (default `1`). */
  ThermalConductivity?: PDECoeffValue;
  /** Mass density `ρ` (default `1`). */
  MassDensity?: number;
  /** Specific heat capacity `c_p` (default `1`). */
  SpecificHeatCapacity?: number;
  /** Optional fluid/advection velocity vector `v`. */
  HeatTransferVelocity?: number[];
  /** Whether advection uses conservative form (default `false`). */
  Conservative?: boolean;
  /** Volumetric heat source `Q` (default `0`). */
  HeatSource?: PDECoeffValue;
}

/**
 * Create a Wolfram `HeatTransferPDEComponent[vars, pars]` operator:
 * `ρ c_p ∂T/∂t + ρ c_p (v · ∇T) - ∇·(k ∇T) = Q`.
 */
export function HeatTransferPDEComponent(
  vars: PDEVariablesInput,
  pars?: PDEHeatTransferParams
): PDEComponentDescriptor {
  const v = normalizePDEVariables('HeatTransferPDEComponent', vars);
  const p = pars ?? {};
  assertObject('HeatTransferPDEComponent', 'pars', p);
  const k = p.ThermalConductivity ?? 1;
  const rho =
    p.MassDensity !== undefined
      ? assertFiniteNumber('HeatTransferPDEComponent', 'MassDensity', p.MassDensity)
      : 1;
  const cp =
    p.SpecificHeatCapacity !== undefined
      ? assertFiniteNumber(
          'HeatTransferPDEComponent',
          'SpecificHeatCapacity',
          p.SpecificHeatCapacity
        )
      : 1;
  const isTransient = v.time !== undefined;
  const dCoeff = isTransient ? rho * cp : 0;
  const source = p.HeatSource ?? 0;

  const terms: PDETermDescriptor[] = [DiffusionPDETerm(v, k)];
  if (isTransient) {
    terms.unshift(DerivativePDETerm(v, [1, ...v.independent.map(() => 0)], dCoeff));
  }
  let convVel: number[] | undefined;
  if (p.HeatTransferVelocity) {
    convVel = p.HeatTransferVelocity.map((c) => rho * cp * c);
    terms.push(
      p.Conservative ? ConservativeConvectionPDETerm(v, convVel) : ConvectionPDETerm(v, convVel)
    );
  }

  const coefficients: PDECoefficientsOptions = {
    m: 0,
    d: dCoeff,
    c: k,
    a: 0,
    f: source,
    convection: convVel,
    conservativeConvection: p.Conservative === true,
  };

  return {
    kind: 'HeatTransferPDEComponent',
    variables: v,
    parameters: {
      ThermalConductivity: k,
      MassDensity: rho,
      SpecificHeatCapacity: cp,
      HeatTransferVelocity: p.HeatTransferVelocity,
      HeatSource: source,
    },
    terms,
    coefficients,
    numEquations: 1,
    symbolicForm: terms.map((t) => t.symbolicForm).join(' + '),
    toCoefficients: () => ({ ...coefficients }),
  };
}

/** Parameters accepted by {@link HelmholtzPDEComponent}. */
export interface PDEHelmholtzParams {
  /** Diffusion / stiffness coefficient `c` (default `1`). */
  DiffusionCoefficient?: PDECoeffValue;
  /** Wave number `k` in `-∇·(c ∇u) - k² u = f` (default `1`). */
  WaveNumber?: number;
  /** Optional explicit reaction coefficient `a` overriding `-k²`. */
  ReactionCoefficient?: PDECoeffValue;
  /** Source term `f` (default `0`). */
  Source?: PDECoeffValue;
}

/**
 * Create a Wolfram `HelmholtzPDEComponent[vars, pars]` operator:
 * `-∇·(c ∇u) - k² u = f`.
 */
export function HelmholtzPDEComponent(
  vars: PDEVariablesInput,
  pars?: PDEHelmholtzParams
): PDEComponentDescriptor {
  const v = normalizePDEVariables('HelmholtzPDEComponent', vars);
  const p = pars ?? {};
  assertObject('HelmholtzPDEComponent', 'pars', p);
  const c = p.DiffusionCoefficient ?? 1;
  const k =
    p.WaveNumber !== undefined
      ? assertFiniteNumber('HelmholtzPDEComponent', 'WaveNumber', p.WaveNumber)
      : 1;
  const a: PDECoeffValue = p.ReactionCoefficient ?? -(k * k);
  const f = p.Source ?? 0;

  const terms: PDETermDescriptor[] = [
    DiffusionPDETerm(v, c),
    DerivativePDETerm(
      v,
      v.independent.map(() => 0),
      a
    ),
  ];
  const coefficients: PDECoefficientsOptions = { m: 0, d: 0, c, a, f };

  return {
    kind: 'HelmholtzPDEComponent',
    variables: v,
    parameters: { DiffusionCoefficient: c, WaveNumber: k, ReactionCoefficient: a, Source: f },
    terms,
    coefficients,
    numEquations: 1,
    symbolicForm: terms.map((t) => t.symbolicForm).join(' + '),
    toCoefficients: () => ({ ...coefficients }),
  };
}

/** Parameters accepted by {@link AcousticPDEComponent}. */
export interface PDEAcousticParams {
  /** Speed of sound `c_s` (m/s, default `343`). */
  SoundSpeed?: number;
  /** Medium mass density `ρ` (kg/m³, default `1.225`). */
  MassDensity?: number;
  /** Angular frequency `ω` for frequency-domain Helmholtz acoustics (rad/s). */
  Frequency?: number;
  /** Acoustic monopole/volume source `Q` (default `0`). */
  AcousticSource?: PDECoeffValue;
}

/**
 * Create a Wolfram `AcousticPDEComponent[vars, pars]` operator:
 * - Time domain (`vars.time` present): `(1/(ρ c²)) ∂²p/∂t² - ∇·((1/ρ) ∇p) = Q`
 * - Frequency domain (`vars.time` absent): `-∇·((1/ρ) ∇p) - (ω²/(ρ c²)) p = Q`
 */
export function AcousticPDEComponent(
  vars: PDEVariablesInput,
  pars?: PDEAcousticParams
): PDEComponentDescriptor {
  const v = normalizePDEVariables('AcousticPDEComponent', vars);
  const p = pars ?? {};
  assertObject('AcousticPDEComponent', 'pars', p);
  const cs =
    p.SoundSpeed !== undefined
      ? assertFiniteNumber('AcousticPDEComponent', 'SoundSpeed', p.SoundSpeed)
      : 343;
  const rho =
    p.MassDensity !== undefined
      ? assertFiniteNumber('AcousticPDEComponent', 'MassDensity', p.MassDensity)
      : 1.225;
  if (!(cs > 0) || !(rho > 0)) {
    throw new RangeError('AcousticPDEComponent: SoundSpeed and MassDensity must be > 0');
  }
  const omega =
    p.Frequency !== undefined
      ? assertFiniteNumber('AcousticPDEComponent', 'Frequency', p.Frequency)
      : 0;
  const invRho = 1 / rho;
  const invBulk = 1 / (rho * cs * cs);
  const isTimeDomain = v.time !== undefined;
  const source = p.AcousticSource ?? 0;

  const terms: PDETermDescriptor[] = [DiffusionPDETerm(v, invRho)];
  let coefficients: PDECoefficientsOptions;
  if (isTimeDomain) {
    terms.unshift(DerivativePDETerm(v, [2, ...v.independent.map(() => 0)], invBulk));
    coefficients = { m: invBulk, d: 0, c: invRho, a: 0, f: source };
  } else {
    const aCoeff = -(omega * omega) * invBulk;
    if (aCoeff !== 0) {
      terms.push(
        DerivativePDETerm(
          v,
          v.independent.map(() => 0),
          aCoeff
        )
      );
    }
    coefficients = { m: 0, d: 0, c: invRho, a: aCoeff, f: source };
  }

  return {
    kind: 'AcousticPDEComponent',
    variables: v,
    parameters: { SoundSpeed: cs, MassDensity: rho, Frequency: omega, AcousticSource: source },
    terms,
    coefficients,
    numEquations: 1,
    symbolicForm: terms.map((t) => t.symbolicForm).join(' + '),
    toCoefficients: () => ({ ...coefficients }),
  };
}

/** Parameters accepted by {@link ElectrostaticPDEComponent}. */
export interface PDEElectrostaticParams {
  /** Relative permittivity `ε_r` (default `1`). */
  RelativePermittivity?: PDECoeffValue;
  /** Vacuum permittivity `ε_0` (default `8.8541878128e-12`, pass `1` for normalized units). */
  ElectricConstant?: number;
  /** Free charge density `ρ_f` (default `0`). */
  ChargeDensity?: PDECoeffValue;
}

/**
 * Create a Wolfram `ElectrostaticPDEComponent[vars, pars]` operator:
 * `-∇·(ε_0 ε_r ∇V) = ρ_f`.
 */
export function ElectrostaticPDEComponent(
  vars: PDEVariablesInput,
  pars?: PDEElectrostaticParams
): PDEComponentDescriptor {
  const v = normalizePDEVariables('ElectrostaticPDEComponent', vars);
  const p = pars ?? {};
  assertObject('ElectrostaticPDEComponent', 'pars', p);
  const epsR = p.RelativePermittivity ?? 1;
  const eps0 =
    p.ElectricConstant !== undefined
      ? assertFiniteNumber('ElectrostaticPDEComponent', 'ElectricConstant', p.ElectricConstant)
      : 8.8541878128e-12;
  const rho = p.ChargeDensity ?? 0;
  const cEff: PDECoeffValue =
    typeof epsR === 'number'
      ? eps0 * epsR
      : typeof epsR === 'function'
        ? (loc, st) => {
            const val = epsR(loc, st);
            return typeof val === 'number' ? eps0 * val : val;
          }
        : epsR;

  const terms: PDETermDescriptor[] = [DiffusionPDETerm(v, cEff)];
  const coefficients: PDECoefficientsOptions = { m: 0, d: 0, c: cEff, a: 0, f: rho };

  return {
    kind: 'ElectrostaticPDEComponent',
    variables: v,
    parameters: { RelativePermittivity: epsR, ElectricConstant: eps0, ChargeDensity: rho },
    terms,
    coefficients,
    numEquations: 1,
    symbolicForm: terms[0].symbolicForm,
    toCoefficients: () => ({ ...coefficients }),
  };
}

/** Parameters accepted by {@link ElectricCurrentPDEComponent}. */
export interface PDEElectricCurrentParams {
  /** Electrical conductivity `σ` (default `1`). */
  ElectricConductivity?: PDECoeffValue;
  /** Volumetric current source `Q_j` (default `0`). */
  CurrentSource?: PDECoeffValue;
}

/**
 * Create a Wolfram `ElectricCurrentPDEComponent[vars, pars]` operator:
 * `-∇·(σ ∇V) = Q_j`.
 */
export function ElectricCurrentPDEComponent(
  vars: PDEVariablesInput,
  pars?: PDEElectricCurrentParams
): PDEComponentDescriptor {
  const v = normalizePDEVariables('ElectricCurrentPDEComponent', vars);
  const p = pars ?? {};
  assertObject('ElectricCurrentPDEComponent', 'pars', p);
  const sigma = p.ElectricConductivity ?? 1;
  const src = p.CurrentSource ?? 0;
  const terms: PDETermDescriptor[] = [DiffusionPDETerm(v, sigma)];
  const coefficients: PDECoefficientsOptions = { m: 0, d: 0, c: sigma, a: 0, f: src };

  return {
    kind: 'ElectricCurrentPDEComponent',
    variables: v,
    parameters: { ElectricConductivity: sigma, CurrentSource: src },
    terms,
    coefficients,
    numEquations: 1,
    symbolicForm: terms[0].symbolicForm,
    toCoefficients: () => ({ ...coefficients }),
  };
}

/** Parameters accepted by {@link FluidFlowPDEComponent}. */
export interface PDEFluidFlowParams {
  /** Dynamic viscosity `μ > 0` (default `1`). */
  DynamicViscosity?: number;
  /** Fluid mass density `ρ > 0` (default `1`). */
  MassDensity?: number;
  /** Flow regime (`'Stokes'` or `'NavierStokes'`, default `'Stokes'`). */
  FlowModel?: 'Stokes' | 'NavierStokes';
  /** Volumetric body force `[fx, fy, fz?]` (default zeros). */
  BodyForce?: number[];
  /** Penalty parameter `γ` for divergence-free pressure elimination when solved as velocity system. */
  IncompressibilityPenalty?: number;
}

/**
 * Create a Wolfram `FluidFlowPDEComponent[vars, pars]` descriptor for Stokes
 * and incompressible Navier-Stokes fluid flow:
 * `ρ (∂u/∂t + (u·∇)u) - ∇·(μ ∇u) + ∇p = f`, `∇·u = 0`.
 */
export function FluidFlowPDEComponent(
  vars: PDEVariablesInput,
  pars?: PDEFluidFlowParams
): PDEComponentDescriptor {
  const v = normalizePDEVariables('FluidFlowPDEComponent', vars);
  const p = pars ?? {};
  assertObject('FluidFlowPDEComponent', 'pars', p);
  const mu =
    p.DynamicViscosity !== undefined
      ? assertFiniteNumber('FluidFlowPDEComponent', 'DynamicViscosity', p.DynamicViscosity)
      : 1;
  const rho =
    p.MassDensity !== undefined
      ? assertFiniteNumber('FluidFlowPDEComponent', 'MassDensity', p.MassDensity)
      : 1;
  if (!(mu > 0) || !(rho > 0)) {
    throw new RangeError('FluidFlowPDEComponent: DynamicViscosity and MassDensity must be > 0');
  }
  const flowModel = p.FlowModel ?? 'Stokes';
  const dim = v.independent.length;
  const nEq = Array.isArray(v.dependent) ? v.dependent.length : dim;
  const bodyForce = p.BodyForce ?? new Array<number>(nEq).fill(0);
  const isTransient = v.time !== undefined;

  const terms: PDETermDescriptor[] = [DiffusionPDETerm(v, mu)];
  if (isTransient) {
    terms.unshift(DerivativePDETerm(v, [1, ...v.independent.map(() => 0)], rho));
  }
  if (flowModel === 'NavierStokes') {
    terms.push(ConvectionPDETerm(v, rho));
  }

  const coefficients: PDECoefficientsOptions = {
    m: 0,
    d: isTransient ? rho : 0,
    c: mu,
    a: 0,
    f: bodyForce,
  };

  return {
    kind: 'FluidFlowPDEComponent',
    variables: v,
    parameters: {
      DynamicViscosity: mu,
      MassDensity: rho,
      FlowModel: flowModel,
      BodyForce: bodyForce,
    },
    terms,
    coefficients,
    numEquations: nEq,
    symbolicForm: `${terms.map((t) => t.symbolicForm).join(' + ')} + Grad[p] (div(u)=0)`,
    toCoefficients: () => ({ ...coefficients }),
  };
}

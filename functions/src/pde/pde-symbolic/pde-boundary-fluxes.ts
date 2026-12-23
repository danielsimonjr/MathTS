/**
 * Wolfram-compatible boundary flux builders: `NeumannBoundaryUnitNormal`,
 * `MassImpermeableBoundaryValue` and `SolidBoundaryLoadValue`.
 *
 * The two boundary values return a {@link NeumannValue} descriptor. Its `value`
 * and `robinCoeff` are the `g` and `q` options of `applyBoundaryCondition`.
 *
 * @packageDocumentation
 */

import type {
  PDECoeffCallback,
  PDECoeffValue,
  PDELocation,
  PDENeumannDescriptor,
  PDEState,
} from '../pde-core/types.js';
import { assertObject, assertPositiveNumber } from '../pde-core/validation.js';
import { assertPDECoefficient } from './pde-source-terms.js';
import { NeumannValue, normalizePDEVariables, type PDEVariablesInput } from './pde-terms.js';

/** Boundary selector accepted by the boundary value builders. */
export type PDEBoundaryPredicate =
  'all' | boolean | ((x: number, y: number, z?: number) => boolean);

/** Vector field on the boundary: constant components or a callback. */
export type PDEBoundaryVector =
  readonly number[] | ((location: PDELocation, state: PDEState) => number[]);

/** The outward unit normal of the boundary, evaluated where a boundary condition is integrated. */
export interface PDEBoundaryNormalDescriptor {
  /** Kind tag. */
  readonly kind: 'NeumannBoundaryUnitNormal';
  /** Independent coordinate names. */
  readonly coordinates: readonly string[];
  /** One callback per component; each is a valid coefficient for {@link NeumannValue}. */
  readonly components: readonly PDECoeffCallback[];
  /** Wolfram-style symbolic representation. */
  readonly symbolicForm: string;
  /** Normal vector at a boundary location. */
  readonly evaluate: (location: PDELocation) => number[];
  /** Flux `n · v` of a vector field, as a coefficient callback. */
  readonly dot: (field: PDEBoundaryVector) => PDECoeffCallback;
}

const NORMAL_KEYS = ['nx', 'ny', 'nz'] as const;

function normalAt(fn: string, location: PDELocation, dim: number): number[] {
  return NORMAL_KEYS.slice(0, dim).map((key) => {
    const component = location[key];
    if (component === undefined) {
      throw new TypeError(
        `${fn}: the location has no ${key}; the normal exists on boundaries only`
      );
    }
    return component;
  });
}

function vectorField(
  fn: string,
  name: string,
  field: PDEBoundaryVector,
  dim: number
): (location: PDELocation, state: PDEState) => readonly number[] {
  if (typeof field === 'function') {
    return (location, state) => {
      const value = field(location, state);
      if (!Array.isArray(value) || value.length !== dim) {
        throw new RangeError(`${fn}: ${name} must return ${dim} components`);
      }
      return value;
    };
  }
  assertPDECoefficient(fn, name, field);
  if (field.length !== dim) {
    throw new RangeError(`${fn}: ${name} must have ${dim} components (got ${field.length})`);
  }
  return () => field;
}

function dotProduct(a: readonly number[], b: readonly number[]): number {
  return a.reduce((sum, x, i) => sum + x * b[i], 0);
}

/**
 * Create a Wolfram `NeumannBoundaryUnitNormal[{x, y, ...}]` descriptor of the
 * outward unit normal, for boundary fluxes that depend on the direction.
 *
 * @param coordinates - Two or three independent coordinate names
 */
export function NeumannBoundaryUnitNormal(
  coordinates: readonly string[]
): PDEBoundaryNormalDescriptor {
  const fn = 'NeumannBoundaryUnitNormal';
  if (!Array.isArray(coordinates) || !coordinates.every((c) => typeof c === 'string')) {
    throw new TypeError(`${fn}: coordinates must be an array of names`);
  }
  const dim = coordinates.length;
  if (dim !== 2 && dim !== 3) {
    throw new RangeError(`${fn}: expected 2 or 3 coordinates (got ${dim})`);
  }
  const names = coordinates.slice();
  return {
    kind: fn,
    coordinates: names,
    components: names.map((_, i) => (location) => normalAt(fn, location, dim)[i]),
    symbolicForm: `NeumannBoundaryUnitNormal[{${names.join(', ')}}]`,
    evaluate: (location) => normalAt(fn, location, dim),
    dot: (field) => {
      const at = vectorField(fn, 'field', field, dim);
      return (location, state) => dotProduct(normalAt(fn, location, dim), at(location, state));
    },
  };
}

/** Reject parameter names that a builder does not know, so that no parameter is ignored silently. */
export function assertKnownParameters(fn: string, pars: unknown, known: readonly string[]): void {
  for (const key of Object.keys(assertObject(fn, 'pars', pars))) {
    if (!known.includes(key)) {
      throw new TypeError(`${fn}: unknown parameter "${key}" (known: ${known.join(', ')})`);
    }
  }
}

/** Mass transport model form: divergence form `∇·(v c)` or advective form `v·∇c`. */
export type PDEMassTransportModelForm = 'Conservative' | 'NonConservative';

/** Validate a mass transport model form. */
export function assertModelForm(fn: string, form: unknown): PDEMassTransportModelForm {
  if (form === undefined || form === 'NonConservative') return 'NonConservative';
  if (form === 'Conservative') return form;
  throw new TypeError(`${fn}: ModelForm must be 'Conservative' or 'NonConservative'`);
}

/** Parameters accepted by {@link MassImpermeableBoundaryValue}. */
export interface PDEMassImpermeableParams {
  /** Convection velocity `v` (default: no convection). */
  MassConvectionVelocity?: PDEBoundaryVector;
  /** Form of the convection term of the PDE (default `'NonConservative'`). */
  ModelForm?: PDEMassTransportModelForm;
}

/**
 * Create a Wolfram `MassImpermeableBoundaryValue[pred, vars, pars]` condition: no
 * mass crosses the boundary, `n · (-D ∇c + v c) = 0`.
 *
 * In the conservative form this is the natural condition, a zero flux. In the
 * non-conservative form the natural flux is `n · D ∇c`, so the condition is the
 * Robin condition with `q = -v · n` and `g = 0`.
 */
export function MassImpermeableBoundaryValue(
  predicate: PDEBoundaryPredicate,
  vars: PDEVariablesInput,
  pars: PDEMassImpermeableParams = {}
): PDENeumannDescriptor {
  const fn = 'MassImpermeableBoundaryValue';
  const v = normalizePDEVariables(fn, vars);
  assertKnownParameters(fn, pars, ['MassConvectionVelocity', 'ModelForm']);
  const form = assertModelForm(fn, pars.ModelForm);
  const velocity = pars.MassConvectionVelocity;
  if (velocity === undefined || form === 'Conservative') return NeumannValue(0, predicate);
  const outflow = NeumannBoundaryUnitNormal(v.independent).dot(velocity);
  return NeumannValue(0, predicate, (location, state) => -Number(outflow(location, state)));
}

/** Parameters accepted by {@link SolidBoundaryLoadValue}. */
export interface PDESolidBoundaryLoadParams {
  /** Pressure `p`; a positive value pushes against the surface (`-p n`). */
  Pressure?: PDECoeffValue;
  /** Force per boundary area, one component per axis. */
  Traction?: PDEBoundaryVector;
  /** Total force on the boundary, one component per axis; needs `BoundaryArea`. */
  Force?: readonly number[];
  /** Area (3-D) or length times thickness (2-D) over which `Force` acts. */
  BoundaryArea?: number;
}

/**
 * Create a Wolfram `SolidBoundaryLoadValue[pred, vars, pars]` condition: the
 * boundary traction `σ · n = t - p n + F / A`, as a {@link NeumannValue} with one
 * component per axis.
 */
export function SolidBoundaryLoadValue(
  predicate: PDEBoundaryPredicate,
  vars: PDEVariablesInput,
  pars: PDESolidBoundaryLoadParams
): PDENeumannDescriptor {
  const fn = 'SolidBoundaryLoadValue';
  const v = normalizePDEVariables(fn, vars);
  assertKnownParameters(fn, pars, ['Pressure', 'Traction', 'Force', 'BoundaryArea']);
  const normal = NeumannBoundaryUnitNormal(v.independent);
  const dim = v.independent.length;
  const { Pressure, Traction, Force, BoundaryArea } = pars;
  if (Pressure === undefined && Traction === undefined && Force === undefined) {
    throw new TypeError(`${fn}: specify Pressure, Traction or Force`);
  }
  if ((Force === undefined) !== (BoundaryArea === undefined)) {
    throw new TypeError(`${fn}: Force and BoundaryArea must be given together`);
  }
  const loads: Array<(location: PDELocation, state: PDEState) => readonly number[]> = [];
  if (Traction !== undefined) loads.push(vectorField(fn, 'Traction', Traction, dim));
  if (Force !== undefined) {
    const total = vectorField(fn, 'Force', Force, dim);
    const area = assertPositiveNumber(fn, 'BoundaryArea', BoundaryArea);
    loads.push((location, state) => total(location, state).map((x) => x / area));
  }
  if (Pressure !== undefined) {
    const p = assertPDECoefficient(fn, 'Pressure', Pressure);
    if (Array.isArray(p)) throw new TypeError(`${fn}: Pressure must be a number or a callback`);
    loads.push((location, state) => {
      const magnitude = typeof p === 'function' ? Number(p(location, state)) : p;
      return normal.evaluate(location).map((n) => -magnitude * n);
    });
  }
  return NeumannValue((location, state) => {
    const total = new Array<number>(dim).fill(0);
    for (const load of loads) load(location, state).forEach((x, i) => (total[i] += x));
    return total;
  }, predicate);
}

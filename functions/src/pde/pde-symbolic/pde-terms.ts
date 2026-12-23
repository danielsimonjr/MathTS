/**
 * Wolfram-compatible PDE term descriptors and boundary condition builders:
 * `DirichletCondition`, `NeumannValue`, `PeriodicBoundaryCondition`, `Inactive`,
 * `DiffusionPDETerm`, `ConvectionPDETerm`, `ConservativeConvectionPDETerm`,
 * and `DerivativePDETerm`.
 *
 * @packageDocumentation
 */

import type {
  PDECoeffValue,
  PDEDirichletDescriptor,
  PDEInactiveDescriptor,
  PDENeumannDescriptor,
  PDEPeriodicDescriptor,
  PDETermDescriptor,
} from '../pde-core/types.js';
import { assertFiniteNumber } from '../pde-core/validation.js';

/** Normalized PDE variable specification accepted by Wolfram term & component constructors. */
export interface PDEVariableSpec {
  /** Dependent field variable name (e.g. `'u'`, `'T'`) or vector of names (e.g. `['u', 'v', 'p']`). */
  dependent: string | string[];
  /** Independent spatial coordinate names (e.g. `['x', 'y']` or `['x', 'y', 'z']`). */
  independent: string[];
  /** Optional time variable name (e.g. `'t'`). */
  time?: string;
}

/** Input form accepted for `vars`: either a {@link PDEVariableSpec} object or Wolfram tuple `[dep, indep, time?]`. */
export type PDEVariablesInput = PDEVariableSpec | readonly [string | string[], string[], string?];

/** Parse and validate Wolfram PDE variable specifications. */
export function normalizePDEVariables(fn: string, vars: PDEVariablesInput): PDEVariableSpec {
  if (Array.isArray(vars)) {
    if (vars.length < 2) {
      throw new TypeError(`${fn}: vars tuple must be [dependent, independent, time?]`);
    }
    const [dep, indep, time] = vars;
    if (typeof dep !== 'string' && !Array.isArray(dep)) {
      throw new TypeError(`${fn}: dependent variable must be a string or string[]`);
    }
    if (!Array.isArray(indep) || indep.length === 0 || !indep.every((s) => typeof s === 'string')) {
      throw new TypeError(`${fn}: independent variables must be a non-empty string[]`);
    }
    return {
      dependent: Array.isArray(dep) ? dep.slice() : dep,
      independent: indep.slice(),
      time: typeof time === 'string' ? time : undefined,
    };
  }
  if (typeof vars === 'object' && vars !== null && 'dependent' in vars && 'independent' in vars) {
    const dep = vars.dependent;
    const indep = vars.independent;
    if (typeof dep !== 'string' && !Array.isArray(dep)) {
      throw new TypeError(`${fn}: vars.dependent must be a string or string[]`);
    }
    if (!Array.isArray(indep) || indep.length === 0 || !indep.every((s) => typeof s === 'string')) {
      throw new TypeError(`${fn}: vars.independent must be a non-empty string[]`);
    }
    return {
      dependent: Array.isArray(dep) ? dep.slice() : dep,
      independent: indep.slice(),
      time: vars.time,
    };
  }
  throw new TypeError(
    `${fn}: vars must be { dependent, independent, time? } or [dep, indep, time?]`
  );
}

/** Render the dependent variable(s) in Wolfram notation. */
export function formatVarName(dep: string | string[]): string {
  return Array.isArray(dep) ? `{${dep.join(', ')}}` : dep;
}

/** Render a coefficient for a symbolic form. */
export function formatPDECoeff(c: unknown): string {
  if (typeof c === 'number') return String(c);
  if (typeof c === 'function') return '<fn>';
  return JSON.stringify(c);
}

/**
 * Create a Wolfram-compatible `DirichletCondition[u == value, predicate]` descriptor.
 *
 * @param value - Prescribed Dirichlet value (scalar, vector, or callback `(location, state) => ...`)
 * @param predicate - Boundary selector `(x, y, z?) => boolean`, or `'all'` / `true` (default `'all'`)
 * @param equationIndex - Optional 1-based equation index for coupled PDE systems
 */
export function DirichletCondition(
  value: PDECoeffValue,
  predicate: 'all' | boolean | ((x: number, y: number, z?: number) => boolean) = 'all',
  equationIndex?: number
): PDEDirichletDescriptor {
  if (typeof value !== 'number' && !Array.isArray(value) && typeof value !== 'function') {
    throw new TypeError('DirichletCondition: value must be a number, array, or callback');
  }
  if (typeof value === 'number' && !Number.isFinite(value)) {
    throw new RangeError('DirichletCondition: numeric value must be finite');
  }
  let pred: 'all' | ((x: number, y: number, z?: number) => boolean);
  if (predicate === 'all' || predicate === true) {
    pred = 'all';
  } else if (predicate === false) {
    pred = () => false;
  } else if (typeof predicate === 'function') {
    pred = predicate;
  } else {
    throw new TypeError('DirichletCondition: predicate must be a function, boolean, or "all"');
  }
  return {
    kind: 'DirichletCondition',
    value,
    predicate: pred,
    equationIndex,
  };
}

/**
 * Create a Wolfram-compatible `NeumannValue[g, predicate]` descriptor
 * representing natural flux `g` (or generalized Robin flux `g - q u`) on the
 * boundary subset where `predicate` holds.
 *
 * @param value - Prescribed boundary flux `g` (scalar, vector, or callback)
 * @param predicate - Boundary selector `(x, y, z?) => boolean` or `'all'` / `true`
 * @param robinCoeff - Optional Robin stiffness `q` in `n · (c ∇u) + q u = g`
 * @param equationIndex - Optional 1-based equation index
 */
export function NeumannValue(
  value: PDECoeffValue,
  predicate: 'all' | boolean | ((x: number, y: number, z?: number) => boolean) = 'all',
  robinCoeff?: PDECoeffValue,
  equationIndex?: number
): PDENeumannDescriptor {
  if (typeof value !== 'number' && !Array.isArray(value) && typeof value !== 'function') {
    throw new TypeError('NeumannValue: value must be a number, array, or callback');
  }
  if (typeof value === 'number' && !Number.isFinite(value)) {
    throw new RangeError('NeumannValue: numeric value must be finite');
  }
  let pred: 'all' | ((x: number, y: number, z?: number) => boolean);
  if (predicate === 'all' || predicate === true) {
    pred = 'all';
  } else if (predicate === false) {
    pred = () => false;
  } else if (typeof predicate === 'function') {
    pred = predicate;
  } else {
    throw new TypeError('NeumannValue: predicate must be a function, boolean, or "all"');
  }
  return {
    kind: 'NeumannValue',
    value,
    robinCoeff,
    predicate: pred,
    equationIndex,
  };
}

/**
 * Create a Wolfram-compatible `PeriodicBoundaryCondition[relation, predicate, mapping]`
 * descriptor enforcing `u(x) = relation(u(mapping(x))) + offset` on the boundary
 * where `predicate(x)` holds.
 */
export function PeriodicBoundaryCondition(
  relation: number | ((u: number) => number),
  predicate: (x: number, y: number, z?: number) => boolean,
  mapping: (point: number[]) => number[],
  offset = 0
): PDEPeriodicDescriptor {
  if (typeof relation !== 'number' && typeof relation !== 'function') {
    throw new TypeError('PeriodicBoundaryCondition: relation must be a number or (u) => number');
  }
  if (typeof relation === 'number') {
    assertFiniteNumber('PeriodicBoundaryCondition', 'relation', relation);
  }
  if (typeof predicate !== 'function') {
    throw new TypeError('PeriodicBoundaryCondition: predicate must be a function');
  }
  if (typeof mapping !== 'function') {
    throw new TypeError('PeriodicBoundaryCondition: mapping must be a coordinate mapping function');
  }
  const off = assertFiniteNumber('PeriodicBoundaryCondition', 'offset', offset);
  return {
    kind: 'PeriodicBoundaryCondition',
    relation,
    predicate,
    mapping,
    offset: off,
  };
}

/**
 * Create a Wolfram-compatible `Inactive[head, ...args]` inert operator wrapper
 * preserving formal PDE divergence/gradient structure without prematurely
 * expanding symbolic derivatives.
 */
export function Inactive(
  head: string | ((...args: unknown[]) => unknown),
  ...args: unknown[]
): PDEInactiveDescriptor {
  if (typeof head !== 'string' && typeof head !== 'function') {
    throw new TypeError('Inactive: head must be an operator name string or function');
  }
  const headName = typeof head === 'string' ? head : head.name || 'Function';
  const frozenArgs = args.slice();
  return {
    kind: 'Inactive',
    head: headName,
    args: frozenArgs,
    activate: () => {
      if (typeof head === 'function') {
        return head(...frozenArgs);
      }
      return { activated: headName, args: frozenArgs };
    },
    toString: () => {
      const rendered = frozenArgs
        .map((a) =>
          typeof a === 'object' &&
          a !== null &&
          'toString' in a &&
          a.toString !== Object.prototype.toString
            ? String(a)
            : formatPDECoeff(a)
        )
        .join(', ');
      return `Inactive[${headName}][${rendered}]`;
    },
  };
}

/**
 * Create a Wolfram `DiffusionPDETerm[vars, c]` descriptor representing
 * `Inactive[Div][-c · Inactive[Grad][u, x], x] = -∇·(c ∇u)`.
 */
export function DiffusionPDETerm(
  vars: PDEVariablesInput,
  diffusionCoeff: PDECoeffValue = 1
): PDETermDescriptor {
  const v = normalizePDEVariables('DiffusionPDETerm', vars);
  const dep = formatVarName(v.dependent);
  const coords = `{${v.independent.join(', ')}}`;
  return {
    kind: 'DiffusionPDETerm',
    variables: v,
    coefficient: diffusionCoeff,
    symbolicForm: `Inactive[Div][-${formatPDECoeff(diffusionCoeff)} * Inactive[Grad][${dep}, ${coords}], ${coords}]`,
  };
}

/**
 * Create a Wolfram `ConvectionPDETerm[vars, velocity]` descriptor representing
 * non-conservative advection `v · ∇u`.
 */
export function ConvectionPDETerm(
  vars: PDEVariablesInput,
  velocity: PDECoeffValue
): PDETermDescriptor {
  const v = normalizePDEVariables('ConvectionPDETerm', vars);
  if (velocity === undefined) {
    throw new TypeError('ConvectionPDETerm: velocity field is required');
  }
  const dep = formatVarName(v.dependent);
  const coords = `{${v.independent.join(', ')}}`;
  return {
    kind: 'ConvectionPDETerm',
    variables: v,
    coefficient: velocity,
    symbolicForm: `${formatPDECoeff(velocity)} . Inactive[Grad][${dep}, ${coords}]`,
  };
}

/**
 * Create a Wolfram `ConservativeConvectionPDETerm[vars, velocity]` descriptor
 * representing divergence-form conservative advection `∇·(v u)`.
 */
export function ConservativeConvectionPDETerm(
  vars: PDEVariablesInput,
  velocity: PDECoeffValue
): PDETermDescriptor {
  const v = normalizePDEVariables('ConservativeConvectionPDETerm', vars);
  if (velocity === undefined) {
    throw new TypeError('ConservativeConvectionPDETerm: velocity field is required');
  }
  const dep = formatVarName(v.dependent);
  const coords = `{${v.independent.join(', ')}}`;
  return {
    kind: 'ConservativeConvectionPDETerm',
    variables: v,
    coefficient: velocity,
    symbolicForm: `Inactive[Div][${formatPDECoeff(velocity)} * ${dep}, ${coords}]`,
  };
}

/**
 * Create a Wolfram `DerivativePDETerm[vars, orders, coeff]` descriptor
 * representing `coeff * ∂^{|orders|} u / ∂x_1^{orders[0]} ...`.
 */
export function DerivativePDETerm(
  vars: PDEVariablesInput,
  orders: number[],
  coeff: PDECoeffValue = 1
): PDETermDescriptor {
  const v = normalizePDEVariables('DerivativePDETerm', vars);
  if (!Array.isArray(orders) || orders.length === 0) {
    throw new TypeError(
      'DerivativePDETerm: orders must be a non-empty array of non-negative integers'
    );
  }
  const cleanOrders = orders.map((o, idx) => {
    const n = assertFiniteNumber('DerivativePDETerm', `orders[${idx}]`, o);
    if (!Number.isInteger(n) || n < 0) {
      throw new RangeError(
        `DerivativePDETerm: orders[${idx}] must be a non-negative integer (got ${n})`
      );
    }
    return n;
  });
  const dep = formatVarName(v.dependent);
  const allVars = v.time ? [v.time, ...v.independent] : v.independent;
  const derivSpec = cleanOrders.map((ord, i) => `${allVars[i] ?? `x${i}`}^${ord}`).join(', ');
  return {
    kind: 'DerivativePDETerm',
    variables: v,
    coefficient: coeff,
    orders: cleanOrders,
    symbolicForm: `${formatPDECoeff(coeff)} * D[${dep}, {${derivSpec}}]`,
  };
}

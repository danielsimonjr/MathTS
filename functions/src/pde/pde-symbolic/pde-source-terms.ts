/**
 * Wolfram-compatible zeroth-order and Laplacian PDE term builders:
 * `LaplacianPDETerm`, `ReactionPDETerm` and `SourcePDETerm`.
 *
 * @packageDocumentation
 */

import type { PDECoeffValue, PDETermDescriptor } from '../pde-core/types.js';
import { assertFiniteNumber } from '../pde-core/validation.js';
import {
  formatPDECoeff,
  formatVarName,
  normalizePDEVariables,
  type PDEVariablesInput,
} from './pde-terms.js';

/** Validate a PDE coefficient: a finite number, an array of finite numbers, or a callback. */
export function assertPDECoefficient(fn: string, name: string, value: unknown): PDECoeffValue {
  if (typeof value === 'number') return assertFiniteNumber(fn, name, value);
  if (typeof value === 'function') return value as PDECoeffValue;
  if (Array.isArray(value) && value.length > 0) {
    for (const [i, entry] of value.entries()) {
      if (Array.isArray(entry)) {
        entry.forEach((x, j) => assertFiniteNumber(fn, `${name}[${i}][${j}]`, x));
      } else {
        assertFiniteNumber(fn, `${name}[${i}]`, entry);
      }
    }
    return value as PDECoeffValue;
  }
  throw new TypeError(`${fn}: ${name} must be a number, a non-empty array or a callback`);
}

/**
 * Create a Wolfram `LaplacianPDETerm[vars]` descriptor: the Laplacian `∇²u`.
 *
 * The sign is that of the operator itself, so `LaplacianPDETerm(vars)` equals
 * `DiffusionPDETerm(vars, -1)`.
 */
export function LaplacianPDETerm(vars: PDEVariablesInput): PDETermDescriptor {
  const v = normalizePDEVariables('LaplacianPDETerm', vars);
  const coords = `{${v.independent.join(', ')}}`;
  return {
    kind: 'LaplacianPDETerm',
    variables: v,
    coefficient: 1,
    symbolicForm: `Inactive[Div][Inactive[Grad][${formatVarName(v.dependent)}, ${coords}], ${coords}]`,
  };
}

/** Create a Wolfram `ReactionPDETerm[vars, a]` descriptor: the reaction term `a u`. */
export function ReactionPDETerm(
  vars: PDEVariablesInput,
  reactionCoeff: PDECoeffValue
): PDETermDescriptor {
  const v = normalizePDEVariables('ReactionPDETerm', vars);
  const a = assertPDECoefficient('ReactionPDETerm', 'reactionCoeff', reactionCoeff);
  return {
    kind: 'ReactionPDETerm',
    variables: v,
    coefficient: a,
    symbolicForm: `${formatPDECoeff(a)} * ${formatVarName(v.dependent)}`,
  };
}

/**
 * Create a Wolfram `SourcePDETerm[vars, f]` descriptor. The term stands on the
 * operator side of the equation, as in `-∇·(c ∇u) + a u - f = 0`, so its
 * symbolic form is `-(f)`; `coefficient` holds `f` itself.
 */
export function SourcePDETerm(vars: PDEVariablesInput, source: PDECoeffValue): PDETermDescriptor {
  const v = normalizePDEVariables('SourcePDETerm', vars);
  const f = assertPDECoefficient('SourcePDETerm', 'source', source);
  return {
    kind: 'SourcePDETerm',
    variables: v,
    coefficient: f,
    symbolicForm: `-(${formatPDECoeff(f)})`,
  };
}

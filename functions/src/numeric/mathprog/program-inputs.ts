/**
 * Input checks shared by the linear, quadratic, integer and conic programming functions.
 *
 * @packageDocumentation
 */

import { vectorCoordinates, type ScientificVector } from '@danielsimonjr/mathts-matrix/internal';
import {
  nativeMatrixRows,
  type NativeMatrixInput,
} from '../../matrix-functions/acceleration/native-matrix-rows.js';

/** A matrix argument: nested rows, or a dense or sparse matrix object. */
export type ProgramMatrix = NativeMatrixInput<number[][]> | readonly (readonly number[])[];
/** A vector argument: an array, a typed array, or a row or column matrix object. */
export type ProgramVector = ScientificVector | readonly number[] | Float64Array;
/** Bounds for `n` variables: one number for all of them, or one entry each (`null` = open). */
export type ProgramBounds = number | ProgramVector | readonly (number | null | undefined)[] | null;

/** Linear constraints `A x ≤ b`, `Aeq x = beq`, `lb ≤ x ≤ ub`. Every field is optional. */
export interface LinearConstraintFields {
  /** Inequality matrix of `A x ≤ b`. */
  A?: ProgramMatrix | null;
  /** Inequality right-hand side. */
  b?: ProgramVector | null;
  /** Equality matrix of `Aeq x = beq`. */
  Aeq?: ProgramMatrix | null;
  /** Equality right-hand side. */
  beq?: ProgramVector | null;
  /** Lower bounds (one number or one per variable; `null` = none). */
  lb?: ProgramBounds;
  /** Upper bounds (one number or one per variable; `null` = none). */
  ub?: ProgramBounds;
}

/** Validated linear constraints with every field present. */
export interface DenseLinearConstraints {
  /** Inequality rows. */
  A: number[][];
  /** Inequality right-hand side. */
  b: number[];
  /** Equality rows. */
  Aeq: number[][];
  /** Equality right-hand side. */
  beq: number[];
  /** Lower bounds (`-Infinity` for none). */
  lb: number[];
  /** Upper bounds (`Infinity` for none). */
  ub: number[];
}

/**
 * Read a numeric vector argument.
 *
 * @param fn - Caller name for messages.
 * @param input - The argument.
 * @param label - Parameter name for messages.
 * @param opts - `length`: required length; `infinite`: accept `±Infinity` entries.
 * @returns A fresh `number[]`.
 */
export function readProgramVector(
  fn: string,
  input: unknown,
  label: string,
  opts: { length?: number; infinite?: boolean } = {}
): number[] {
  let raw: ArrayLike<unknown>;
  if (Array.isArray(input) || input instanceof Float64Array || input instanceof Float32Array) {
    raw = input;
    if (Array.isArray(input) && input.length > 0 && input.every((v) => Array.isArray(v))) {
      // A nested row or column.
      raw = input.length === 1 ? (input[0] as unknown[]) : input.flat(1);
      if (input.length > 1 && raw.length !== input.length) {
        throw new RangeError(`${fn}: ${label} must be a vector`);
      }
    }
  } else if (typeof input === 'object' && input !== null && 'toArray' in input) {
    raw = vectorCoordinates(fn, input as ScientificVector);
  } else {
    throw new TypeError(`${fn}: ${label} must be a vector of numbers`);
  }
  if (opts.length !== undefined && raw.length !== opts.length) {
    throw new RangeError(`${fn}: ${label} must have ${opts.length} entries, got ${raw.length}`);
  }
  return Array.from(raw, (v, i) => {
    if (typeof v !== 'number') throw new TypeError(`${fn}: ${label}[${i}] must be a number`);
    if (Number.isNaN(v) || (!opts.infinite && !Number.isFinite(v))) {
      throw new RangeError(
        `${fn}: ${label}[${i}] must be ${opts.infinite ? 'a number, not NaN' : 'finite'}`
      );
    }
    return v;
  });
}

/**
 * Read a matrix argument with `columns` columns and finite entries.
 *
 * @param fn - Caller name for messages.
 * @param input - Nested rows or a matrix object.
 * @param label - Parameter name for messages.
 * @param columns - Required column count.
 * @returns Fresh rows.
 */
export function readProgramMatrix(
  fn: string,
  input: unknown,
  label: string,
  columns: number
): number[][] {
  if (typeof input !== 'object' || input === null) {
    throw new TypeError(`${fn}: ${label} must be a matrix of numbers`);
  }
  const rows: unknown = nativeMatrixRows(input as NativeMatrixInput<number[][]>);
  if (!Array.isArray(rows)) throw new TypeError(`${fn}: ${label} must be a matrix of numbers`);
  return rows.map((row: unknown, i) =>
    readProgramVector(fn, row, `${label}[${i}]`, { length: columns })
  );
}

/**
 * Read bounds for `n` variables.
 *
 * @param fn - Caller name for messages.
 * @param input - One number, one entry per variable, or nothing.
 * @param label - Parameter name for messages.
 * @param n - Number of variables.
 * @param open - Value of a missing bound.
 * @returns `n` numbers, `±Infinity` where there is no bound.
 */
export function readProgramBounds(
  fn: string,
  input: ProgramBounds | undefined,
  label: string,
  n: number,
  open: number
): number[] {
  if (input === undefined || input === null) return new Array<number>(n).fill(open);
  if (typeof input === 'number') {
    if (Number.isNaN(input)) throw new RangeError(`${fn}: ${label} must not be NaN`);
    return new Array<number>(n).fill(input);
  }
  if (Array.isArray(input)) {
    if (input.length === 0) return new Array<number>(n).fill(open);
    return readProgramVector(
      fn,
      input.map((v: unknown) => (v === null || v === undefined ? open : v)),
      label,
      { length: n, infinite: true }
    );
  }
  return readProgramVector(fn, input, label, { length: n, infinite: true });
}

const isEmptyArray = (v: unknown): boolean =>
  v === undefined || v === null || (Array.isArray(v) && v.length === 0);

/**
 * Read `A x ≤ b`, `Aeq x = beq` and bounds, and check that the shapes agree.
 *
 * @param fn - Caller name for messages.
 * @param n - Number of variables.
 * @param input - The constraint fields.
 * @param defaults - Default lower bound (the default upper bound is `Infinity`).
 * @returns Dense constraints.
 */
export function readLinearConstraints(
  fn: string,
  n: number,
  input: LinearConstraintFields,
  defaults: { lb: number } = { lb: -Infinity }
): DenseLinearConstraints {
  const pair = (
    M: unknown,
    v: unknown,
    ml: string,
    vl: string,
    infinite: boolean
  ): { rows: number[][]; rhs: number[] } => {
    if (isEmptyArray(M) && isEmptyArray(v)) return { rows: [], rhs: [] };
    if (isEmptyArray(M) || isEmptyArray(v)) {
      throw new TypeError(`${fn}: ${ml} and ${vl} must be given together`);
    }
    const rows = readProgramMatrix(fn, M, ml, n);
    return { rows, rhs: readProgramVector(fn, v, vl, { length: rows.length, infinite }) };
  };
  const ineq = pair(input.A, input.b, 'A', 'b', true);
  const eq = pair(input.Aeq, input.beq, 'Aeq', 'beq', false);
  return {
    A: ineq.rows,
    b: ineq.rhs,
    Aeq: eq.rows,
    beq: eq.rhs,
    lb: readProgramBounds(fn, input.lb, 'lb', n, defaults.lb),
    ub: readProgramBounds(fn, input.ub, 'ub', n, Infinity),
  };
}

/**
 * Read a square symmetric matrix argument.
 *
 * @param fn - Caller name for messages.
 * @param input - The matrix.
 * @param label - Parameter name for messages.
 * @param n - Required order.
 * @param strict - Reject an asymmetric matrix; without it the symmetric part is used, which gives
 *   the same quadratic form.
 * @returns The symmetric part of the matrix as fresh rows.
 */
export function readSymmetricMatrix(
  fn: string,
  input: unknown,
  label: string,
  n: number,
  strict = false
): number[][] {
  const M = readProgramMatrix(fn, input, label, n);
  if (M.length !== n) throw new RangeError(`${fn}: ${label} must be ${n} x ${n}`);
  const differs = (a: number, b: number): boolean =>
    Math.abs(a - b) > 1e-10 * Math.max(1, Math.abs(a), Math.abs(b));
  if (strict && M.some((row, i) => row.some((v, j) => differs(v, M[j][i])))) {
    throw new RangeError(`${fn}: ${label} must be symmetric`);
  }
  return M.map((row, i) => row.map((v, j) => 0.5 * (v + M[j][i])));
}

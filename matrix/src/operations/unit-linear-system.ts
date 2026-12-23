/**
 * Units through linear systems and least-squares fits: derives the unit of every unknown of
 * `A x = b`, reduces the system to plain numbers and re-attaches the units to the solution.
 * @packageDocumentation
 */

import { Unit, isMatrix, type UnitInstance } from '@danielsimonjr/mathts-core';
import { DimensionError } from '@danielsimonjr/mathts-core/internal';
import { isNativeMatrix } from '../types/Matrix.js';
import {
  coerceUnitProductOrQuotient,
  convertToUnitScale,
  derivedUnitScale,
  isUnitValue,
  unitToNumber,
  valuelessUnit,
  type NumericOrUnit,
} from './unit-scales.js';

/**
 * True when a vector, a nested array or a matrix holds at least one Unit entry. A native
 * `DenseMatrix` / `SparseMatrix` stores numbers only, so it is not scanned.
 */
export function holdsUnits(input: unknown): boolean {
  if (Array.isArray(input)) {
    return input.some((e) => isUnitValue(e) || (Array.isArray(e) && holdsUnits(e)));
  }
  if (isNativeMatrix(input) || !isMatrix(input)) return false;
  return holdsUnits((input as { toArray(): unknown }).toArray());
}

/** The product or the quotient of two unit scales; a dimensionless result is a plain factor. */
export function combineUnitScales(
  a: NumericOrUnit,
  b: NumericOrUnit,
  op: 'multiply' | 'divide'
): NumericOrUnit {
  if (typeof a === 'number' && typeof b === 'number') return op === 'multiply' ? a * b : a / b;
  const left = typeof a === 'number' ? new Unit(a) : a;
  const right = typeof b === 'number' ? new Unit(b) : b;
  return coerceUnitProductOrQuotient(op === 'multiply' ? left.multiply(right) : left.divide(right));
}

/**
 * Re-attach a scale of {@link derivedUnitScale} or {@link combineUnitScales} to a number: the
 * quantity `value · scale`. A plain factor gives a number, and so does a non-finite value, because
 * a Unit cannot hold one.
 */
export function attachUnitScale(value: number, scale: NumericOrUnit): NumericOrUnit {
  if (typeof scale === 'number') return value * scale;
  if (!Number.isFinite(value)) return value;
  const template = valuelessUnit(scale);
  const factor =
    scale.value === null ? 1 : unitToNumber('attachUnitScale', scale, template, 'scale');
  return coerceUnitProductOrQuotient(new Unit(value * factor, template));
}

/** The units of the coefficients of `Σ c_k x^k`: `yUnit / xUnit^k` for `k = 0 … degree`. */
export function polynomialCoefficientScales(
  yUnit: UnitInstance | null,
  xUnit: UnitInstance | null,
  degree: number
): NumericOrUnit[] {
  return Array.from({ length: degree + 1 }, (_, k) =>
    derivedUnitScale(yUnit, k === 0 ? null : xUnit, k === 0 ? 1 : k)
  );
}

/**
 * `u` without its value; a scale with an offset (`degC`, `degF`) becomes `K` or `degR`. It is the
 * unit of a difference (a standard error, a residual) and of an absolute reading.
 */
export function offsetFreeUnit(u: UnitInstance): UnitInstance {
  const offset = u.units.length === 1 && u.units[0]!.unit.offset !== 0 ? u.units[0]!.unit : null;
  if (offset === null) return valuelessUnit(u);
  return new Unit(null, offset.value === 1 ? 'K' : 'degR');
}

/** A linear system in plain numbers, with the scale that turns each unknown into a quantity. */
export interface UnitLinearSystem {
  readonly A: number[][];
  readonly b: number[];
  /** `x_j` of the original system is `x_j` of this system times `xScales[j]`. */
  readonly xScales: NumericOrUnit[];
  /** The scale of each equation. */
  readonly rowScales: NumericOrUnit[];
}

/**
 * Reduce `A x = b` with Unit entries to plain numbers. The unit of `x_j` is the unit of `b_i`
 * over the unit of `A_ij`, and it must be the same for every equation `i`, so a matrix may hold
 * entries of different dimensions (a stiffness matrix with forces and moments). A plain number is
 * dimensionless, except a plain `0`, which is a zero of any dimension. A right-hand side in
 * `degC` or `degF` is read as an absolute temperature.
 *
 * @param fn - Name of the caller, for the error messages.
 * @param A - The rows of the coefficient matrix.
 * @param b - The right-hand side, one entry per row.
 * @param commonRhs - Require one dimension for every entry of `b` (a least-squares residual adds
 *   the squares of the equations, so it has no meaning otherwise).
 * @returns The reduced system.
 * @throws {TypeError} when an entry is not a number or a valued real Unit.
 * @throws {DimensionError} when the units of the equations do not agree.
 */
export function reduceUnitSystem(
  fn: string,
  A: readonly (readonly unknown[])[],
  b: readonly unknown[],
  commonRhs: boolean
): UnitLinearSystem {
  const m = A.length;
  const n = m === 0 ? 0 : A[0]!.length;
  if (A.some((row) => row.length !== n)) throw new TypeError(`${fn}: A must be rectangular`);
  if (b.length !== m) throw new RangeError(`${fn}: b has length ${b.length}, expected ${m}`);

  const scaleOf = (e: unknown, role: string): NumericOrUnit | undefined => {
    if (isUnitValue(e)) {
      if (e.value == null) throw new TypeError(`${fn}: ${role} cannot be a valueless unit`);
      return new Unit(1, offsetFreeUnit(e));
    }
    if (typeof e !== 'number') throw new TypeError(`${fn}: ${role} must be a number or Unit`);
    return e === 0 ? undefined : 1;
  };

  const rows = b.map((e, i) => scaleOf(e, `b[${i}]`));
  if (commonRhs) {
    const first = rows.find((s) => s !== undefined);
    rows.forEach((s, i) => {
      const same =
        s === undefined ||
        (isUnitValue(s) ? isUnitValue(first) && s.equalBase(first) : !isUnitValue(first));
      if (!same) throw new DimensionError(`${fn}: b[${i}] has another dimension than b[0]`);
      if (first !== undefined) rows[i] = first;
    });
  }
  const cols = new Array<NumericOrUnit | undefined>(n).fill(undefined);
  const entries = A.map((row, i) => row.map((e, j) => scaleOf(e, `A[${i}][${j}]`)));

  // Spread the known scales over the equations and the unknowns that share a nonzero entry.
  for (let seeded = true; seeded;) {
    for (let changed = true; changed;) {
      changed = false;
      for (let i = 0; i < m; i++) {
        for (let j = 0; j < n; j++) {
          const a = entries[i]![j];
          if (a === undefined) continue;
          if (rows[i] !== undefined && cols[j] === undefined) {
            cols[j] = combineUnitScales(rows[i]!, a, 'divide');
            changed = true;
          } else if (rows[i] === undefined && cols[j] !== undefined) {
            rows[i] = combineUnitScales(cols[j]!, a, 'multiply');
            changed = true;
          }
        }
      }
    }
    // An independent block whose right-hand side is all plain zeros has no unit of its own.
    const free = rows.indexOf(undefined);
    seeded = free >= 0;
    if (seeded) rows[free] = 1;
  }
  const xScales = cols.map((c) => c ?? 1);
  const rowScales = rows.map((r) => r ?? 1);

  const toNumber = (e: unknown, scale: NumericOrUnit, role: string): number =>
    e === 0 ? 0 : convertToUnitScale(fn, e, scale, role);
  return {
    A: A.map((row, i) =>
      row.map((e, j) =>
        toNumber(e, combineUnitScales(rowScales[i]!, xScales[j]!, 'divide'), `A[${i}][${j}]`)
      )
    ),
    b: b.map((e, i) => toNumber(e, rowScales[i]!, `b[${i}]`)),
    xScales,
    rowScales,
  };
}

/**
 * The same system with every scale in coherent SI units. A symmetric matrix of Units stays
 * symmetric in it, which the scales of {@link reduceUnitSystem} do not promise (`kN` against `m`).
 */
export function coherentUnitSystem(system: UnitLinearSystem): UnitLinearSystem {
  const factor = (s: NumericOrUnit): number =>
    typeof s === 'number' ? s : s.value === null ? 1 : Number(s.value);
  const coherent = (s: NumericOrUnit, f: number): NumericOrUnit =>
    typeof s === 'number' ? 1 : combineUnitScales(s, f, 'divide');
  const rows = system.rowScales.map(factor);
  const cols = system.xScales.map(factor);
  return {
    A: system.A.map((row, i) => row.map((v, j) => (v * rows[i]!) / cols[j]!)),
    b: system.b.map((v, i) => v * rows[i]!),
    xScales: system.xScales.map((s, j) => coherent(s, cols[j]!)),
    rowScales: system.rowScales.map((s, i) => coherent(s, rows[i]!)),
  };
}

/** Rows of a nested array or of a matrix, with no conversion of the entries. */
export function unitMatrixRows(fn: string, A: unknown, role = 'A'): unknown[][] {
  const data: unknown = Array.isArray(A)
    ? A
    : isMatrix(A) || isNativeMatrix(A)
      ? (A as { toArray(): unknown }).toArray()
      : undefined;
  if (!Array.isArray(data) || !data.every(Array.isArray)) {
    throw new TypeError(`${fn}: ${role} must be a matrix or a nested array`);
  }
  return data as unknown[][];
}

/**
 * Read a right-hand side with Unit entries as columns: a vector, an `m x 1` matrix (one column,
 * `isVector` true for the vector) or an `m x k` matrix.
 */
export function unitRhsColumns(
  fn: string,
  b: unknown
): { columns: unknown[][]; isVector: boolean } {
  const data: unknown = Array.isArray(b)
    ? b
    : isMatrix(b) || isNativeMatrix(b)
      ? (b as { toArray(): unknown }).toArray()
      : ArrayBuffer.isView(b)
        ? Array.from(b as Float64Array)
        : undefined;
  if (!Array.isArray(data)) throw new TypeError(`${fn}: b must be a vector or a matrix`);
  if (data.length === 0 || !Array.isArray(data[0])) return { columns: [data], isVector: true };
  const rows = data as unknown[][];
  const k = rows[0]!.length;
  if (!rows.every((r) => Array.isArray(r) && r.length === k)) {
    throw new TypeError(`${fn}: b must be a vector or a rectangular matrix`);
  }
  return {
    columns: Array.from({ length: k }, (_, c) => rows.map((r) => r[c])),
    isVector: false,
  };
}

/** Vector or matrix of coefficients that may hold Unit entries. */
export type NumericOrUnitMatrix =
  readonly (readonly NumericOrUnit[])[] | { toArray(): unknown; readonly isMatrix?: boolean };

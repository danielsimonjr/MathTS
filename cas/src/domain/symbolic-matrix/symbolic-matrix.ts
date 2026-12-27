/**
 * Symbolic Matrix Algebra and MATLAB-compatible unified matrix dispatchers.
 *
 * Implements `SymbolicMatrix` and standalone symbolic matrix operations
 * (`symMatrix`, `symDet`, `symInv`, `symEig`, `symLu`, `symChol`, `symColspace`,
 * `symCond`, `symCtranspose`, `symDiag`, `symExpm`, `symLogm`, `symFunm`,
 * `symRank`, `symJordan`), plus unified numeric+symbolic MATLAB functions
 * (`adjoint`, `chol`, `colspace`, `eig`, `jordan`, `logm`, `lu`).
 *
 * Numeric matrix kernels in `matrix/` and `typed/matrix-ops/` remain untouched
 * and preserve full double-precision performance.
 *
 * @packageDocumentation
 */

import { notSquareError } from '@danielsimonjr/mathts-core/internal';
import {
  chol as matrixChol,
  eig as matrixEig,
  lu as matrixLu,
  DenseMatrix,
  isDenseMatrix,
} from '@danielsimonjr/mathts-matrix';
import {
  isSymMatrixValue,
  isSymValue,
  type SymMatrixValue,
  type SymValue,
} from '../../../../functions/src/shared/sym-brand.js';
import { cancel, variables } from '../../../../functions/src/typed/algebra.js';
import {
  jordanForm,
  matrixLogm,
  rowReduce,
  type JordanResult,
} from '../../../../functions/src/typed/matrix-ops.js';
import { derivative as factoryDerivative } from '../../../../functions/src/factories/index.js';
import { hasAssumption } from '../symbolic-core/assumptions.js';
import { casSimplify } from '../symbolic-core/batch.js';
import {
  abstractParameters,
  formatMPoly,
  mpolyDet,
  mpolyIsZero,
  mpolyNeg,
  restoreParameters,
  tryParseExactMPoly,
  type MPoly,
} from '../symbolic-polynomial/exact-mpoly.js';
import { formatSymbolicQuotient } from '../symbolic-solve/parametric-poly.js';
import { SolveValues, type SolveValue } from '../symbolic-solve/parametric-system-solve.js';

/** Accepted scalar entry in a symbolic matrix constructor. */
export type SymEntryInput = string | number | SymValue;

/** Accepted matrix input for symbolic matrix operations. */
export type SymMatrixInput =
  SymbolicMatrix | SymMatrixValue | readonly (readonly SymEntryInput[])[];

/** Result of {@link symEig}. */
export interface SymbolicEigResult {
  /** Exact eigenvalues (symbolic strings or numbers). */
  values: SolveValue[];
  /** Corresponding symbolic eigenvectors (columns, each an array of length `n`). */
  vectors: string[][];
  /** Characteristic polynomial `det(lambda*I - A)` in `'lambda'`. */
  charPoly: string;
}

/** Result of {@link symLu}. */
export interface SymbolicLuResult {
  /** Lower triangular unit-diagonal matrix `L`. */
  L: string[][];
  /** Upper triangular matrix `U`. */
  U: string[][];
  /** Row permutation matrix `P` satisfying `P * A = L * U`. */
  P: string[][];
}

/** Result of {@link symJordan}. */
export interface SymbolicJordanResult {
  /** Symbolic Jordan normal form `J`. */
  J: string[][];
  /** Generalized eigenvector matrix `P` satisfying `A * P = P * J`. */
  P: string[][];
}

// =============================================================================
// Symbolic scalar expression algebra helpers (exact polynomial/rational aware)
// =============================================================================

function entryToString(v: SymEntryInput): string {
  if (typeof v === 'number') {
    if (!Number.isFinite(v)) return String(v);
    return Object.is(v, -0) ? '0' : String(v);
  }
  if (typeof v === 'string') return v.trim();
  if (isSymValue(v)) return v.expr.trim();
  throw new TypeError(`Expected number, string, or SymExpr matrix entry, got ${typeof v}`);
}

/** Test whether a 2D array contains any non-numeric (symbolic string or SymValue) entry. */
export function isSymbolicMatrixInput(value: unknown): value is SymMatrixInput {
  if (isSymMatrixValue(value)) return true;
  if (!Array.isArray(value) || value.length === 0) return false;
  if (!Array.isArray(value[0])) return false;
  for (const row of value) {
    if (!Array.isArray(row)) return false;
    for (const cell of row) {
      if (typeof cell === 'string' || isSymValue(cell)) return true;
    }
  }
  return false;
}

/** Normalize a symbolic matrix input into a rectangular `string[][]`. */
function toSymRows(input: SymMatrixInput, fnName: string): string[][] {
  if (isSymMatrixValue(input)) {
    return input.entries.map((r) => [...r]);
  }
  if (!Array.isArray(input)) {
    throw new TypeError(`${fnName}: expected a 2D array or SymbolicMatrix`);
  }
  if (input.length === 0) return [];
  if (!Array.isArray(input[0])) {
    throw new TypeError(`${fnName}: expected a 2D matrix`);
  }
  const cols = input[0].length;
  return input.map((row, i) => {
    if (!Array.isArray(row) || row.length !== cols) {
      throw new RangeError(`${fnName}: row ${i} has inconsistent length (expected ${cols})`);
    }
    return row.map(entryToString);
  });
}

function assertSquareSym(rows: string[][], fnName: string): number {
  const n = rows.length;
  if (n === 0) return 0;
  if (rows[0].length !== n) {
    throw notSquareError(`${fnName}: matrix must be square (got ${n}x${rows[0].length})`);
  }
  return n;
}

function needsParensAdd(s: string): boolean {
  const t = s.trim();
  let depth = 0;
  for (let i = 1; i < t.length; i++) {
    const c = t[i];
    if (c === '(') depth++;
    else if (c === ')') depth--;
    else if (depth === 0 && (c === '+' || c === '-')) return true;
  }
  return false;
}

function needsParensDivDenom(s: string): boolean {
  const t = s.trim();
  if (needsParensAdd(t)) return true;
  let depth = 0;
  for (let i = 0; i < t.length; i++) {
    const c = t[i];
    if (c === '(') depth++;
    else if (c === ')') depth--;
    else if (depth === 0 && (c === '*' || c === '/')) return true;
  }
  return false;
}

function wrapForMul(s: string): string {
  return needsParensAdd(s) ? `(${s})` : s;
}

/** Simplify a symbolic scalar expression via exact polynomial canonicalization or `casSimplify`. */
export function symScalarSimplify(expr: string): string {
  const s = expr.trim();
  if (s === '' || s === '0' || s === '-0') return '0';
  // Try exact polynomial normalization first (with non-poly calls abstracted)
  const { text, atoms, placeholder } = abstractParameters(s);
  const vars = variables(text);
  const mp = tryParseExactMPoly(text, vars);
  if (mp !== null) {
    return restoreParameters(formatMPoly(mp), atoms, placeholder);
  }
  // Check top-level fraction num/den where both are polynomials
  const fracSplit = splitTopLevelFraction(s);
  if (fracSplit !== null) {
    const { text: nt, atoms: na, placeholder: np } = abstractParameters(fracSplit.num);
    const { text: dt, atoms: da } = abstractParameters(fracSplit.den);
    // Only simplify ratio cleanly if both use the same atom map (no mismatched placeholders)
    if (na.size === 0 && da.size === 0) {
      const allV = [...new Set([...variables(nt), ...variables(dt)])].sort();
      const mn = tryParseExactMPoly(nt, allV);
      const md = tryParseExactMPoly(dt, allV);
      if (mn !== null && md !== null && !mpolyIsZero(md)) {
        return formatSymbolicQuotient(mn, md, na, np);
      }
    }
  }
  try {
    const cancelled = cancel(s);
    return casSimplify(cancelled);
  } catch {
    return casSimplify(s);
  }
}

/** Numerator and denominator of a product with one division; `a/b*c` is `(a*c)/b`. */
function splitTopLevelFraction(expr: string): { num: string; den: string } | null {
  let depth = 0;
  let slashPos = -1;
  let end = expr.length;
  for (let i = 0; i < expr.length; i++) {
    const c = expr[i];
    if (c === '(') depth++;
    else if (c === ')') depth--;
    else if (depth === 0) {
      if ((c === '+' || c === '-') && i > 0) return null;
      if (c === '/') {
        if (slashPos !== -1) return null;
        slashPos = i;
      } else if (c === '*' && slashPos !== -1 && end === expr.length) end = i;
    }
  }
  if (slashPos === -1) return null;
  return {
    num: expr.slice(0, slashPos).trim() + expr.slice(end),
    den: expr.slice(slashPos + 1, end).trim(),
  };
}

function sIsZero(expr: string): boolean {
  const s = symScalarSimplify(expr);
  return s === '0' || s === '-0';
}

function sNeg(a: string): string {
  const s = symScalarSimplify(a);
  if (s === '0') return '0';
  return symScalarSimplify(`-(${s})`);
}

function sAdd(a: string, b: string): string {
  const sa = symScalarSimplify(a);
  const sb = symScalarSimplify(b);
  if (sa === '0') return sb;
  if (sb === '0') return sa;
  return symScalarSimplify(`(${sa}) + (${sb})`);
}

function sSub(a: string, b: string): string {
  const sa = symScalarSimplify(a);
  const sb = symScalarSimplify(b);
  if (sb === '0') return sa;
  if (sa === '0') return sNeg(sb);
  if (sa === sb) return '0';
  return symScalarSimplify(`(${sa}) - (${sb})`);
}

function sMul(a: string, b: string): string {
  const sa = symScalarSimplify(a);
  const sb = symScalarSimplify(b);
  if (sa === '0' || sb === '0') return '0';
  if (sa === '1') return sb;
  if (sb === '1') return sa;
  if (sa === '-1') return sNeg(sb);
  if (sb === '-1') return sNeg(sa);
  return symScalarSimplify(`${wrapForMul(sa)}*${wrapForMul(sb)}`);
}

function sDiv(a: string, b: string): string {
  const sa = symScalarSimplify(a);
  const sb = symScalarSimplify(b);
  if (sb === '0') throw new RangeError('Symbolic matrix division by zero');
  if (sa === '0') return '0';
  if (sb === '1') return sa;
  if (sb === '-1') return sNeg(sa);
  if (sa === sb) return '1';
  // Try exact polynomial ratio simplification
  const allV = [...new Set([...variables(sa), ...variables(sb)])].sort();
  const ma = tryParseExactMPoly(sa, allV);
  const mb = tryParseExactMPoly(sb, allV);
  if (ma !== null && mb !== null) {
    return formatSymbolicQuotient(ma, mb, new Map(), /a^/);
  }
  const numPart = needsParensAdd(sa) ? `(${sa})` : sa;
  const denPart = needsParensDivDenom(sb) ? `(${sb})` : sb;
  return symScalarSimplify(`${numPart}/${denPart}`);
}

function sSqrt(a: string): string {
  const s = symScalarSimplify(a);
  if (s === '0' || s === '1') return s;
  const num = Number(s);
  if (Number.isFinite(num) && num >= 0) {
    const r = Math.round(Math.sqrt(num));
    if (r * r === num) return String(r);
  }
  return `sqrt(${s})`;
}

function sConj(expr: string): string {
  const s = symScalarSimplify(expr);
  if (s === '0') return '0';
  // Purely numeric real constant
  if (/^-?\d+(?:\.\d+)?(?:\/\d+)?$/.test(s)) return s;
  // Simple `a + b*i` or `a - b*i` with real numeric parts
  if (s === 'i') return '-i';
  if (s === '-i') return 'i';
  if (/\bi\b/.test(s)) {
    // Flip sign of imaginary unit `i` when other symbols are numeric or assumed real
    const otherVars = variables(s).filter((v) => v !== 'i');
    if (otherVars.every((v) => hasAssumption(v, 'real'))) {
      const flipped = s.replace(/\bi\b/g, '(-i)');
      const simplified = symScalarSimplify(flipped)
        .replace(/\+\s*\(-i\)/g, '- i')
        .replace(/-\s*\(-i\)/g, '+ i')
        .replace(/^\(-i\)$/, '-i');
      const leadNegI = /^-(?:(\d+(?:\.\d+)?\*))?i\s*\+\s*(.+)$/.exec(simplified);
      if (leadNegI) {
        return `${leadNegI[2]} - ${leadNegI[1] ?? ''}i`;
      }
      const leadPosI = /^(?:(\d+(?:\.\d+)?\*))?i\s*\+\s*(.+)$/.exec(simplified);
      if (leadPosI) {
        return `${leadPosI[2]} + ${leadPosI[1] ?? ''}i`;
      }
      return simplified;
    }
  }
  const free = variables(s);
  if (free.length > 0 && free.every((v) => hasAssumption(v, 'real'))) {
    return s;
  }
  return `conj(${s})`;
}

// =============================================================================
// Exact MPoly-backed matrix helpers when all entries are polynomials
// =============================================================================

function tryLiftToMPolyMatrix(
  rows: string[][]
): { mat: MPoly[][]; vars: string[]; atoms: Map<string, string>; placeholder: RegExp } | null {
  const joined = rows.flat().join(' + ');
  const { atoms, placeholder } = abstractParameters(joined);
  const replaceAtoms = (s: string): string => {
    let out = s;
    for (const [k, src] of atoms.entries()) out = out.split(src).join(k);
    return out;
  };
  const rewritten = rows.map((r) => r.map(replaceAtoms));
  const varSet = new Set<string>();
  for (const r of rewritten) {
    for (const cell of r) {
      for (const v of variables(cell)) varSet.add(v);
    }
  }
  const vars = [...varSet].sort();
  const mat: MPoly[][] = [];
  for (const r of rewritten) {
    const mRow: MPoly[] = [];
    for (const cell of r) {
      const p = tryParseExactMPoly(cell, vars);
      if (p === null) return null;
      mRow.push(p);
    }
    mat.push(mRow);
  }
  return { mat, vars, atoms, placeholder };
}

function symMatMulRows(A: string[][], B: string[][]): string[][] {
  const m = A.length;
  const k = A[0]?.length ?? 0;
  const n = B[0]?.length ?? 0;
  if (B.length !== k) {
    throw new RangeError(
      `Symbolic matrix multiply dimension mismatch: ${m}x${k} and ${B.length}x${n}`
    );
  }
  const out: string[][] = Array.from({ length: m }, () => new Array<string>(n).fill('0'));
  for (let i = 0; i < m; i++) {
    for (let j = 0; j < n; j++) {
      let acc = '0';
      for (let t = 0; t < k; t++) {
        acc = sAdd(acc, sMul(A[i][t], B[t][j]));
      }
      out[i][j] = acc;
    }
  }
  return out;
}

function symEye(n: number): string[][] {
  return Array.from({ length: n }, (_, i) =>
    Array.from({ length: n }, (_, j) => (i === j ? '1' : '0'))
  );
}

// =============================================================================
// SymbolicMatrix class
// =============================================================================

/**
 * Symbolic matrix holding expression strings and providing exact symbolic
 * linear algebra operations (`det`, `inv`, `adjoint`, `eig`, `lu`, `chol`,
 * `colspace`, `cond`, `ctranspose`, `diag`, `expm`, `logm`, `funm`, `rank`,
 * `jordan`).
 */
export class SymbolicMatrix implements SymMatrixValue {
  readonly __mathtsSymMatrix = true as const;
  readonly rows: number;
  readonly cols: number;
  readonly entries: readonly (readonly string[])[];

  constructor(entries: readonly (readonly SymEntryInput[])[]) {
    const normalized = toSymRows(entries, 'SymbolicMatrix');
    this.rows = normalized.length;
    this.cols = normalized[0]?.length ?? 0;
    this.entries = normalized.map((r) => Object.freeze([...r]));
  }

  /** Read entry `(i, j)`. */
  get(i: number, j: number): string {
    if (i < 0 || i >= this.rows || j < 0 || j >= this.cols) {
      throw new RangeError(
        `SymbolicMatrix.get: index (${i}, ${j}) out of bounds for ${this.rows}x${this.cols}`
      );
    }
    return this.entries[i][j];
  }

  /** Return a fresh mutable `string[][]` copy of the entries. */
  toArray(): string[][] {
    return this.entries.map((r) => [...r]);
  }

  /** Format as MATLAB/MathTS matrix string `[[a, b], [c, d]]`. */
  toString(): string {
    return '[' + this.entries.map((r) => '[' + r.join(', ') + ']').join(', ') + ']';
  }

  /** Matrix transpose `A^T`. */
  transpose(): SymbolicMatrix {
    const out: string[][] = Array.from({ length: this.cols }, (_, j) =>
      Array.from({ length: this.rows }, (_, i) => this.entries[i][j])
    );
    return new SymbolicMatrix(out);
  }

  /** Conjugate transpose `A^H`. */
  ctranspose(): SymbolicMatrix {
    return new SymbolicMatrix(symCtranspose(this));
  }

  /** Exact symbolic determinant. */
  det(): string {
    return symDet(this);
  }

  /** Exact symbolic adjugate matrix `adj(A)`. */
  adjoint(): SymbolicMatrix {
    return new SymbolicMatrix(symAdjoint(this));
  }

  /** Exact symbolic inverse `A^{-1}`. */
  inv(): SymbolicMatrix {
    return new SymbolicMatrix(symInv(this));
  }

  /** Symbolic trace (sum of diagonal entries). */
  trace(): string {
    const n = assertSquareSym(this.toArray(), 'SymbolicMatrix.trace');
    let acc = '0';
    for (let i = 0; i < n; i++) acc = sAdd(acc, this.entries[i][i]);
    return acc;
  }

  /** Exact symbolic rank. */
  rank(): number {
    return symRank(this);
  }

  /** Symbolic column space basis. */
  colspace(): SymbolicMatrix {
    return new SymbolicMatrix(symColspace(this));
  }

  /** Symbolic LU decomposition. */
  lu(): SymbolicLuResult {
    return symLu(this);
  }

  /** Symbolic Cholesky decomposition. */
  chol(triangle: 'upper' | 'lower' = 'upper'): SymbolicMatrix {
    return new SymbolicMatrix(symChol(this, triangle));
  }

  /** Symbolic eigendecomposition. */
  eig(): SymbolicEigResult {
    return symEig(this);
  }

  /** Symbolic condition number. */
  cond(p: 1 | 2 | 'fro' | typeof Infinity = 2): string {
    return symCond(this, p);
  }

  /** Extract the `k`-th diagonal as a `string[]`. */
  diag(k = 0): string[] {
    return symDiag(this, k) as string[];
  }

  /** Symbolic matrix exponential `exp(A)`. */
  expm(): SymbolicMatrix {
    return new SymbolicMatrix(symExpm(this));
  }

  /** Symbolic matrix logarithm `log(A)`. */
  logm(): SymbolicMatrix {
    return new SymbolicMatrix(symLogm(this));
  }

  /** Symbolic matrix function `f(A)`. */
  funm(fnName: string): SymbolicMatrix {
    return new SymbolicMatrix(symFunm(this, fnName));
  }

  /** Symbolic Jordan normal form. */
  jordan(): SymbolicJordanResult {
    return symJordan(this);
  }

  /** Entrywise matrix addition `this + other`. */
  add(other: SymMatrixInput): SymbolicMatrix {
    const B = toSymRows(other, 'SymbolicMatrix.add');
    if (B.length !== this.rows || (B[0]?.length ?? 0) !== this.cols) {
      throw new RangeError('SymbolicMatrix.add: matrix dimensions must agree');
    }
    return new SymbolicMatrix(this.entries.map((r, i) => r.map((v, j) => sAdd(v, B[i][j]))));
  }

  /** Entrywise matrix subtraction `this - other`. */
  sub(other: SymMatrixInput): SymbolicMatrix {
    const B = toSymRows(other, 'SymbolicMatrix.sub');
    if (B.length !== this.rows || (B[0]?.length ?? 0) !== this.cols) {
      throw new RangeError('SymbolicMatrix.sub: matrix dimensions must agree');
    }
    return new SymbolicMatrix(this.entries.map((r, i) => r.map((v, j) => sSub(v, B[i][j]))));
  }

  /** Matrix multiplication `this * other`. */
  mul(other: SymMatrixInput): SymbolicMatrix {
    return new SymbolicMatrix(
      symMatMulRows(this.toArray(), toSymRows(other, 'SymbolicMatrix.mul'))
    );
  }

  /** Integer matrix power `this^p`. */
  pow(p: number): SymbolicMatrix {
    if (!Number.isInteger(p)) {
      throw new RangeError(`SymbolicMatrix.pow: exponent must be an integer, got ${p}`);
    }
    const n = assertSquareSym(this.toArray(), 'SymbolicMatrix.pow');
    if (p === 0) return new SymbolicMatrix(symEye(n));
    let base = p < 0 ? symInv(this) : this.toArray();
    let exp = Math.abs(p);
    let acc = symEye(n);
    while (exp > 0) {
      if ((exp & 1) === 1) acc = symMatMulRows(acc, base);
      exp >>= 1;
      if (exp > 0) base = symMatMulRows(base, base);
    }
    return new SymbolicMatrix(acc);
  }
}

/**
 * Construct a {@link SymbolicMatrix} from a 2D array of expression strings,
 * numbers, or `SymExpr` values.
 *
 * @param entries - 2D array of symbolic or numeric entries, or an existing `SymbolicMatrix`
 * @returns A `SymbolicMatrix` instance
 */
export function symMatrix(entries: SymMatrixInput): SymbolicMatrix {
  if (entries instanceof SymbolicMatrix) return entries;
  return new SymbolicMatrix(toSymRows(entries, 'symMatrix'));
}

// =============================================================================
// Core Symbolic Matrix Operations
// =============================================================================

function cofactorDetStrings(M: string[][]): string {
  const n = M.length;
  if (n === 0) return '1';
  if (n === 1) return symScalarSimplify(M[0][0]);
  if (n === 2) return sSub(sMul(M[0][0], M[1][1]), sMul(M[0][1], M[1][0]));
  let acc = '0';
  for (let j = 0; j < n; j++) {
    if (sIsZero(M[0][j])) continue;
    const sub: string[][] = [];
    for (let r = 1; r < n; r++) {
      const row: string[] = [];
      for (let c = 0; c < n; c++) if (c !== j) row.push(M[r][c]);
      sub.push(row);
    }
    const term = sMul(M[0][j], cofactorDetStrings(sub));
    acc = j % 2 === 0 ? sAdd(acc, term) : sSub(acc, term);
  }
  return acc;
}

/**
 * Compute the exact symbolic determinant of a square matrix of expression strings.
 *
 * Uses fraction-free Bareiss elimination over `Q[vars]` when all entries are
 * polynomials, and cofactor expansion over symbolic expressions otherwise.
 *
 * @param A - Square symbolic matrix (`SymbolicMatrix` or 2D array)
 * @returns Simplified symbolic determinant expression string
 */
export function symDet(A: SymMatrixInput): string {
  const rows = toSymRows(A, 'symDet');
  const n = assertSquareSym(rows, 'symDet');
  if (n === 0) return '1';
  const lifted = tryLiftToMPolyMatrix(rows);
  if (lifted !== null) {
    const det = mpolyDet(lifted.mat, lifted.vars);
    return restoreParameters(formatMPoly(det), lifted.atoms, lifted.placeholder);
  }
  return cofactorDetStrings(rows);
}

/** Compute the classical adjugate (transpose of cofactor matrix) of a symbolic matrix. */
function symAdjoint(A: SymMatrixInput): string[][] {
  const rows = toSymRows(A, 'adjoint');
  const n = assertSquareSym(rows, 'adjoint');
  if (n === 0) return [];
  if (n === 1) return [['1']];

  const lifted = tryLiftToMPolyMatrix(rows);
  const out: string[][] = Array.from({ length: n }, () => new Array<string>(n).fill('0'));

  for (let i = 0; i < n; i++) {
    for (let j = 0; j < n; j++) {
      const sign = (i + j) % 2 === 0 ? 1 : -1;
      if (lifted !== null) {
        const sub: MPoly[][] = [];
        for (let r = 0; r < n; r++) {
          if (r === i) continue;
          const row: MPoly[] = [];
          for (let c = 0; c < n; c++) if (c !== j) row.push(lifted.mat[r][c]);
          sub.push(row);
        }
        const minor = mpolyDet(sub, lifted.vars);
        const signed = sign === 1 ? minor : mpolyNeg(minor);
        // Transpose: adj[j][i] = (-1)^(i+j) * M_{i,j}
        out[j][i] = restoreParameters(formatMPoly(signed), lifted.atoms, lifted.placeholder);
      } else {
        const sub: string[][] = [];
        for (let r = 0; r < n; r++) {
          if (r === i) continue;
          const row: string[] = [];
          for (let c = 0; c < n; c++) if (c !== j) row.push(rows[r][c]);
          sub.push(row);
        }
        const minor = cofactorDetStrings(sub);
        out[j][i] = sign === 1 ? minor : sNeg(minor);
      }
    }
  }
  return out;
}

/** Exact numeric determinant helper for numeric adjugate. */
function numericDetSmall(M: number[][]): number {
  const n = M.length;
  if (n === 0) return 1;
  if (n === 1) return M[0][0];
  if (n === 2) return M[0][0] * M[1][1] - M[0][1] * M[1][0];
  const copy = M.map((r) => [...r]);
  let det = 1;
  for (let col = 0; col < n; col++) {
    let best = col;
    for (let r = col + 1; r < n; r++) {
      if (Math.abs(copy[r][col]) > Math.abs(copy[best][col])) best = r;
    }
    if (Math.abs(copy[best][col]) < 1e-15) return 0;
    if (best !== col) {
      [copy[col], copy[best]] = [copy[best], copy[col]];
      det = -det;
    }
    det *= copy[col][col];
    for (let r = col + 1; r < n; r++) {
      const f = copy[r][col] / copy[col][col];
      for (let j = col; j < n; j++) copy[r][j] -= f * copy[col][j];
    }
  }
  return det;
}

/**
 * Compute the classical adjugate (matrix of transposed cofactors) of a square
 * numeric or symbolic matrix, matching MATLAB Symbolic Toolbox `adjoint(A)`.
 *
 * Satisfies `A * adjoint(A) == det(A) * I` even when `A` is singular.
 *
 * @param A - Square numeric `number[][]`, `DenseMatrix`, or symbolic matrix
 * @returns Adjugate matrix (`number[][]` for numeric input, `string[][]` for symbolic input)
 */
export function adjoint(A: readonly (readonly number[])[] | DenseMatrix): number[][];
export function adjoint(A: SymMatrixInput): string[][];
export function adjoint(
  A: readonly (readonly number[])[] | DenseMatrix | SymMatrixInput
): number[][] | string[][] {
  if (isSymbolicMatrixInput(A)) {
    return symAdjoint(A);
  }
  const numRows: number[][] = isDenseMatrix(A)
    ? A.toArray()
    : (A as readonly (readonly number[])[]).map((r) => [...r]);
  const n = numRows.length;
  if (n === 0) return [];
  if (numRows[0].length !== n) {
    throw notSquareError(`adjoint: matrix must be square (got ${n}x${numRows[0].length})`);
  }
  if (n === 1) return [[1]];
  const out: number[][] = Array.from({ length: n }, () => new Array<number>(n).fill(0));
  for (let i = 0; i < n; i++) {
    for (let j = 0; j < n; j++) {
      const sub: number[][] = [];
      for (let r = 0; r < n; r++) {
        if (r === i) continue;
        const row: number[] = [];
        for (let c = 0; c < n; c++) if (c !== j) row.push(numRows[r][c]);
        sub.push(row);
      }
      const val = ((i + j) % 2 === 0 ? 1 : -1) * numericDetSmall(sub);
      out[j][i] = Object.is(val, -0) ? 0 : val;
    }
  }
  return out;
}

/**
 * Compute the exact symbolic inverse `A^{-1} = adjoint(A) / det(A)` of a
 * square symbolic matrix.
 *
 * @param A - Square symbolic matrix
 * @returns Exact symbolic inverse matrix `string[][]`
 * @throws RangeError when `A` is non-square or symbolically singular (`det(A) === 0`)
 */
export function symInv(A: SymMatrixInput): string[][] {
  const rows = toSymRows(A, 'symInv');
  const n = assertSquareSym(rows, 'symInv');
  if (n === 0) return [];
  const det = symDet(rows);
  if (sIsZero(det)) {
    throw new RangeError('symInv: matrix is singular (determinant is 0)');
  }
  const adj = symAdjoint(rows);
  return adj.map((r) => r.map((entry) => sDiv(entry, det)));
}

/** Compute symbolic RREF `{ rref, pivotCols }` for an `m x n` symbolic matrix. */
function symRref(rowsIn: string[][]): { rref: string[][]; pivotCols: number[] } {
  const m = rowsIn.length;
  if (m === 0) return { rref: [], pivotCols: [] };
  const n = rowsIn[0].length;
  const M = rowsIn.map((r) => r.map(symScalarSimplify));
  const pivotCols: number[] = [];
  let pivotRow = 0;

  for (let col = 0; col < n && pivotRow < m; col++) {
    let found = -1;
    // Prefer a pure constant pivot when available to avoid rational-function fractions
    for (let r = pivotRow; r < m; r++) {
      if (!sIsZero(M[r][col])) {
        if (
          found === -1 ||
          (/^-?\d+(?:\/\d+)?$/.test(M[r][col]) && !/^-?\d+(?:\/\d+)?$/.test(M[found][col]))
        ) {
          found = r;
        }
      }
    }
    if (found === -1) continue;
    if (found !== pivotRow) [M[pivotRow], M[found]] = [M[found], M[pivotRow]];
    const piv = M[pivotRow][col];
    for (let j = col; j < n; j++) {
      M[pivotRow][j] = sDiv(M[pivotRow][j], piv);
    }
    for (let r = 0; r < m; r++) {
      if (r === pivotRow || sIsZero(M[r][col])) continue;
      const factor = M[r][col];
      for (let j = col; j < n; j++) {
        M[r][j] = sSub(M[r][j], sMul(factor, M[pivotRow][j]));
      }
    }
    pivotCols.push(col);
    pivotRow++;
  }
  return { rref: M, pivotCols };
}

/** Compute exact symbolic nullspace basis vectors of an `m x n` symbolic matrix. */
function symNullspace(rows: string[][]): string[][] {
  const m = rows.length;
  if (m === 0) return [];
  const n = rows[0].length;
  const { rref, pivotCols } = symRref(rows);
  const pivotSet = new Set(pivotCols);
  const basis: string[][] = [];
  for (let free = 0; free < n; free++) {
    if (pivotSet.has(free)) continue;
    const vec = new Array<string>(n).fill('0');
    vec[free] = '1';
    for (let r = 0; r < pivotCols.length; r++) {
      vec[pivotCols[r]] = sNeg(rref[r][free]);
    }
    basis.push(vec);
  }
  return basis;
}

/**
 * Compute the exact symbolic rank of a matrix via symbolic Gauss-Jordan elimination.
 *
 * @param A - Symbolic matrix
 * @returns Rank as a non-negative integer
 */
export function symRank(A: SymMatrixInput): number {
  const rows = toSymRows(A, 'symRank');
  return symRref(rows).pivotCols.length;
}

/**
 * Compute a basis for the column space of a symbolic matrix (the pivot columns
 * of `A`, matching SymPy `columnspace` and MATLAB `colspace`).
 *
 * @param A - Symbolic matrix (`m x n`)
 * @returns `m x r` matrix whose columns form a basis for the column space
 */
export function symColspace(A: SymMatrixInput): string[][] {
  const rows = toSymRows(A, 'symColspace');
  if (rows.length === 0) return [];
  const { pivotCols } = symRref(rows);
  if (pivotCols.length === 0) return [];
  return rows.map((r) => pivotCols.map((c) => r[c]));
}

/**
 * Compute a basis for the column space of a numeric or symbolic matrix
 * (MATLAB `colspace(A)`).
 *
 * @param A - Numeric `number[][]`, `DenseMatrix`, or symbolic matrix
 * @returns Matrix whose columns form a basis for the column space of `A`
 */
export function colspace(A: readonly (readonly number[])[] | DenseMatrix): number[][];
export function colspace(A: SymMatrixInput): string[][];
export function colspace(
  A: readonly (readonly number[])[] | DenseMatrix | SymMatrixInput
): number[][] | string[][] {
  if (isSymbolicMatrixInput(A)) {
    return symColspace(A);
  }
  const numRows: number[][] = isDenseMatrix(A)
    ? A.toArray()
    : (A as readonly (readonly number[])[]).map((r) => [...r]);
  if (numRows.length === 0) return [];
  const m = numRows.length;
  const n = numRows[0].length;
  const R = rowReduce(numRows);
  const pivotCols: number[] = [];
  for (let i = 0; i < m; i++) {
    for (let j = 0; j < n; j++) {
      if (Math.abs(R[i][j]) > 1e-10) {
        pivotCols.push(j);
        break;
      }
    }
  }
  if (pivotCols.length === 0) return [];
  return numRows.map((row) => pivotCols.map((c) => row[c]));
}

/**
 * Compute exact symbolic eigenvalues and eigenvectors of a square symbolic matrix.
 *
 * Builds the exact characteristic polynomial `det(lambda*I - A)` via Bareiss
 * elimination, solves for eigenvalues using {@link SolveValues}, and extracts
 * corresponding eigenvectors from the symbolic nullspace of `A - lambda*I`.
 *
 * @param A - Square symbolic matrix
 * @returns `{ values, vectors, charPoly }`
 */
export function symEig(A: SymMatrixInput): SymbolicEigResult {
  const rows = toSymRows(A, 'symEig');
  const n = assertSquareSym(rows, 'symEig');
  if (n === 0) return { values: [], vectors: [], charPoly: '1' };

  const lam = '__lambda';
  const lamMinusA: string[][] = rows.map((r, i) =>
    r.map((entry, j) => (i === j ? sSub(lam, entry) : sNeg(entry)))
  );
  const rawCharPoly = symDet(lamMinusA);
  const charPoly = rawCharPoly.replaceAll(lam, 'lambda');
  const values = SolveValues(rawCharPoly, lam);

  const vectors: string[][] = [];
  for (const val of values) {
    const valStr = typeof val === 'number' ? String(val) : String(val);
    const shifted: string[][] = rows.map((r, i) =>
      r.map((entry, j) => (i === j ? sSub(entry, valStr) : entry))
    );
    const nullBasis = symNullspace(shifted);
    for (const vec of nullBasis) {
      vectors.push(vec);
    }
  }

  return { values, vectors, charPoly };
}

/**
 * Compute eigenvalues and eigenvectors of a numeric or symbolic matrix
 * (MATLAB `eig`).
 *
 * Numeric inputs delegate to `@danielsimonjr/mathts-matrix`'s `eig`; symbolic
 * matrices delegate to {@link symEig}.
 *
 * @param A - Square numeric or symbolic matrix
 * @param options - Optional numeric eigendecomposition options
 * @returns Numeric or symbolic eigendecomposition result
 */
export function unifiedEig(
  A: readonly (readonly number[])[] | DenseMatrix,
  options?: Parameters<typeof matrixEig>[1]
): ReturnType<typeof matrixEig>;
export function unifiedEig(A: SymMatrixInput): SymbolicEigResult;
export function unifiedEig(
  A: readonly (readonly number[])[] | DenseMatrix | SymMatrixInput,
  options?: Parameters<typeof matrixEig>[1]
): ReturnType<typeof matrixEig> | SymbolicEigResult {
  if (isSymbolicMatrixInput(A)) {
    return symEig(A);
  }
  return matrixEig(A as Parameters<typeof matrixEig>[0], options);
}

/**
 * Compute exact symbolic LU decomposition with row pivoting (`P * A = L * U`).
 *
 * @param A - Square symbolic matrix
 * @returns `{ L, U, P }` with unit lower-triangular `L`, upper-triangular `U`, and permutation matrix `P`
 */
export function symLu(A: SymMatrixInput): SymbolicLuResult {
  const rows = toSymRows(A, 'symLu');
  const n = assertSquareSym(rows, 'symLu');
  const U = rows.map((r) => r.map(symScalarSimplify));
  const L = symEye(n);
  const P = symEye(n);

  for (let k = 0; k < n; k++) {
    let pivot = -1;
    for (let r = k; r < n; r++) {
      if (!sIsZero(U[r][k])) {
        pivot = r;
        break;
      }
    }
    if (pivot === -1) continue;
    if (pivot !== k) {
      [U[k], U[pivot]] = [U[pivot], U[k]];
      [P[k], P[pivot]] = [P[pivot], P[k]];
      for (let j = 0; j < k; j++) {
        [L[k][j], L[pivot][j]] = [L[pivot][j], L[k][j]];
      }
    }
    const piv = U[k][k];
    for (let i = k + 1; i < n; i++) {
      if (sIsZero(U[i][k])) continue;
      const mult = sDiv(U[i][k], piv);
      L[i][k] = mult;
      U[i][k] = '0';
      for (let j = k + 1; j < n; j++) {
        U[i][j] = sSub(U[i][j], sMul(mult, U[k][j]));
      }
    }
  }
  return { L, U, P };
}

/**
 * Compute LU decomposition of a numeric or symbolic square matrix (MATLAB `lu`).
 *
 * Numeric inputs delegate to `@danielsimonjr/mathts-matrix`'s `lu`; symbolic
 * matrices delegate to {@link symLu}.
 *
 * @param A - Square numeric or symbolic matrix
 * @returns Numeric or symbolic LU decomposition result
 */
export function lu(A: readonly (readonly number[])[] | DenseMatrix): ReturnType<typeof matrixLu>;
export function lu(A: SymMatrixInput): SymbolicLuResult;
export function lu(
  A: readonly (readonly number[])[] | DenseMatrix | SymMatrixInput
): ReturnType<typeof matrixLu> | SymbolicLuResult {
  if (isSymbolicMatrixInput(A)) {
    return symLu(A);
  }
  return matrixLu(A as Parameters<typeof matrixLu>[0]);
}

/**
 * Compute symbolic Cholesky factorization of a symmetric/Hermitian symbolic matrix.
 *
 * - `'upper'` (default, matching MATLAB `chol(A)`): returns upper triangular `R` with `R^T * R = A`.
 * - `'lower'` (`chol(A, 'lower')`): returns lower triangular `L` with `L * L^T = A`.
 *
 * @param A - Square symmetric symbolic matrix
 * @param triangle - `'upper'` (default) or `'lower'`
 * @returns Triangular symbolic Cholesky factor `string[][]`
 */
export function symChol(A: SymMatrixInput, triangle: 'upper' | 'lower' = 'upper'): string[][] {
  const rows = toSymRows(A, 'symChol');
  const n = assertSquareSym(rows, 'symChol');
  const L: string[][] = Array.from({ length: n }, () => new Array<string>(n).fill('0'));

  for (let i = 0; i < n; i++) {
    for (let j = 0; j <= i; j++) {
      let sum = '0';
      for (let k = 0; k < j; k++) {
        sum = sAdd(sum, sMul(L[i][k], L[j][k]));
      }
      if (i === j) {
        const diff = sSub(rows[i][i], sum);
        if (sIsZero(diff)) {
          throw new RangeError('symChol: matrix is not positive definite (zero diagonal pivot)');
        }
        L[i][j] = sSqrt(diff);
      } else {
        L[i][j] = sDiv(sSub(rows[i][j], sum), L[j][j]);
      }
    }
  }

  if (triangle === 'lower') return L;
  // Upper triangular R = L^T
  return Array.from({ length: n }, (_, i) => Array.from({ length: n }, (_, j) => L[j][i]));
}

/**
 * Compute Cholesky factorization of a numeric SPD or symbolic symmetric matrix
 * (MATLAB `chol(A)` / `chol(A, 'lower')`).
 *
 * Defaults to `'upper'` (`R^T * R = A`, matching MATLAB `chol`), or returns
 * lower triangular `L` (`L * L^T = A`) when `triangle = 'lower'`.
 *
 * @param A - Square SPD numeric matrix or symmetric symbolic matrix
 * @param triangle - `'upper'` (default, MATLAB convention) or `'lower'`
 * @returns Triangular Cholesky factor
 */
export function unifiedChol(A: DenseMatrix, triangle?: 'upper' | 'lower'): DenseMatrix;
export function unifiedChol(A: SymMatrixInput, triangle?: 'upper' | 'lower'): string[][];
export function unifiedChol(
  A: Parameters<typeof matrixChol>[0],
  triangle?: 'upper' | 'lower'
): number[][] | DenseMatrix;
export function unifiedChol(
  A: Parameters<typeof matrixChol>[0] | SymMatrixInput,
  triangle: 'upper' | 'lower' = 'upper'
): number[][] | DenseMatrix | string[][] {
  if (isSymbolicMatrixInput(A)) {
    return symChol(A, triangle);
  }
  return matrixChol(A as Parameters<typeof matrixChol>[0], triangle);
}

/**
 * Compute the symbolic conjugate transpose `A^H` of a matrix.
 *
 * @param A - Symbolic matrix (`m x n`)
 * @returns Conjugate transpose `n x m` matrix `string[][]`
 */
export function symCtranspose(A: SymMatrixInput): string[][] {
  const rows = toSymRows(A, 'symCtranspose');
  if (rows.length === 0) return [];
  const m = rows.length;
  const n = rows[0].length;
  return Array.from({ length: n }, (_, j) =>
    Array.from({ length: m }, (_, i) => sConj(rows[i][j]))
  );
}

/**
 * Create a symbolic diagonal matrix from a 1D vector, or extract the `k`-th
 * diagonal from a 2D symbolic matrix (MATLAB `diag`).
 *
 * @param v - 1D array of entries (builds diagonal matrix) or 2D symbolic matrix (extracts diagonal)
 * @param k - Diagonal offset (`0` main diagonal, `> 0` superdiagonal, `< 0` subdiagonal)
 * @returns Symbolic diagonal matrix `string[][]` (for 1D input) or diagonal vector `string[]` (for 2D input)
 */
export function symDiag(
  v: readonly SymEntryInput[] | SymMatrixInput,
  k = 0
): string[] | string[][] {
  if (!Number.isInteger(k)) {
    throw new TypeError(`symDiag: diagonal offset k must be an integer, got ${k}`);
  }
  if (isSymMatrixValue(v) || (Array.isArray(v) && v.length > 0 && Array.isArray(v[0]))) {
    const rows = toSymRows(v as SymMatrixInput, 'symDiag');
    const m = rows.length;
    const n = rows[0]?.length ?? 0;
    const out: string[] = [];
    for (let i = 0; i < m; i++) {
      const j = i + k;
      if (j >= 0 && j < n) out.push(rows[i][j]);
    }
    return out;
  }
  const vec = (v as readonly SymEntryInput[]).map(entryToString);
  const size = vec.length + Math.abs(k);
  const out: string[][] = Array.from({ length: size }, () => new Array<string>(size).fill('0'));
  for (let idx = 0; idx < vec.length; idx++) {
    const r = k >= 0 ? idx : idx - k;
    const c = k >= 0 ? idx + k : idx;
    out[r][c] = vec[idx];
  }
  return out;
}

/**
 * Compute the symbolic condition number `cond(A, p) = ||A||_p * ||A^{-1}||_p`.
 *
 * Supports `p = 1`, `p = Infinity`, `p = 'fro'`, and `p = 2` (exact singular
 * value ratio for diagonal/2x2 symbolic matrices).
 *
 * @param A - Square symbolic matrix
 * @param p - Matrix norm (`2`, `1`, `Infinity`, or `'fro'`)
 * @returns Symbolic condition number expression string
 */
export function symCond(A: SymMatrixInput, p: 1 | 2 | 'fro' | typeof Infinity = 2): string {
  const rows = toSymRows(A, 'symCond');
  const n = assertSquareSym(rows, 'symCond');
  if (n === 0) return '0';
  const det = symDet(rows);
  if (sIsZero(det)) return 'Infinity';
  const invA = symInv(rows);

  const absText = (s: string): string => {
    const t = symScalarSimplify(s);
    if (t === '0') return '0';
    const num = Number(t);
    if (Number.isFinite(num)) return String(Math.abs(num));
    if (
      t.startsWith('-') &&
      /^[A-Za-z_]\w*$/.test(t.slice(1)) &&
      hasAssumption(t.slice(1), 'positive')
    ) {
      return t.slice(1);
    }
    if (
      /^[A-Za-z_]\w*$/.test(t) &&
      (hasAssumption(t, 'positive') || hasAssumption(t, 'nonnegative'))
    ) {
      return t;
    }
    return `abs(${t})`;
  };

  if (p === 'fro') {
    const froSq = (M: string[][]): string => {
      let acc = '0';
      for (const r of M) for (const c of r) acc = sAdd(acc, sMul(c, c));
      return acc;
    };
    return sSqrt(sMul(froSq(rows), froSq(invA)));
  }

  if (p === 1 || p === Infinity) {
    const normOf = (M: string[][]): string => {
      const sums: string[] = [];
      for (let i = 0; i < n; i++) {
        let acc = '0';
        for (let j = 0; j < n; j++) {
          const entry = p === 1 ? M[j][i] : M[i][j];
          if (!sIsZero(entry)) acc = acc === '0' ? absText(entry) : `${acc} + ${absText(entry)}`;
        }
        sums.push(acc);
      }
      return sums.length === 1 ? sums[0] : `max(${sums.join(', ')})`;
    };
    return sMul(normOf(rows), normOf(invA));
  }

  // p === 2: check diagonal fast path, else compute eigenvalues of A^T * A
  let isDiag = true;
  for (let i = 0; i < n && isDiag; i++) {
    for (let j = 0; j < n; j++) {
      if (i !== j && !sIsZero(rows[i][j])) {
        isDiag = false;
        break;
      }
    }
  }
  if (isDiag) {
    const mags = Array.from({ length: n }, (_, i) => absText(rows[i][i]));
    if (n === 1) return '1';
    return `max(${mags.join(', ')})/min(${mags.join(', ')})`;
  }
  const At = symCtranspose(rows);
  const gram = symMatMulRows(At, rows);
  const { values } = symEig(gram);
  const svs = values.map((v) => sSqrt(String(v)));
  return `max(${svs.join(', ')})/min(${svs.join(', ')})`;
}

/** Check if an `n x n` symbolic matrix is diagonal. */
function isDiagonalSym(M: string[][]): boolean {
  for (let i = 0; i < M.length; i++) {
    for (let j = 0; j < M.length; j++) {
      if (i !== j && !sIsZero(M[i][j])) return false;
    }
  }
  return true;
}

/** Check if an `n x n` symbolic matrix is strictly upper/lower triangular (nilpotent). */
function isStrictlyTriangularSym(M: string[][]): boolean {
  const n = M.length;
  let upper = true;
  let lower = true;
  for (let i = 0; i < n; i++) {
    for (let j = 0; j < n; j++) {
      if (i >= j && !sIsZero(M[i][j])) upper = false;
      if (i <= j && !sIsZero(M[i][j])) lower = false;
    }
  }
  return upper || lower;
}

function applySymScalarFn(fnName: string, arg: string): string {
  const s = symScalarSimplify(arg);
  if (fnName === 'exp' && s === '0') return '1';
  if (fnName === 'log' && s === '1') return '0';
  if (fnName === 'sin' && s === '0') return '0';
  if (fnName === 'cos' && s === '0') return '1';
  return `${fnName}(${s})`;
}

function applySymScalarFnDeriv(fnName: string, arg: string): string {
  const s = symScalarSimplify(arg);
  if (fnName === 'exp') return applySymScalarFn('exp', s);
  if (fnName === 'log') return sDiv('1', s);
  if (fnName === 'sin') return applySymScalarFn('cos', s);
  if (fnName === 'cos') return sNeg(applySymScalarFn('sin', s));
  try {
    const dExpr = String(factoryDerivative(`${fnName}(__t)`, '__t'));
    return symScalarSimplify(dExpr.replaceAll('__t', wrapForMul(s)));
  } catch {
    return `d/dt(${fnName})(${s})`;
  }
}

/**
 * Compute the symbolic matrix function `f(A)` (e.g. `symFunm(A, 'exp')`,
 * `symFunm(A, 'sin')`, `symFunm(A, 'log')`) via spectral / Jordan / Putzer
 * closed forms.
 *
 * @param A - Square symbolic matrix
 * @param fnName - Scalar function name (`'exp'`, `'log'`, `'sin'`, `'cos'`, `'sqrt'`, etc.)
 * @returns Symbolic matrix `f(A)` as `string[][]`
 */
export function symFunm(A: SymMatrixInput, fnName: string): string[][] {
  if (typeof fnName !== 'string' || fnName.trim() === '') {
    throw new TypeError('symFunm: fnName must be a non-empty function name string');
  }
  const fn = fnName.trim();
  const rows = toSymRows(A, 'symFunm');
  const n = assertSquareSym(rows, 'symFunm');
  if (n === 0) return [];
  if (n === 1) return [[applySymScalarFn(fn, rows[0][0])]];

  // Diagonal fast path
  if (isDiagonalSym(rows)) {
    return Array.from({ length: n }, (_, i) =>
      Array.from({ length: n }, (_, j) => (i === j ? applySymScalarFn(fn, rows[i][i]) : '0'))
    );
  }

  // Exact 2x2 closed form via Sylvester / Putzer interpolation formula:
  // If eigenvalues l1 == l2: f(A) = f(l1)*I + f'(l1)*(A - l1*I)
  // If l1 != l2: f(A) = f(l1)*I + ((f(l2) - f(l1))/(l2 - l1))*(A - l1*I)
  if (n === 2) {
    const tr = sAdd(rows[0][0], rows[1][1]);
    const det = symDet(rows);
    const disc = sSub(sMul(tr, tr), sMul('4', det));
    if (sIsZero(disc)) {
      const lam = sDiv(tr, '2');
      const fLam = applySymScalarFn(fn, lam);
      const fpLam = applySymScalarFnDeriv(fn, lam);
      return [
        [sAdd(fLam, sMul(fpLam, sSub(rows[0][0], lam))), sMul(fpLam, rows[0][1])],
        [sMul(fpLam, rows[1][0]), sAdd(fLam, sMul(fpLam, sSub(rows[1][1], lam)))],
      ];
    }
    const { values } = symEig(rows);
    if (values.length === 2) {
      const l1 = String(values[0]);
      const l2 = String(values[1]);
      const fl1 = applySymScalarFn(fn, l1);
      const fl2 = applySymScalarFn(fn, l2);
      const slope = sDiv(sSub(fl2, fl1), sSub(l2, l1));
      return [
        [sAdd(fl1, sMul(slope, sSub(rows[0][0], l1))), sMul(slope, rows[0][1])],
        [sMul(slope, rows[1][0]), sAdd(fl1, sMul(slope, sSub(rows[1][1], l1)))],
      ];
    }
  }

  // General diagonalizable n x n matrix via V * diag(f(lambda_i)) * V^{-1}
  const { values, vectors } = symEig(rows);
  if (values.length === n && vectors.length === n) {
    const V: string[][] = Array.from({ length: n }, (_, i) =>
      Array.from({ length: n }, (_, j) => vectors[j][i])
    );
    const detV = symDet(V);
    if (!sIsZero(detV)) {
      const Vinv = symInv(V);
      const D: string[][] = Array.from({ length: n }, (_, i) =>
        Array.from({ length: n }, (_, j) =>
          i === j ? applySymScalarFn(fn, String(values[i])) : '0'
        )
      );
      return symMatMulRows(symMatMulRows(V, D), Vinv);
    }
  }

  throw new RangeError(`symFunm: could not compute closed-form ${fn}(A) for this ${n}x${n} matrix`);
}

/**
 * Compute the exact symbolic matrix exponential `exp(A)`.
 *
 * Handles diagonal, nilpotent (strictly triangular), general 2x2 (both
 * diagonalizable and defective), and diagonalizable `n x n` symbolic matrices.
 *
 * @param A - Square symbolic matrix
 * @returns Symbolic matrix `exp(A)` as `string[][]`
 */
export function symExpm(A: SymMatrixInput): string[][] {
  const rows = toSymRows(A, 'symExpm');
  const n = assertSquareSym(rows, 'symExpm');
  if (n === 0) return [];
  // Nilpotent exact Taylor sum: exp(N) = sum_{k=0}^{n-1} N^k / k!
  if (isStrictlyTriangularSym(rows)) {
    let acc = symEye(n);
    let power = symEye(n);
    let fact = 1;
    for (let k = 1; k < n; k++) {
      fact *= k;
      power = symMatMulRows(power, rows);
      const factStr = String(fact);
      acc = acc.map((r, i) => r.map((v, j) => sAdd(v, sDiv(power[i][j], factStr))));
    }
    return acc;
  }
  // Check scalar shift + nilpotent: A = c*I + N with strictly triangular N
  const diag0 = rows[0][0];
  const shifted = rows.map((r, i) => r.map((v, j) => (i === j ? sSub(v, diag0) : v)));
  if (isStrictlyTriangularSym(shifted)) {
    const expN = symExpm(shifted);
    const eC = applySymScalarFn('exp', diag0);
    return expN.map((r) => r.map((v) => sMul(eC, v)));
  }
  return symFunm(rows, 'exp');
}

/**
 * Compute the exact symbolic matrix logarithm `log(A)`.
 *
 * Handles diagonal, unipotent (`I + N` with strictly triangular `N`), scalar
 * multiple of unipotent (`a*I + N`), general 2x2, and diagonalizable `n x n`
 * symbolic matrices.
 *
 * @param A - Square symbolic matrix
 * @returns Symbolic matrix `log(A)` as `string[][]`
 */
export function symLogm(A: SymMatrixInput): string[][] {
  const rows = toSymRows(A, 'symLogm');
  const n = assertSquareSym(rows, 'symLogm');
  if (n === 0) return [];
  // Check a*I + N where N is strictly triangular: log(a*I + N) = log(a)*I + sum_{k=1}^{n-1} (-1)^{k-1}/k * (N/a)^k
  const a0 = rows[0][0];
  if (!sIsZero(a0)) {
    const N = rows.map((r, i) => r.map((v, j) => (i === j ? sSub(v, a0) : v)));
    if (isStrictlyTriangularSym(N)) {
      const NoverA = N.map((r) => r.map((v) => sDiv(v, a0)));
      const logA = applySymScalarFn('log', a0);
      let acc: string[][] = Array.from({ length: n }, (_, i) =>
        Array.from({ length: n }, (_, j) => (i === j ? logA : '0'))
      );
      let power = symEye(n);
      for (let k = 1; k < n; k++) {
        power = symMatMulRows(power, NoverA);
        const coeff = k % 2 === 1 ? sDiv('1', String(k)) : sDiv('-1', String(k));
        acc = acc.map((r, i) => r.map((v, j) => sAdd(v, sMul(coeff, power[i][j]))));
      }
      return acc;
    }
  }
  return symFunm(rows, 'log');
}

/**
 * Compute the matrix logarithm of a numeric or symbolic matrix (MATLAB `logm`).
 *
 * @param A - Square numeric or symbolic matrix
 * @returns Matrix logarithm (`number[][]`/`DenseMatrix` for numeric, `string[][]` for symbolic)
 */
export function logm(A: readonly (readonly number[])[]): number[][];
export function logm(A: DenseMatrix): DenseMatrix;
export function logm(A: SymMatrixInput): string[][];
export function logm(
  A: readonly (readonly number[])[] | DenseMatrix | SymMatrixInput
): number[][] | DenseMatrix | string[][] {
  if (isSymbolicMatrixInput(A)) {
    return symLogm(A);
  }
  return matrixLogm(A as Parameters<typeof matrixLogm>[0]) as number[][] | DenseMatrix;
}

/**
 * Compute the symbolic Jordan normal form `A = P * J * P^{-1}` for a square
 * symbolic matrix.
 *
 * @param A - Square symbolic matrix
 * @returns `{ J, P }` satisfying `A * P == P * J`
 */
export function symJordan(A: SymMatrixInput): SymbolicJordanResult {
  const rows = toSymRows(A, 'symJordan');
  const n = assertSquareSym(rows, 'symJordan');
  if (n === 0) return { J: [], P: [] };
  if (n === 1) return { J: [[rows[0][0]]], P: [['1']] };

  if (isDiagonalSym(rows)) {
    return { J: rows, P: symEye(n) };
  }

  // 2x2 exact Jordan form (handles both diagonalizable and defective!)
  if (n === 2) {
    const tr = sAdd(rows[0][0], rows[1][1]);
    const det = symDet(rows);
    const disc = sSub(sMul(tr, tr), sMul('4', det));
    if (sIsZero(disc)) {
      const lam = sDiv(tr, '2');
      const N: string[][] = [
        [sSub(rows[0][0], lam), rows[0][1]],
        [rows[1][0], sSub(rows[1][1], lam)],
      ];
      // If N == 0, scalar matrix lam*I
      if (N.every((r) => r.every(sIsZero))) {
        return {
          J: [
            [lam, '0'],
            ['0', lam],
          ],
          P: symEye(2),
        };
      }
      // Defective 2x2: pick a vector v2 with N*v2 != 0; then v1 = N*v2 is the eigenvector!
      const e1 = ['1', '0'];
      const e2 = ['0', '1'];
      const applyN = (v: string[]): string[] => [
        sAdd(sMul(N[0][0], v[0]), sMul(N[0][1], v[1])),
        sAdd(sMul(N[1][0], v[0]), sMul(N[1][1], v[1])),
      ];
      const Ne1 = applyN(e1);
      const v2 = !sIsZero(Ne1[0]) || !sIsZero(Ne1[1]) ? e1 : e2;
      const v1 = applyN(v2);
      return {
        J: [
          [lam, '1'],
          ['0', lam],
        ],
        P: [
          [v1[0], v2[0]],
          [v1[1], v2[1]],
        ],
      };
    }
  }

  // General diagonalizable case via symbolic eigenvectors
  const { values, vectors } = symEig(rows);
  if (values.length === n && vectors.length === n) {
    const P: string[][] = Array.from({ length: n }, (_, i) =>
      Array.from({ length: n }, (_, j) => vectors[j][i])
    );
    const J: string[][] = Array.from({ length: n }, (_, i) =>
      Array.from({ length: n }, (_, j) => (i === j ? String(values[i]) : '0'))
    );
    return { J, P };
  }

  throw new RangeError(`symJordan: symbolic Jordan chains not supported for this ${n}x${n} matrix`);
}

/**
 * Compute the Jordan normal form `A = P * J * P^{-1}` of a numeric or symbolic
 * square matrix (MATLAB `jordan`).
 *
 * Numeric inputs delegate to {@link jordanForm} (which constructs exact
 * generalized eigenvector chains for defective matrices); symbolic matrices
 * delegate to {@link symJordan}.
 *
 * @param A - Square numeric or symbolic matrix
 * @returns `{ J, P }` satisfying `A * P == P * J`
 */
export function jordan(A: readonly (readonly number[])[] | DenseMatrix): JordanResult;
export function jordan(A: SymMatrixInput): SymbolicJordanResult;
export function jordan(
  A: readonly (readonly number[])[] | DenseMatrix | SymMatrixInput
): JordanResult | SymbolicJordanResult {
  if (isSymbolicMatrixInput(A)) {
    return symJordan(A);
  }
  return jordanForm(A as Parameters<typeof jordanForm>[0]);
}

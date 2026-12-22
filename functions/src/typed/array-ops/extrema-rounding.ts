/**
 * Elementwise extrema, N-D clipping, MATLAB significant-digit & tie-breaker rounding,
 * non-finite replacement, and MATLAB left-division solvers (`#1608`).
 *
 * Covers:
 * - `clip` (NumPy N-D array bounds + broadcasting; leaves mathjs `clamp` untouched)
 * - `maximum`, `minimum`, `fmax`, `fmin` (NumPy elementwise extrema with broadcasting)
 * - `roundSignificant`, `roundOptions` (MATLAB `'significant'` & `TieBreaker`; leaves mathjs `round` untouched)
 * - `nanToNum` (NumPy `nan_to_num`)
 * - `dotLeftDivide` (MATLAB `.\`), `leftDivide` (MATLAB `\`; LU for square, `lstsq` for rectangular/singular)
 */
import { Complex, isComplex } from '@danielsimonjr/mathts-core';
import { lstsq, lu, luSolve } from '@danielsimonjr/mathts-matrix';
import {
  assertFlatNumericOrComplex,
  assertFlatRealNumbers,
  assertInt,
  assertOptionalPlainOptions,
  broadcastMap,
  reshapeFlat,
  toFlatNd,
  type ArrayOpsInput,
  type FlatNdArray,
  type NestedValues,
} from './helpers.js';

/** Rounding mode for {@link roundOptions} (MATLAB `round` type argument). */
export type ArrayRoundType = 'decimals' | 'significant';

/** Tie-breaking rule for halfway values in {@link roundOptions} and {@link roundSignificant}. */
export type ArrayRoundTieBreaker = 'fromzero' | 'tozero' | 'even' | 'odd' | 'plusinf' | 'minusinf';

/** Options for {@link roundOptions} and {@link roundSignificant}. */
export interface ArrayRoundOptions {
  /** Rounding basis: `'decimals'` (default) or `'significant'`. */
  readonly type?: ArrayRoundType;
  /** Tie-breaking strategy for exact halfway values (default `'fromzero'`, matching MATLAB). */
  readonly tieBreaker?: ArrayRoundTieBreaker;
}

/** Options for {@link nanToNum} (NumPy `nan_to_num`). */
export interface ArrayNanToNumOptions {
  /** Replacement value for `NaN` (default `0`). */
  readonly nan?: number;
  /** Replacement value for `+Infinity` (default `Number.MAX_VALUE`). */
  readonly posinf?: number;
  /** Replacement value for `-Infinity` (default `-Number.MAX_VALUE`). */
  readonly neginf?: number;
}

/**
 * Clamp (limit) the values in an array into `[aMin, aMax]`, matching `numpy.clip`.
 *
 * Supports scalar or N-D array/Matrix/Tensor/TypedArray bounds with full NumPy broadcasting,
 * `null`/`undefined` for one-sided clipping, `NaN` propagation, and NumPy precedence
 * (`aMax` wins where `aMin > aMax`).
 *
 * @param a - Input numeric scalar, nested array, TypedArray, Matrix, or Tensor.
 * @param aMin - Lower bound(s), or `null`/`undefined` for no lower bound.
 * @param aMax - Upper bound(s), or `null`/`undefined` for no upper bound.
 * @returns Clipped numeric scalar or nested array of broadcasted shape.
 * @throws TypeError if `a`, `aMin`, or `aMax` contains non-numeric elements or `a` is `null`/`undefined`.
 * @throws RangeError if inputs are ragged or shapes cannot be broadcast together.
 */
export function clip(
  a: ArrayOpsInput,
  aMin: ArrayOpsInput | null | undefined,
  aMax: ArrayOpsInput | null | undefined
): NestedValues<number> {
  const aFlat = toFlatNd('clip', a);
  const aNums = assertFlatRealNumbers('clip', aFlat.data);

  const hasMin = aMin !== null && aMin !== undefined;
  const hasMax = aMax !== null && aMax !== undefined;

  if (!hasMin && !hasMax) {
    return reshapeFlat(aFlat.shape, aNums);
  }

  const operands: FlatNdArray<unknown>[] = [aFlat];
  let minNums: number[] | undefined;
  let maxNums: number[] | undefined;
  let minSlot = -1;
  let maxSlot = -1;

  if (hasMin) {
    const minFlat = toFlatNd('clip', aMin);
    minNums = assertFlatRealNumbers('clip', minFlat.data);
    minSlot = operands.length;
    operands.push(minFlat);
  }
  if (hasMax) {
    const maxFlat = toFlatNd('clip', aMax);
    maxNums = assertFlatRealNumbers('clip', maxFlat.data);
    maxSlot = operands.length;
    operands.push(maxFlat);
  }

  return broadcastMap('clip', operands, (indices) => {
    const v = aNums[indices[0]];
    const lo = minNums !== undefined ? minNums[indices[minSlot]] : undefined;
    const hi = maxNums !== undefined ? maxNums[indices[maxSlot]] : undefined;
    if (
      Number.isNaN(v) ||
      (lo !== undefined && Number.isNaN(lo)) ||
      (hi !== undefined && Number.isNaN(hi))
    ) {
      return NaN;
    }
    let out = lo !== undefined && v < lo ? lo : v;
    if (hi !== undefined && out > hi) {
      out = hi;
    }
    return out;
  });
}

/** Shared binary numeric broadcast helper for `maximum`, `minimum`, `fmax`, `fmin`. */
function binaryRealBroadcast(
  fn: string,
  x1: ArrayOpsInput,
  x2: ArrayOpsInput,
  op: (a: number, b: number) => number
): NestedValues<number> {
  const f1 = toFlatNd(fn, x1);
  const f2 = toFlatNd(fn, x2);
  const n1 = assertFlatRealNumbers(fn, f1.data);
  const n2 = assertFlatRealNumbers(fn, f2.data);
  return broadcastMap(fn, [f1, f2], ([i1, i2]) => op(n1[i1], n2[i2]));
}

/**
 * Element-wise maximum of array elements with NumPy broadcasting, propagating `NaN`
 * (matching `numpy.maximum`).
 *
 * @param x1 - First numeric scalar or array-like operand.
 * @param x2 - Second numeric scalar or array-like operand.
 * @returns Broadcasted element-wise maximum (`NaN` if either operand is `NaN`).
 * @throws TypeError if either operand is `null`/`undefined` or contains non-numeric elements.
 * @throws RangeError if inputs are ragged or shapes are not broadcast-compatible.
 */
export function maximum(x1: ArrayOpsInput, x2: ArrayOpsInput): NestedValues<number> {
  return binaryRealBroadcast('maximum', x1, x2, (a, b) => {
    if (Number.isNaN(a) || Number.isNaN(b)) return NaN;
    if (a > b) return a;
    if (b > a) return b;
    // Equal values: match NumPy (+0.0 over -0.0)
    return Object.is(a, 0) || Object.is(b, 0) ? 0 : a;
  });
}

/**
 * Element-wise minimum of array elements with NumPy broadcasting, propagating `NaN`
 * (matching `numpy.minimum`).
 *
 * @param x1 - First numeric scalar or array-like operand.
 * @param x2 - Second numeric scalar or array-like operand.
 * @returns Broadcasted element-wise minimum (`NaN` if either operand is `NaN`).
 * @throws TypeError if either operand is `null`/`undefined` or contains non-numeric elements.
 * @throws RangeError if inputs are ragged or shapes are not broadcast-compatible.
 */
export function minimum(x1: ArrayOpsInput, x2: ArrayOpsInput): NestedValues<number> {
  return binaryRealBroadcast('minimum', x1, x2, (a, b) => {
    if (Number.isNaN(a) || Number.isNaN(b)) return NaN;
    if (a < b) return a;
    if (b < a) return b;
    return Object.is(a, 0) || Object.is(b, 0) ? 0 : a;
  });
}

/**
 * Element-wise maximum of array elements with NumPy broadcasting, ignoring `NaN`
 * when the other operand is non-`NaN` (matching `numpy.fmax`).
 *
 * @param x1 - First numeric scalar or array-like operand.
 * @param x2 - Second numeric scalar or array-like operand.
 * @returns Broadcasted element-wise maximum (returns `NaN` only when both elements are `NaN`).
 * @throws TypeError if either operand is `null`/`undefined` or contains non-numeric elements.
 * @throws RangeError if inputs are ragged or shapes are not broadcast-compatible.
 */
export function fmax(x1: ArrayOpsInput, x2: ArrayOpsInput): NestedValues<number> {
  return binaryRealBroadcast('fmax', x1, x2, (a, b) => {
    if (Number.isNaN(a)) return b;
    if (Number.isNaN(b)) return a;
    return a >= b ? a : b;
  });
}

/**
 * Element-wise minimum of array elements with NumPy broadcasting, ignoring `NaN`
 * when the other operand is non-`NaN` (matching `numpy.fmin`).
 *
 * @param x1 - First numeric scalar or array-like operand.
 * @param x2 - Second numeric scalar or array-like operand.
 * @returns Broadcasted element-wise minimum (returns `NaN` only when both elements are `NaN`).
 * @throws TypeError if either operand is `null`/`undefined` or contains non-numeric elements.
 * @throws RangeError if inputs are ragged or shapes are not broadcast-compatible.
 */
export function fmin(x1: ArrayOpsInput, x2: ArrayOpsInput): NestedValues<number> {
  return binaryRealBroadcast('fmin', x1, x2, (a, b) => {
    if (Number.isNaN(a)) return b;
    if (Number.isNaN(b)) return a;
    return a <= b ? a : b;
  });
}

// =============================================================================
// MATLAB round with 'significant' and TieBreaker options (row 10)
// =============================================================================

const VALID_TIE_BREAKERS: ReadonlySet<string> = new Set([
  'fromzero',
  'tozero',
  'even',
  'odd',
  'plusinf',
  'minusinf',
]);

/** Decompose a finite positive number into shortest round-trip decimal digits and base-10 exponent. */
function decimalComponents(absVal: number): { digits: string; exp10: number } {
  const s = absVal.toString();
  const eIdx = s.search(/[eE]/);
  const mantissa = eIdx >= 0 ? s.slice(0, eIdx) : s;
  const rawExp = eIdx >= 0 ? Number.parseInt(s.slice(eIdx + 1), 10) : 0;
  const dotIdx = mantissa.indexOf('.');
  const allDigits = dotIdx >= 0 ? mantissa.slice(0, dotIdx) + mantissa.slice(dotIdx + 1) : mantissa;
  const intLen = dotIdx >= 0 ? dotIdx : mantissa.length;

  // Strip leading zeros to find first significant digit.
  let firstNonZero = 0;
  while (firstNonZero < allDigits.length && allDigits[firstNonZero] === '0') {
    firstNonZero++;
  }
  const digits = allDigits.slice(firstNonZero);
  const exp10 = rawExp + (intLen - 1 - firstNonZero);
  return { digits, exp10 };
}

/** Add 1 to an unsigned base-10 digit string. */
function incrementDigits(digits: string): { digits: string; carry: boolean } {
  const arr = digits.split('');
  for (let i = arr.length - 1; i >= 0; i--) {
    const d = arr[i].charCodeAt(0) - 48;
    if (d < 9) {
      arr[i] = String.fromCharCode(48 + d + 1);
      return { digits: arr.join(''), carry: false };
    }
    arr[i] = '0';
  }
  return { digits: '1' + arr.join(''), carry: true };
}

/** Decide whether a halfway tie increases magnitude under `tieBreaker`. */
function tieIncreasesMagnitude(
  isNegative: boolean,
  lastKeptDigit: number,
  tieBreaker: ArrayRoundTieBreaker
): boolean {
  switch (tieBreaker) {
    case 'fromzero':
      return true;
    case 'tozero':
      return false;
    case 'even':
      return lastKeptDigit % 2 === 1;
    case 'odd':
      return lastKeptDigit % 2 === 0;
    case 'plusinf':
      return !isNegative;
    case 'minusinf':
      return isNegative;
  }
}

/** Round a finite scalar `x` to `decimals` digits right of the decimal point using exact decimal arithmetic. */
function roundScalarDecimals(
  x: number,
  decimals: number,
  tieBreaker: ArrayRoundTieBreaker
): number {
  if (x === 0 || !Number.isFinite(x)) return x;
  const isNegative = x < 0;
  const { digits, exp10 } = decimalComponents(Math.abs(x));

  // Number of significant digits to keep from `digits` (digit k sits at place 10^(exp10 - k)).
  const keep = exp10 + decimals + 1;
  if (keep >= digits.length) {
    return x;
  }
  if (keep < 0) {
    return isNegative ? -0 : 0;
  }

  const kept = keep === 0 ? '0' : digits.slice(0, keep);
  const firstDropped = digits.charCodeAt(keep) - 48;
  let restAllZero = true;
  for (let i = keep + 1; i < digits.length; i++) {
    if (digits.charCodeAt(i) !== 48) {
      restAllZero = false;
      break;
    }
  }

  let inc: boolean;
  if (firstDropped > 5 || (firstDropped === 5 && !restAllZero)) {
    inc = true;
  } else if (firstDropped < 5) {
    inc = false;
  } else {
    const lastDigit = kept.charCodeAt(kept.length - 1) - 48;
    inc = tieIncreasesMagnitude(isNegative, lastDigit, tieBreaker);
  }

  let finalDigits = kept;
  if (inc) {
    finalDigits = incrementDigits(kept).digits;
  }
  if (/^0+$/.test(finalDigits)) {
    return isNegative ? -0 : 0;
  }
  const signedNum = Number(`${isNegative ? '-' : ''}${finalDigits}e${-decimals}`);
  return signedNum;
}

/** Round a single real scalar with `n`, `type`, and `tieBreaker`. */
function roundScalarWithMode(
  x: number,
  n: number,
  type: ArrayRoundType,
  tieBreaker: ArrayRoundTieBreaker
): number {
  if (x === 0 || !Number.isFinite(x)) return x;
  if (type === 'decimals') {
    return roundScalarDecimals(x, n, tieBreaker);
  }
  const { exp10 } = decimalComponents(Math.abs(x));
  const decimals = n - 1 - exp10;
  return roundScalarDecimals(x, decimals, tieBreaker);
}

/** Parse and validate `{ type, tieBreaker }` options for rounding functions. */
function parseRoundOptions(
  fn: string,
  options: ArrayRoundOptions | undefined,
  defaultType: ArrayRoundType
): { type: ArrayRoundType; tieBreaker: ArrayRoundTieBreaker } {
  const opts = assertOptionalPlainOptions(fn, options);
  const rawType = opts?.type ?? defaultType;
  if (typeof rawType !== 'string') {
    throw new TypeError(`${fn}: option type must be 'decimals' or 'significant'`);
  }
  if (rawType !== 'decimals' && rawType !== 'significant') {
    throw new RangeError(
      `${fn}: option type must be 'decimals' or 'significant', got '${rawType}'`
    );
  }
  const rawTie = opts?.tieBreaker ?? 'fromzero';
  if (typeof rawTie !== 'string') {
    throw new TypeError(`${fn}: option tieBreaker must be a string`);
  }
  if (!VALID_TIE_BREAKERS.has(rawTie)) {
    throw new RangeError(
      `${fn}: tieBreaker must be one of 'fromzero', 'tozero', 'even', 'odd', 'plusinf', 'minusinf', got '${rawTie}'`
    );
  }
  return { type: rawType, tieBreaker: rawTie as ArrayRoundTieBreaker };
}

/**
 * Round numbers or arrays with MATLAB R2026b `'decimals'` / `'significant'` modes and
 * `TieBreaker` strategies (`'fromzero'`, `'tozero'`, `'even'`, `'odd'`, `'plusinf'`, `'minusinf'`).
 *
 * Uses exact shortest-decimal rounding to avoid binary float scaling drift while leaving
 * mathjs-compatible `round` untouched.
 *
 * @param x - Real numeric scalar, nested array, TypedArray, Matrix, or Tensor.
 * @param n - Digit count (default `0`; must be a positive integer when `type === 'significant'`).
 * @param options - Optional `{ type, tieBreaker }` settings.
 * @returns Rounded scalar or nested array matching the shape of `x`.
 * @throws TypeError if `x` contains non-numeric elements or options have invalid types.
 * @throws RangeError if `n` is non-integer (or `< 1` for `'significant'`), `x` is ragged, or option values are invalid.
 */
export function roundOptions(
  x: ArrayOpsInput,
  n = 0,
  options?: ArrayRoundOptions
): NestedValues<number> {
  const digits = assertInt('roundOptions', 'n', n);
  const { type, tieBreaker } = parseRoundOptions('roundOptions', options, 'decimals');
  if (type === 'significant' && digits < 1) {
    throw new RangeError('roundOptions: n must be a positive integer when type is "significant"');
  }
  const flat = toFlatNd('roundOptions', x);
  const nums = assertFlatRealNumbers('roundOptions', flat.data);
  const out = new Array<number>(nums.length);
  for (let i = 0; i < nums.length; i++) {
    out[i] = roundScalarWithMode(nums[i], digits, type, tieBreaker);
  }
  return reshapeFlat(flat.shape, out);
}

/**
 * Round a scalar or array to `n` significant digits, matching MATLAB `round(x, n, 'significant')`.
 *
 * @param x - Real numeric scalar, nested array, TypedArray, Matrix, or Tensor.
 * @param n - Positive integer count of significant digits.
 * @param options - Optional `{ tieBreaker }` setting (default `'fromzero'`).
 * @returns Rounded scalar or nested array matching the shape of `x`.
 * @throws TypeError if `x` contains non-numeric elements or `n` / `options` have invalid types.
 * @throws RangeError if `n < 1`, `n` is non-integer, `x` is ragged, or `tieBreaker` is invalid.
 */
export function roundSignificant(
  x: ArrayOpsInput,
  n: number,
  options?: Pick<ArrayRoundOptions, 'tieBreaker'>
): NestedValues<number> {
  const digits = assertInt('roundSignificant', 'n', n);
  if (digits < 1) {
    throw new RangeError('roundSignificant: n must be a positive integer');
  }
  const { tieBreaker } = parseRoundOptions('roundSignificant', options, 'significant');
  const flat = toFlatNd('roundSignificant', x);
  const nums = assertFlatRealNumbers('roundSignificant', flat.data);
  const out = new Array<number>(nums.length);
  for (let i = 0; i < nums.length; i++) {
    out[i] = roundScalarWithMode(nums[i], digits, 'significant', tieBreaker);
  }
  return reshapeFlat(flat.shape, out);
}

// =============================================================================
// nanToNum (row 22)
// =============================================================================

/** Replace non-finite parts of a real scalar according to `nan`/`posinf`/`neginf`. */
function replaceNonFiniteReal(
  v: number,
  nanVal: number,
  posInfVal: number,
  negInfVal: number
): number {
  if (Number.isNaN(v)) return nanVal;
  if (v === Infinity) return posInfVal;
  if (v === -Infinity) return negInfVal;
  return v;
}

/**
 * Replace `NaN` with zero and `±Infinity` with large finite numbers (or user-supplied values),
 * matching `numpy.nan_to_num`.
 *
 * Defaults match NumPy 2.5.5 float64: `nan = 0`, `posinf = Number.MAX_VALUE`,
 * `neginf = -Number.MAX_VALUE`. For `Complex` values, replacement is applied component-wise.
 *
 * @param x - Numeric or `Complex` scalar, nested array, TypedArray, Matrix, or Tensor.
 * @param options - Optional `{ nan, posinf, neginf }` replacement numbers.
 * @returns Scalar or nested array of the same shape with non-finite values replaced.
 * @throws TypeError if `x` contains non-numeric elements or any option is not a number.
 * @throws RangeError if `x` is a ragged nested array.
 */
export function nanToNum(
  x: ArrayOpsInput,
  options?: ArrayNanToNumOptions
): NestedValues<number | Complex> {
  const opts = assertOptionalPlainOptions('nanToNum', options);
  const nanVal = opts?.nan === undefined ? 0 : opts.nan;
  const posInfVal = opts?.posinf === undefined ? Number.MAX_VALUE : opts.posinf;
  const negInfVal = opts?.neginf === undefined ? -Number.MAX_VALUE : opts.neginf;
  if (
    typeof nanVal !== 'number' ||
    typeof posInfVal !== 'number' ||
    typeof negInfVal !== 'number'
  ) {
    throw new TypeError('nanToNum: options nan, posinf, and neginf must be numbers');
  }
  const flat = toFlatNd('nanToNum', x);
  const vals = assertFlatNumericOrComplex('nanToNum', flat.data);
  const out = new Array<number | Complex>(vals.length);
  for (let i = 0; i < vals.length; i++) {
    const v = vals[i];
    if (isComplex(v)) {
      out[i] = new Complex(
        replaceNonFiniteReal(v.re, nanVal, posInfVal, negInfVal),
        replaceNonFiniteReal(v.im, nanVal, posInfVal, negInfVal)
      );
    } else {
      out[i] = replaceNonFiniteReal(v, nanVal, posInfVal, negInfVal);
    }
  }
  return reshapeFlat(flat.shape, out);
}

// =============================================================================
// MATLAB left division: dotLeftDivide (.\) & leftDivide (\) (rows 11 & 12)
// =============================================================================

/**
 * Element-wise left division `a .\ b = b / a` with NumPy/MATLAB broadcasting
 * (matching MATLAB `ldivide` / `.\`).
 *
 * Supports real numbers and `Complex` scalars/arrays.
 *
 * @param a - Denominator scalar or array-like input.
 * @param b - Numerator scalar or array-like input.
 * @returns Broadcasted element-wise `b / a`.
 * @throws TypeError if either operand is `null`/`undefined` or contains non-numeric elements.
 * @throws RangeError if operands are ragged or shapes cannot broadcast.
 */
export function dotLeftDivide(a: ArrayOpsInput, b: ArrayOpsInput): NestedValues<number | Complex> {
  const fA = toFlatNd('dotLeftDivide', a);
  const fB = toFlatNd('dotLeftDivide', b);
  const valsA = assertFlatNumericOrComplex('dotLeftDivide', fA.data);
  const valsB = assertFlatNumericOrComplex('dotLeftDivide', fB.data);
  return broadcastMap('dotLeftDivide', [fA, fB], ([ia, ib]) => {
    const va = valsA[ia];
    const vb = valsB[ib];
    if (isComplex(va) || isComplex(vb)) {
      const ca = isComplex(va) ? va : new Complex(va, 0);
      const cb = isComplex(vb) ? vb : new Complex(vb, 0);
      return cb.div(ca);
    }
    return vb / va;
  });
}

/** Check whether all elements in a 2-D numeric matrix are finite. */
function assertAllMatrixFinite(
  fn: string,
  name: string,
  rows: readonly (readonly number[])[]
): void {
  for (let i = 0; i < rows.length; i++) {
    const row = rows[i];
    for (let j = 0; j < row.length; j++) {
      if (!Number.isFinite(row[j])) {
        throw new RangeError(`${fn}: ${name} must contain only finite numbers`);
      }
    }
  }
}

/**
 * Solve linear system `A * X = B` (`A \ B`), matching MATLAB matrix left division (`\`).
 *
 * - Scalar `A`: returns element-wise `B / A`.
 * - Square non-singular `A` (`m === n`): solves via partial-pivoted LU factorization (`lu` + `luSolve`).
 * - Rectangular (`m !== n`) or rank-deficient square `A`: automatically computes the minimum-norm
 *   least-squares solution via column-pivoted Householder QR (`lstsq`).
 *
 * Exported as `leftDivide` (complementing `dotLeftDivide` for `.\`).
 *
 * @param a - Coefficient scalar or 2-D numeric matrix (`m × n`).
 * @param b - Right-hand side scalar, 1-D vector (`m`), or 2-D matrix (`m × k`).
 * @returns Solution scalar, `n`-vector (`number[]`), or `n × k` matrix (`number[][]`).
 * @throws TypeError if inputs have invalid rank or non-numeric entries.
 * @throws RangeError if dimensions mismatch, matrices are ragged, or matrix entries are non-finite.
 */
export function leftDivide(a: ArrayOpsInput, b: ArrayOpsInput): NestedValues<number> {
  const fA = toFlatNd('leftDivide', a);
  const fB = toFlatNd('leftDivide', b);
  const numsA = assertFlatRealNumbers('leftDivide', fA.data);
  const numsB = assertFlatRealNumbers('leftDivide', fB.data);

  // Scalar A: B / A (MATLAB: 2 \ [4, 6] == [2, 3], 2 \ 10 == 5)
  if (fA.shape.length === 0) {
    const denom = numsA[0];
    const scaled = new Array<number>(numsB.length);
    for (let i = 0; i < numsB.length; i++) {
      scaled[i] = numsB[i] / denom;
    }
    return reshapeFlat(fB.shape, scaled);
  }

  if (fA.shape.length !== 2) {
    throw new TypeError(`leftDivide: matrix A must be scalar or 2-D (got ${fA.shape.length}-D)`);
  }
  const [m, n] = fA.shape;

  if (fB.shape.length !== 1 && fB.shape.length !== 2) {
    throw new TypeError(
      `leftDivide: right-hand side B must be 1-D or 2-D for a 2-D matrix A (got ${fB.shape.length}-D)`
    );
  }
  if (fB.shape[0] !== m) {
    throw new RangeError(
      `leftDivide: matrix dimensions must agree (A has ${m} rows, B has ${fB.shape[0]} rows)`
    );
  }

  const aRows: number[][] = [];
  for (let i = 0; i < m; i++) {
    aRows.push(numsA.slice(i * n, (i + 1) * n));
  }
  assertAllMatrixFinite('leftDivide', 'A', aRows);

  const isVecB = fB.shape.length === 1;
  const k = isVecB ? 1 : fB.shape[1];
  const bRows: number[][] = [];
  for (let i = 0; i < m; i++) {
    bRows.push(numsB.slice(i * k, (i + 1) * k));
  }
  assertAllMatrixFinite('leftDivide', 'B', bRows);

  // Empty dimension edge cases
  if (n === 0) {
    return [];
  }
  if (m === 0) {
    return isVecB
      ? new Array<number>(n).fill(0)
      : Array.from({ length: n }, () => new Array<number>(k).fill(0));
  }
  if (!isVecB && k === 0) {
    return Array.from({ length: n }, () => []);
  }

  // Square well-conditioned system: LU factorization; singular/rank-deficient falls back to lstsq.
  if (m === n) {
    let fac: ReturnType<typeof lu> | undefined;
    try {
      fac = lu(aRows);
    } catch {
      fac = undefined;
    }
    if (fac !== undefined) {
      const uData = fac.U.toFloat64Array();
      let maxDiag = 0;
      let minDiag = Infinity;
      for (let i = 0; i < n; i++) {
        const d = Math.abs(uData[i * n + i]);
        if (d > maxDiag) maxDiag = d;
        if (d < minDiag) minDiag = d;
      }
      if (maxDiag > 0 && minDiag > 1e-14 * maxDiag) {
        if (isVecB) {
          return luSolve(fac, numsB);
        }
        const cols: number[][] = [];
        for (let j = 0; j < k; j++) {
          const rhsCol = new Float64Array(m);
          for (let i = 0; i < m; i++) rhsCol[i] = bRows[i][j];
          cols.push(luSolve(fac, rhsCol));
        }
        const xMat: number[][] = Array.from({ length: n }, () => new Array<number>(k));
        for (let i = 0; i < n; i++) {
          for (let j = 0; j < k; j++) {
            xMat[i][j] = cols[j][i];
          }
        }
        return xMat;
      }
    }
  }

  // Rectangular (overdetermined or underdetermined) or rank-deficient square: least-squares via QR.
  if (isVecB) {
    return lstsq(aRows, numsB);
  }
  return lstsq(aRows, bRows);
}

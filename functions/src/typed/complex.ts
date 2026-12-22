/**
 * Typed Complex Helper Functions
 *
 * Polymorphic complex-number utilities using typed-function for runtime dispatch.
 * Supports `number`, `bigint`, `BigNumber`, `Complex`, and `Array` types.
 *
 * Semantics follow the mathjs convention:
 *   - `arg(number)` → `Math.atan2(0, number)` — 0 for positive, π for negative, 0 for 0, NaN for NaN.
 *   - `conj(real)` → identity (real numbers are self-conjugate).
 *   - `im(real)`   → 0 (real numbers have no imaginary part).
 *   - `re(real)`   → the number itself.
 *
 * @packageDocumentation
 */

import {
  mathTyped,
  Complex,
  BigNumber,
  Fraction,
  type UnitInstance,
} from '@danielsimonjr/mathts-core';

// =============================================================================
// Internal helpers
// =============================================================================

/**
 * Recursively map a function over a nested array (deepMap equivalent).
 * Returns a new array of the same shape.
 */
function deepMapArray(arr: unknown[], fn: (x: unknown) => unknown): unknown[] {
  return arr.map((item) => (Array.isArray(item) ? deepMapArray(item, fn) : fn(item)));
}

// =============================================================================
// arg — argument (phase angle) of a complex number
// =============================================================================

/**
 * Compute the argument (phase angle in radians) of a complex number or real value.
 *
 * For a complex number `a + bi`, the argument is `atan2(b, a)`.
 * For a real number `x`, the result is `atan2(0, x)`:
 *   - `x > 0` → 0
 *   - `x < 0` → π
 *   - `x = 0` → 0 (mathjs convention, not -π)
 *   - `x = NaN` → NaN
 *
 * For arrays and matrices, the function is applied element-wise. A Matrix gives a Matrix.
 *
 * @example
 * ```typescript
 * arg(1)                      // 0
 * arg(-1)                     // Math.PI
 * arg(new Complex(1, 1))      // Math.PI / 4
 * arg([1, -1, new Complex(0, 1)])  // [0, Math.PI, Math.PI / 2]
 * ```
 */
export const arg = mathTyped('arg', {
  number: (x: number): number => Math.atan2(0, x),

  bigint: (x: bigint): number => {
    // A bigint is always a real integer. atan2(0, positive) = 0, atan2(0, negative) = π.
    if (x > 0n) return 0;
    if (x < 0n) return Math.PI;
    return 0; // x === 0n
  },

  // A BigNumber gives a BigNumber angle (0 or π at the configured precision), as in mathjs.
  BigNumber: (x: BigNumber): BigNumber => BigNumber.atan2(new BigNumber(0), x),

  Complex: (x: Complex): number => x.arg(),

  Array: (x: unknown[]): unknown[] => deepMapArray(x, (item) => arg(item as number)),

  // A Matrix gives a Matrix of the same storage and size, as mathjs does (the rule of `conj`).
  Matrix: (x: { map(fn: (v: unknown) => unknown): unknown }): unknown =>
    x.map((item) => arg(item as number)),
});

// =============================================================================
// conj — complex conjugate
// =============================================================================

/**
 * Compute the complex conjugate of a value.
 * For a complex number `a + bi`, the conjugate is `a - bi`.
 * For real numbers (number, bigint, Fraction, BigNumber), the value is returned as-is
 * (real numbers are self-conjugate). A Unit gives the same unit with the conjugated value.
 *
 * For arrays and matrices, the function is applied element-wise. A Matrix gives a Matrix.
 *
 * @example
 * ```typescript
 * conj(5)                        // 5
 * conj(new Complex(3, 4))        // Complex(3, -4)
 * conj([new Complex(1, 2), 3])   // [Complex(1, -2), 3]
 * ```
 */
export const conj = mathTyped('conj', {
  number: (x: number): number => x,

  bigint: (x: bigint): bigint => x,

  BigNumber: (x: BigNumber): BigNumber => x,

  Complex: (x: Complex): Complex => x.conjugate(),

  // A unit with a complex value: the same unit with the conjugated value (mathjs). The stored SI
  // value is the shown value times a real scale (plus a real offset), so conjugating it
  // conjugates the shown value. A real value is its own conjugate; the copy keeps it exactly.
  Unit: (x: UnitInstance): UnitInstance => {
    const out = x.clone();
    if (out.value instanceof Complex) {
      out.value = out.value.conjugate();
      out.clearExactSI();
    }
    return out;
  },

  Array: (x: unknown[]): unknown[] => deepMapArray(x, (item) => conj(item as number)),

  // A Matrix gives a Matrix of the same storage, as mathjs does.
  Matrix: (x: { map(fn: (v: unknown) => unknown): unknown }): unknown =>
    x.map((item) => conj(item as number)),
});

// =============================================================================
// im — imaginary part
// =============================================================================

/**
 * Get the imaginary part of a complex number.
 * For a complex number `a + bi`, the function returns `b`.
 * For real numbers (number, bigint, Fraction, BigNumber), returns 0.
 *
 * For arrays and matrices, the function is applied element-wise. A Matrix gives a Matrix.
 *
 * @example
 * ```typescript
 * im(new Complex(3, 4))   // 4
 * im(5)                   // 0
 * im([new Complex(1, 2), 3])  // [2, 0]
 * ```
 */
export const im = mathTyped('im', {
  number: (_x: number): number => 0,

  bigint: (_x: bigint): number => 0,

  Fraction: (_x: Fraction): Fraction => new Fraction(0),

  BigNumber: (_x: BigNumber): BigNumber => new BigNumber(0),

  Complex: (x: Complex): number => x.im,

  Array: (x: unknown[]): unknown[] => deepMapArray(x, (item) => im(item as number)),

  // A Matrix gives a Matrix of the same storage and size, as mathjs does (the rule of `conj`).
  Matrix: (x: { map(fn: (v: unknown) => unknown): unknown }): unknown =>
    x.map((item) => im(item as number)),
});

// =============================================================================
// re — real part
// =============================================================================

/**
 * Get the real part of a complex number.
 * For a complex number `a + bi`, the function returns `a`.
 * For real numbers (number, bigint, Fraction, BigNumber), returns the value itself.
 *
 * For arrays and matrices, the function is applied element-wise. A Matrix gives a Matrix.
 *
 * @example
 * ```typescript
 * re(new Complex(3, 4))   // 3
 * re(5)                   // 5
 * re([new Complex(1, 2), 3])  // [1, 3]
 * ```
 */
export const re = mathTyped('re', {
  number: (x: number): number => x,

  bigint: (x: bigint): bigint => x,

  Fraction: (x: Fraction): Fraction => x,

  BigNumber: (x: BigNumber): BigNumber => x,

  Complex: (x: Complex): number => x.re,

  Array: (x: unknown[]): unknown[] => deepMapArray(x, (item) => re(item as number)),

  // A Matrix gives a Matrix of the same storage and size, as mathjs does (the rule of `conj`).
  Matrix: (x: { map(fn: (v: unknown) => unknown): unknown }): unknown =>
    x.map((item) => re(item as number)),
});

// =============================================================================
// ReIm — pair [Re(z), Im(z)] (Mathematica ReIm)
// =============================================================================

/**
 * Return the pair `[re(z), im(z)]` of real and imaginary parts (Mathematica `ReIm`).
 *
 * For arrays and matrices, maps element-wise (each leaf becomes a `[re, im]` pair).
 *
 * @example
 * ```typescript
 * ReIm(new Complex(3, 4)) // [3, 4]
 * ReIm(5)                 // [5, 0]
 * ```
 */
export const ReIm = mathTyped('ReIm', {
  number: (x: number): [number, number] => [x, 0],

  bigint: (x: bigint): [bigint, number] => [x, 0],

  Fraction: (x: Fraction): [Fraction, Fraction] => [x, new Fraction(0)],

  BigNumber: (x: BigNumber): [BigNumber, BigNumber] => [x, new BigNumber(0)],

  Complex: (x: Complex): [number, number] => [x.re, x.im],

  Array: (x: unknown[]): unknown[] => deepMapArray(x, (item) => ReIm(item as number)),

  Matrix: (x: { map(fn: (v: unknown) => unknown): unknown }): unknown =>
    x.map((item) => ReIm(item as number)),
});

// =============================================================================
// signIm — sign of the imaginary part (MATLAB Symbolic Math Toolbox signIm)
// =============================================================================

/** Scalar MATLAB `signIm(re + i*im)`: `sign(im)` when `im != 0`, `-sign(re)` when `im == 0`. */
function signImScalar(rePart: number, imPart: number): number {
  if (Number.isNaN(rePart) || Number.isNaN(imPart)) return NaN;
  if (imPart > 0) return 1;
  if (imPart < 0) return -1;
  if (rePart < 0) return 1;
  if (rePart > 0) return -1;
  return 0;
}

/**
 * Sign of the imaginary part of a complex number (MATLAB `signIm`).
 *
 * Follows MATLAB's exact convention:
 * - For `Im(z) != 0`: returns `sign(Im(z))` (`1` if `Im(z) > 0`, `-1` if `Im(z) < 0`).
 * - For real numbers (`Im(z) == 0`): returns `-sign(Re(z))` (`-1` if `z > 0`, `1` if `z < 0`, `0` if `z == 0`).
 * - Propagates `NaN`.
 *
 * @example
 * ```typescript
 * signIm(new Complex(1, 2))  // 1
 * signIm(new Complex(1, -2)) // -1
 * signIm(3)                  // -1
 * signIm(-3)                 // 1
 * signIm(0)                  // 0
 * ```
 */
export const signIm = mathTyped('signIm', {
  number: (x: number): number => signImScalar(x, 0),

  bigint: (x: bigint): number => (x < 0n ? 1 : x > 0n ? -1 : 0),

  Fraction: (x: Fraction): number => {
    const v = x.valueOf();
    return signImScalar(v, 0);
  },

  BigNumber: (x: BigNumber): number => {
    if (x.isNaN()) return NaN;
    if (x.isZero()) return 0;
    return x.isNegative() ? 1 : -1;
  },

  Complex: (x: Complex): number => signImScalar(x.re, x.im),

  Array: (x: unknown[]): unknown[] => deepMapArray(x, (item) => signIm(item as number)),

  Matrix: (x: { map(fn: (v: unknown) => unknown): unknown }): unknown =>
    x.map((item) => signIm(item as number)),
});

// =============================================================================
// Barrel export
// =============================================================================

/**
 * All typed complex helper functions.
 */
export const typedComplex = {
  arg,
  conj,
  im,
  re,
  ReIm,
  signIm,
};

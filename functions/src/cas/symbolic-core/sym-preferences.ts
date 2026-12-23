/**
 * The preferences of the symbolic functions (`sympref`), as one record for the process.
 *
 * @packageDocumentation
 */

/** The preferences that {@link sympref} reads and writes. */
export interface SymPreferences {
  /**
   * `[c, s]`: `symbolicFourier` is `c * integral of f(t)*exp(i*s*w*t) dt` and `ifourier` is its
   * inverse. Default `[1, -1]`.
   */
  FourierParameters: readonly [number, number];
  /** The value of `heaviside(0)` in symbolic results. Default `0.5`. */
  HeavisideAtOrigin: number;
  /** Whether `SymExpr.toString()` writes constants that are not integers as decimals. */
  FloatingPointOutput: boolean;
  /** The order of the terms that `SymExpr.toString()` writes: by degree, or as in the text. */
  PolynomialDisplayStyle: 'default' | 'ascend' | 'descend';
}

/** The values before the first change. */
export const defaultSymPreferences: Readonly<SymPreferences> = /* @__PURE__ */ Object.freeze({
  FourierParameters: [1, -1] as const,
  HeavisideAtOrigin: 0.5,
  FloatingPointOutput: false,
  PolynomialDisplayStyle: 'default' as const,
});

/** The values in use. */
export const symPreferences: SymPreferences = { ...defaultSymPreferences };

/** The law of a sum `S >= 0` of a Poisson number of positive jumps, with its atom at 0. */
export interface HalfLaw {
  /** `P(S = 0)`. */
  atom: number;
  /** Mass or density at `x > 0`. */
  density: (x: number) => number;
  /** `P(S <= x)` for `x >= 0`. */
  lower: (x: number) => number;
  /** `P(S > x)` for `x >= 0`. */
  upper: (x: number) => number;
  /**
   * `sum` (or integral) over `y > 0` of `g(y)` times the mass (or density) of `S` at `y`. The
   * function `g` may have kinks at `kinks`.
   */
  average: (g: (y: number) => number, kinks: readonly number[]) => number;
  /** Points where the functions of the law are not smooth, in increasing order. */
  kinks: readonly number[];
}

/** A tail probability or a density times its argument below this is taken as 0. */
export const NEGLIGIBLE = 1e-45;

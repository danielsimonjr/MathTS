/**
 * Numerically careful kernels for the elementary functions of a complex double.
 *
 * Each kernel takes the real and imaginary parts as numbers and writes its result into an `out`
 * record, so a caller can run it without allocating. `Complex` methods wrap them, and `functions`
 * uses `complexDivideParts` where it keeps complex numbers as plain `{ re, im }` pairs.
 *
 * Sources:
 * - Division: the exact formula with Dekker's error-free products (1971) and compensated sums
 *   (Ogita, Rump and Oishi 2005), correctly rounded in the common range; at the ends of the
 *   exponent range Baudin and Smith, "A Robust Complex Division in Scilab" (2012), with the same
 *   compensation (see `complexDivideParts`). Reciprocal: the exact denominator and a correction.
 * - `asin`, `acos`, `asinh`, `acosh`: Hull, Fairgrieve and Tang, "Implementing the complex arcsine
 *   and arccosine functions using exception handling", ACM TOMS 23(3), 1997, in the form of the
 *   FreeBSD `catrig.c` (Montgomery-Smith, 2012), which replaces the paper's exception handling with
 *   explicit range tests and keeps the paper's crossover points.
 * - `atan`, `atanh`: Kahan, "Branch cuts for complex elementary functions, or much ado about
 *   nothing's sign bit" (1987), §6 (`atanh` by `log1p` of a ratio), in the same `catrig.c` form.
 * - `sqrt`: Kahan (1987), `CSQRT`, with power-of-two scaling at the ends of the exponent range.
 * - `log`: `ln|z|` by `log1p` of an exact `x² + y² − 1` near the unit circle (Hull, Fairgrieve and
 *   Tang 1994, "Implementing complex elementary functions using exception handling", §3).
 * - Branch cuts and special values: C99 Annex G (G.6), which follows Kahan (1987).
 *
 * @packageDocumentation
 */

export { type ComplexOut } from './elementary/helpers.js';
export { complexDivideParts, complexInverseParts } from './elementary/division.js';
export { complexSqrtParts, logAbs } from './elementary/roots-and-logs.js';
export {
  complexAsinhParts,
  complexAsinParts,
  complexAcosParts,
  complexAcoshParts,
} from './elementary/inverse-sine-cosine.js';
export {
  complexAsinhOfReciprocalParts,
  complexAsinOfReciprocalParts,
  complexAcosOfReciprocalParts,
  complexAcoshOfReciprocalParts,
} from './elementary/reciprocal-composites.js';
export {
  complexAtanhParts,
  complexAtanParts,
  complexAtanhOfReciprocalParts,
  complexAtanOfReciprocalParts,
} from './elementary/inverse-tangent.js';
export {
  complexExpParts,
  complexSinhParts,
  complexCoshParts,
  complexSechParts,
  complexCschParts,
} from './elementary/exponentials.js';

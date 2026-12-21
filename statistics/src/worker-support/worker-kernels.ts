/**
 * A builder: the least and the most number of parameters it takes, and the function that
 * makes the source. Only normalPDF and normalCDF have optional parameters (mu = 0, sigma = 1).
 */
export type KernelBuilder = readonly [
  required: number,
  max: number,
  build: (...params: number[]) => string,
];

/** Write a number as a source literal. `String(-0)` is `'0'`, so -0 needs its own case. */
export function numberLiteral(v: number): string {
  return Object.is(v, -0) ? '-0' : String(v);
}

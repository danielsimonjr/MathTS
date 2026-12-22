/**
 * Collection-contract fixtures for the elementwise ufuncs (#1676), the extended special
 * functions (#1709), and the number-theory helpers (#1627) of the parity batch.
 */
const table = [
  [0, 2],
  [3, 1],
];
const other = [
  [2, 5],
  [1, 7],
];
const nonzero = [
  [1, 2],
  [4, 8],
];
const positive = [
  [1, 2],
  [3, 4],
];
const unitInterval = [
  [0, 0.25],
  [0.5, 1],
];
const fractional = [
  [0, 2.5],
  [-3.25, 1.75],
];
const bitPositions = [
  [1, 2],
  [1, 3],
];

export default {
  absArg: [[fractional]],
  angle: [[fractional]],
  around: [[fractional]],
  bitget: [[table, bitPositions]],
  bitset: [[table, bitPositions]],
  bitwiseCount: [[table]],
  cantorStaircase: [[unitInterval]],
  ceilTo: [[fractional]],
  copysign: [[table, fractional]],
  divmod: [[table, other]],
  exp2: [[table]],
  fabs: [[fractional]],
  floatPower: [[table, other]],
  floorDivide: [[table, other]],
  floorTo: [[fractional]],
  fmod: [[table, other]],
  fractionalPart: [[fractional]],
  frexp: [[fractional]],
  heaviside: [[fractional, 0.5]],
  hypotElementwise: [[table, other]],
  i0: [[fractional]],
  idivide: [[table, other]],
  integerPart: [[fractional]],
  ldexp: [[table, other]],
  ln0: [[table]],
  logaddexp: [[table, other]],
  logaddexp2: [[table, other]],
  mixedFractionParts: [[fractional]],
  modf: [[fractional]],
  nextafter: [[table, other]],
  quotient: [[table, other]],
  realAbs: [[fractional]],
  realIfClose: [[fractional]],
  realSign: [[fractional]],
  reallog: [[positive]],
  realpow: [[table, other]],
  realsqrt: [[table]],
  reciprocal: [[nonzero]],
  rem: [[table, other]],
  rescale: [[table]],
  rint: [[fractional]],
  roundTo: [[fractional]],
  signbit: [[fractional]],
  spacing: [[fractional]],
  trunc: [[fractional]],
  truncTo: [[fractional]],
  unitize: [[table]],
};

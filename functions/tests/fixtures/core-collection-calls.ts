/** Numeric table calls shared by the matrix inventory and mathjs oracle tests. */
export const coreCollectionCalls: Record<string, number[][][]> = {};

// Use nonzero fractional entries for functions with a pole at zero and positive
// integer pairs for bitwise, number-theoretic and binary arithmetic operations.
const fractionalTable = [
  [0.125, 0.25],
  [0.5, 0.75],
];
const integerTable = [
  [3, 4],
  [5, 6],
];
const otherIntegerTable = [
  [1, 2],
  [2, 3],
];
const outsideUnitInterval = [
  [1.25, 1.5],
  [2, 3],
];

for (const name of [
  'abs',
  'acos',
  'acot',
  'asin',
  'asinh',
  'atan',
  'atanh',
  'cbrt',
  'ceil',
  'conj',
  'cos',
  'cosh',
  'cot',
  'csc',
  'cube',
  'erf',
  'exp',
  'expm1',
  'fix',
  'floor',
  'im',
  'log',
  'log10',
  'log1p',
  'log2',
  're',
  'round',
  'sec',
  'sign',
  'sin',
  'sinh',
  'sqrt',
  'square',
  'tan',
  'tanh',
  'unaryMinus',
  'unaryPlus',
]) {
  coreCollectionCalls[name] = [fractionalTable];
}
for (const name of ['acosh', 'asec', 'acsc']) {
  coreCollectionCalls[name] = [outsideUnitInterval];
}
for (const name of ['bitNot', 'factorial']) {
  coreCollectionCalls[name] = [integerTable];
}
for (const name of [
  'atan2',
  'bitAnd',
  'bitOr',
  'bitXor',
  'compare',
  'divide',
  'dotDivide',
  'dotMultiply',
  'dotPow',
  'gcd',
  'lcm',
  'leftShift',
  'mod',
  'rightArithShift',
  'rightLogShift',
  'subtract',
]) {
  coreCollectionCalls[name] = [integerTable, otherIntegerTable];
}

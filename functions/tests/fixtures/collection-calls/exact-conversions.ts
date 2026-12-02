// Implicit typed zeros are verified separately in exact-matrix-conversions-2009.test.ts.
const decimals = [
  [0.5, 1.25],
  [-1.5, 2],
];
const counts = [
  [0, 1],
  [2, 3],
];
const fixtures: Record<string, unknown[][]> = {
  combinations: [
    [counts, 0],
    [5, counts],
  ],
  permutations: [[counts, 0], [5, counts], [counts]],
  sparse: [[counts]],
};
export const BOXED_SCALAR_RESULTS = [
  'num',
  'den',
  'bigint',
  'bignumber',
  'boolean',
  'complex',
  'fraction',
  'string',
];
for (const name of BOXED_SCALAR_RESULTS) fixtures[name] = [[decimals]];
export default fixtures;

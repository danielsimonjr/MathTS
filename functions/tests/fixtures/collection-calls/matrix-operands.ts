import { coreCollectionCalls } from '../core-collection-calls.js';
/** Representative matrix, vector, callback and metadata operand positions for #2007. */
const a = [
  [2, 0],
  [1, 3],
];
const b = [
  [1, 2],
  [3, 1],
];
const v = [1, 2, 3];
const w = [2, 3, 1];
// One nonzero weight makes every sample deterministic in all storage formats.
const weights = [
  [0, 0],
  [1, 0],
];
const scalarIncrement = (value: number) => value + 1;
const fixtures: Record<string, unknown[][]> = {};
for (const name of [
  'equal',
  'larger',
  'largerEq',
  'nullish',
  'smaller',
  'smallerEq',
  'unequal',
  'deepEqual',
])
  fixtures[name] = [[a, b]];
for (const name of [
  'not',
  'arg',
  'clone',
  'count',
  'ctranspose',
  'cumsum',
  'det',
  'diag',
  'flatten',
  'getMatrixDataType',
  'hasNumericValue',
  'inv',
  'isFinite',
  'isInteger',
  'isNaN',
  'isNegative',
  'isNumeric',
  'isPositive',
  'isZero',
  'lup',
  'mad',
  'norm',
  'number',
  'pinv',
  'qr',
  'schur',
  'size',
  'squeeze',
  'trace',
  'transpose',
])
  fixtures[name] = [[a]];
Object.assign(fixtures, {
  dot: [[v, w]],
  hypot: [[v]],
  setMultiplicity: [[2, v]],
  setPowerset: [[v]],
  column: [[a, 1]],
  row: [[a, 1]],
  eigs: [
    [
      [
        [2, 0],
        [0, 3],
      ],
    ],
  ],
  expm: [[a]],
  ifft: [[v]],
  partitionSelect: [[v, 1]],
  pickRandom: [
    [a, weights],
    [a, weights, 2],
    [a, 2, weights],
  ],
  unit: [[a]],
  isBounded: [[a]],
  zpk2tf: [[[1], [-1, 2], 2]],
  cross: [[v, w]],
  filter: [[v, (x: number) => x > 1]],
  forEach: [[a, scalarIncrement]],
  intersect: [
    [
      [0, 0],
      [2, 2],
      [0, 2],
      [2, 0],
    ],
  ],
  kldivergence: [
    [
      [0.2, 0.8],
      [0.5, 0.5],
    ],
  ],
  lsolve: [[a, [[2], [4]]]],
  lsolveAll: [[a, [[2], [4]]]],
  usolve: [
    [
      [
        [2, 1],
        [0, 3],
      ],
      [[2], [4]],
    ],
  ],
  usolveAll: [
    [
      [
        [2, 1],
        [0, 3],
      ],
      [[2], [4]],
    ],
  ],
  lusolve: [[a, [[2], [4]]]],
  mapSlices: [[a, 0, (s: number[]) => s.length]],
  apply: [[a, 0, (s: number[]) => s.length]],
  matrixFromRows: [[v, w]],
  matrixFromColumns: [[v, w]],
  multinomial: [[v]],
  reshape: [[a, [4, 1]]],
  resize: [[a, [2, 3]]],
  rotationMatrix: [[0.5, [0, 0, 1]]],
  sort: [[v]],
});
for (const [name, operands] of Object.entries(coreCollectionCalls)) fixtures[name] ??= [operands];
// mathjs has no `atan2xy`, so it is not a row of the oracle table.
fixtures.atan2xy = [coreCollectionCalls.atan2];
Object.assign(fixtures, {
  add: [
    [a, b],
    [a, b, a],
  ],
  and: [
    [a, b],
    [a, b, a],
  ],
  xor: [
    [a, b],
    [a, b, a],
  ],
  or: [
    [a, b],
    [a, b, a],
  ],
  lcm: [
    [a, b],
    [a, b, a],
  ],
  distance: [
    [v, w],
    [
      [0, 0],
      [1, 0],
      [0, 1],
    ],
  ],
  map: [
    [a, scalarIncrement],
    [a, b, (x: number, y: number) => x + y],
    [a, b, a, (x: number, y: number, z: number) => x + y + z],
  ],
  rotate: [
    [[1, 0], 0.5],
    [[1, 0, 0], 0.5, [0, 0, 1]],
  ],
  freqz: [
    [[1, 2], [1, 0.5], 4],
    [
      [1, 2],
      [1, 0.5],
      [0.1, 0.5],
    ],
  ],
});
// A matrix with a scalar operand (#2005). The calls are last, so the earlier case numbers stay.
for (const name of ['add', 'subtract', 'multiply', 'divide', 'mod'])
  (fixtures[name] ??= []).push([a, 2]);
for (const name of ['add', 'multiply']) fixtures[name]!.push([2, a]);
export default fixtures;

export const PER_OPERAND = Object.keys(fixtures);

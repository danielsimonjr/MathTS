/**
 * The behaviors of the mathjs 15.3.0 unit tests that #1788 lists as failing, as cases
 * of a library instance. Each case reproduces the calls of one listed test (the test
 * name is in the label), so it runs on the mathjs oracle and on compat alike. The
 * expected value is whatever the oracle returns: nothing is pinned here.
 */
import { each, type SweepCase, type SweepLib } from './oracle-harness/sweep-1788.js';

type Fn = (...args: unknown[]) => unknown;
const f = (L: SweepLib, name: string): Fn => L[name] as Fn;

/** Run `run` with the instance config changed, and put the config back. */
function withConfig<T>(L: SweepLib, options: Record<string, unknown>, run: () => T): T {
  const previous = { ...L.config() };
  L.config(options);
  try {
    return run();
  } finally {
    L.config(previous);
  }
}

const TOLERANT = ['compare', 'equal', 'larger', 'largerEq', 'smaller', 'smallerEq', 'unequal'];

function toleranceCases(): SweepCase[] {
  const cases: SweepCase[] = [];
  for (const name of [...TOLERANT, 'compareNatural']) {
    cases.push({
      label: `${name} should apply configuration option relTol`,
      run: (L) => {
        const fn = f(L, name);
        const before = [
          fn(1, 0.991),
          fn(0.991, 1),
          fn(L.bignumber(1), L.bignumber(0.991)),
          fn(L.bignumber(0.991), L.bignumber(1)),
        ];
        const after = withConfig(L, { relTol: 1e-2 }, () => [
          fn(1, 0.991),
          fn(0.991, 1),
          fn(L.bignumber(1), L.bignumber(0.991)),
          fn(L.bignumber(0.991), L.bignumber(1)),
        ]);
        const restored = [fn(1, 0.991), fn(L.bignumber(1), L.bignumber(0.991))];
        return [before, after, restored];
      },
    });
    cases.push({
      label: `${name} should apply the deprecated option epsilon`,
      run: (L) => {
        const fn = f(L, name);
        const warn = console.warn;
        console.warn = () => {};
        try {
          return withConfig(L, { epsilon: 1e-2 }, () => [
            fn(1, 0.991),
            fn(L.bignumber(0.991), L.bignumber(1)),
            L.config().relTol,
            L.config().absTol,
          ]);
        } finally {
          console.warn = warn;
        }
      },
    });
  }
  return cases;
}

function arityCases(): SweepCase[] {
  const cases: SweepCase[] = [];
  for (const name of [...TOLERANT, 'deepEqual']) {
    cases.push({
      label: `${name} should throw an error in case of invalid number of arguments (1)`,
      run: (L) => f(L, name)(1),
    });
    cases.push({
      label: `${name} should throw an error in case of invalid number of arguments (3)`,
      run: (L) => f(L, name)(1, 2, 3),
    });
    cases.push({
      label: `${name} should throw an error in case of invalid number of arguments (0)`,
      run: (L) => f(L, name)(),
    });
  }
  return cases;
}

const one = (label: string, run: (L: SweepLib) => unknown): SweepCase => ({ label, run });

/** The cases of the 30 relational tests that #1788 lists. */
export function issueRelationalCases(): SweepCase[] {
  return [
    ...toleranceCases(),
    ...arityCases(),
    one('compareNatural should compare two floating point numbers correctly', (L) => [
      f(L, 'compareNatural')(0.3 - 0.2, 0.1),
      f(L, 'compareNatural')(0.1, 0.3 - 0.2),
      f(L, 'compareNatural')(0.3 - 0.2 + 1e-9, 0.1),
      f(L, 'compareNatural')(1e-17, 0),
    ]),
    one('compareText should throw an error in case of invalid type of arguments (numbers)', (L) =>
      f(L, 'compareText')(1, 2)
    ),
    one(
      'compareText should throw an error in case of invalid type of arguments (string, number)',
      (L) => f(L, 'compareText')('A', 2)
    ),
    one('compareText should throw an error in case of invalid type of arguments (BigNumber)', (L) =>
      f(L, 'compareText')(L.bignumber(1), L.bignumber(2))
    ),
    one('compareText should throw an error in case of invalid type of arguments (sparse)', (L) =>
      f(L, 'compareText')(
        'A',
        L.sparse([
          ['A', 'B'],
          ['C', 'D'],
        ])
      )
    ),
    one(
      'compareText should throw an error in case of invalid type of arguments (dense numbers)',
      (L) => f(L, 'compareText')('A', L.matrix([1, 2]))
    ),
    one('compareText element-wise', (L) => [
      f(L, 'compareText')('B', ['A', 'B', 'C']),
      f(L, 'compareText')(['A', 'B', 'C'], 'B'),
      f(L, 'compareText')(L.matrix(['A', 'B', 'C']), L.matrix(['B', 'B', 'B'])),
    ]),
    one('equalText should throw an error in case of invalid type of arguments (numbers)', (L) =>
      f(L, 'equalText')(1, 2)
    ),
    one('equalText should throw an error in case of invalid type of arguments (BigNumber)', (L) =>
      f(L, 'equalText')(L.bignumber(1), L.bignumber(2))
    ),
    one('equalText should throw an error in case of invalid type of arguments (sparse)', (L) =>
      f(L, 'equalText')(
        'A',
        L.sparse([
          ['A', 'B'],
          ['C', 'D'],
        ])
      )
    ),
    one('equalText should throw an error in case of invalid type of arguments (arity)', (L) =>
      f(L, 'equalText')('A')
    ),
    one('equal should compare null', (L) => [
      f(L, 'equal')(null, null),
      f(L, 'equal')(null, undefined),
      f(L, 'equal')(0, null),
      f(L, 'equal')('null', null),
    ]),
    one('equal should compare undefined', (L) => [
      f(L, 'equal')(undefined, undefined),
      f(L, 'equal')(undefined, 'undefined'),
      f(L, 'equal')(undefined, null),
      f(L, 'equal')(2, undefined),
    ]),
    one('unequal compares null and undefined', (L) => [
      f(L, 'unequal')(null, null),
      f(L, 'unequal')(null, undefined),
      f(L, 'unequal')(0, null),
      f(L, 'unequal')(undefined, undefined),
      f(L, 'unequal')(2, undefined),
    ]),
    ...['larger', 'largerEq', 'smaller', 'smallerEq'].map((name) =>
      one(`${name} should result in false when comparing a something with NaN`, (L) => {
        const fn = f(L, name);
        return each(L, [
          () => fn(NaN, 3),
          () => fn(3, NaN),
          () => fn(NaN, NaN),
          () => fn(NaN, L.bignumber(3)),
          () => fn(L.bignumber(3), NaN),
          () => fn(L.bignumber(NaN), L.bignumber(3)),
          () => fn(NaN, L.fraction(1, 3)),
          () => fn(L.fraction(1, 3), NaN),
          () => fn(NaN, L.unit('5cm')),
          () => fn(L.unit('5cm'), NaN),
          () => fn(NaN, 'foo'),
          () => fn('foo', NaN),
          () => fn(NaN, '3'),
          () => fn(NaN, true),
          () => fn(true, NaN),
          () => fn(NaN, 3n),
          () => fn(NaN, L.matrix([1, 2])),
          () => fn([1, NaN], [NaN, 2]),
        ]);
      })
    ),
    one('smaller should compare mixed numbers and bigints', (L) => [
      f(L, 'smaller')(2n, 3),
      f(L, 'smaller')(2, 3n),
      f(L, 'smaller')(3n, 2),
      f(L, 'smaller')(2.5, 3n),
      f(L, 'smaller')(3n, 2.5),
      f(L, 'smaller')(2n, 2),
      f(L, 'smaller')(123123123123123123123n, 1e25),
    ]),
    one('smaller should compare two floating point numbers correctly', (L) => [
      f(L, 'smaller')(0.3 - 0.2, 0.1),
      f(L, 'smaller')(0.1, 0.3 - 0.2),
      f(L, 'smaller')(1e-17, 0),
      f(L, 'smaller')(-1e-17, 0),
      f(L, 'smaller')(0.3, 0.1 + 0.2),
    ]),
    one('largerEq should compare two floating point numbers correctly', (L) => [
      f(L, 'largerEq')(0.3 - 0.2, 0.1),
      f(L, 'largerEq')(0.1, 0.3 - 0.2),
      f(L, 'largerEq')(1e-17, 0),
      f(L, 'largerEq')(0, 1e-17),
      f(L, 'largerEq')(0.1 + 0.2, 0.3),
    ]),
    one('unequal should compare two strings by their numerical value', (L) => [
      f(L, 'unequal')('0', '0'),
      f(L, 'unequal')('1000', '1e3'),
      f(L, 'unequal')('20', '1'),
      f(L, 'unequal')('1', '0.991'),
    ]),
    one('unequal should compare two strings by their numerical value (not numeric)', (L) =>
      f(L, 'unequal')('A', 'B')
    ),
    one('unequal should throw an error when comparing numbers and units', (L) =>
      f(L, 'unequal')(L.unit('100cm'), 22)
    ),
    one('unequal should throw an error when comparing numbers and units (reversed)', (L) =>
      f(L, 'unequal')(22, L.unit('100cm'))
    ),
    one('unequal should throw an error when comparing bignumbers and units', (L) =>
      f(L, 'unequal')(L.unit('100cm'), L.bignumber(22))
    ),
    one('unequal should throw an error when comparing bignumbers and units (reversed)', (L) =>
      f(L, 'unequal')(L.bignumber(22), L.unit('100cm'))
    ),
    one('unequal compares units', (L) => [
      f(L, 'unequal')(L.unit('100cm'), L.unit('1m')),
      f(L, 'unequal')(L.unit('100cm'), L.unit('2m')),
    ]),
    one('unequal of units with a different base', (L) =>
      f(L, 'unequal')(L.unit('100cm'), L.unit('1kg'))
    ),
  ];
}

const M23 = [
  [1, 2, 3],
  [4, 5, 6],
];
const DATA = [
  [3.7, 2.7, 3.3, 1.3, 2.2, 3.1],
  [3.8, 2.5, 3.2, 1.2, 3.2, 4.1],
];

/** The cases of the 37 statistics tests that #1788 lists. */
export function issueStatisticsCases(): SweepCase[] {
  const cases: SweepCase[] = [
    one('correlation should return the correlation coefficient from array', (L) => [
      f(L, 'corr')([1, 2, 3, 4, 5], [4, 5, 6, 7, 8]),
      f(L, 'corr')([1, 2.2, 3, 4.8, 5], [4, 5.3, 6.6, 7, 8]),
      f(L, 'corr')(
        [
          [1, 2.2, 3, 4.8, 5],
          [1, 2, 3, 4, 5],
        ],
        [
          [4, 5.3, 6.6, 7, 8],
          [1, 2, 3, 4, 5],
        ]
      ),
    ]),
    one('correlation should return the correlation coefficient from matrix', (L) => [
      f(L, 'corr')(L.matrix([1, 2.2, 3, 4.8, 5]), L.matrix([4, 5.3, 6.6, 7, 8])),
      f(L, 'corr')(
        L.matrix([
          [1, 2.2, 3, 4.8, 5],
          [1, 2, 3, 4, 5],
        ]),
        L.matrix([
          [4, 5.3, 6.6, 7, 8],
          [1, 2, 3, 4, 5],
        ])
      ),
    ]),
    one('correlation with BigNumbers', (L) =>
      f(L, 'corr')(
        [L.bignumber(1), L.bignumber(2.2), L.bignumber(3), L.bignumber(4.8), L.bignumber(5)],
        [L.bignumber(4), L.bignumber(5.3), L.bignumber(6.6), L.bignumber(7), L.bignumber(8)]
      )
    ),
    one('correlation of a non-collection', (L) => f(L, 'corr')('2', 0)),
    one('correlation of lists of different length', (L) => f(L, 'corr')([1, 2, 3], [1, 2])),
    one('cumsum should return the cumulative sum of strings (convert them to numbers)', (L) => [
      f(L, 'cumsum')('2', '3', '4', '5'),
      f(L, 'cumsum')(['2', '3', '4', '5']),
      f(L, 'cumsum')(L.matrix(['2', '3', '4', '5'])),
      f(
        L,
        'cumsum'
      )([
        ['1', '3'],
        ['5', '2'],
      ]),
    ]),
    one('cumsum should throw an error if called with invalid type of arguments (Date)', (L) =>
      f(L, 'cumsum')(new Date(0), 2)
    ),
    one('cumsum should throw an error if called with invalid type of arguments (strings)', (L) =>
      f(L, 'cumsum')(['a', 'b'])
    ),
    one(
      'cumsum should throw an error if called with invalid type of arguments (matrix, array)',
      (L) =>
        f(L, 'cumsum')(
          [
            [2, 5],
            [4, 3],
          ],
          [1, 2]
        )
    ),
    one('cumsum should throw an error if called with invalid type of arguments (units)', (L) =>
      f(L, 'cumsum')([L.unit('5cm'), 3])
    ),
    one('cumsum along a dimension', (L) => [
      f(L, 'cumsum')(M23, 0),
      f(L, 'cumsum')(M23, 1),
      f(L, 'cumsum')(L.matrix(M23), 0),
      f(L, 'cumsum')(L.matrix(M23), L.bignumber(1)),
    ]),
    one('cumsum along a dimension out of range', (L) => f(L, 'cumsum')(M23, 2)),
    one('mad should throw an error if called with invalid type of arguments (Date)', (L) =>
      f(L, 'mad')(new Date(0), 2)
    ),
    one('mad should throw an error if called with invalid type of arguments (unit, number)', (L) =>
      f(L, 'mad')(L.unit('5cm'), 2)
    ),
    one(
      'mad should throw an error if called with invalid type of arguments (matrix, number)',
      (L) => f(L, 'mad')([2, 3, 4], 5)
    ),
    one('mad should throw an error if called with invalid type of arguments (strings)', (L) =>
      f(L, 'mad')(['a', 'b'])
    ),
    one('mad of an empty array', (L) => f(L, 'mad')([])),
    one('max should return undefined if called with an empty array', (L) => f(L, 'max')([])),
    one('max of no arguments', (L) => f(L, 'max')()),
    one('max should throw an error when called multiple arrays or matrices', (L) =>
      f(L, 'max')([1, 2], [3, 4])
    ),
    one('max should throw an error when called multiple arrays or matrices (matrix)', (L) =>
      f(L, 'max')(L.matrix([1, 2]), L.matrix([3, 4]))
    ),
    one('max should throw an error when called multiple arrays or matrices (three)', (L) =>
      f(L, 'max')([1, 2], [3, 4], [5, 6])
    ),
    one('min should throw an error if called with an empty array', (L) => f(L, 'min')([])),
    one('min of no arguments', (L) => f(L, 'min')()),
    one('min should throw an error when called multiple arrays or matrices', (L) =>
      f(L, 'min')([1, 2], [3, 4])
    ),
    one('min should throw an error when called multiple arrays or matrices (matrix)', (L) =>
      f(L, 'min')(L.matrix([1, 2]), L.matrix([3, 4]))
    ),
    one('mean should not compute the mean of quantities with incompatible units', (L) =>
      f(L, 'mean')(L.unit('5cm'), L.unit('10kg'))
    ),
    one('mean of quantities with compatible units', (L) => [
      f(L, 'mean')(L.unit('5mm'), L.unit('10mm'), L.unit('15mm')),
      f(L, 'mean')([L.unit('5mm'), L.unit('1cm')]),
    ]),
    one('mean should throw an error if called a dimension out of range (2)', (L) =>
      f(L, 'mean')([1, 2, 3], 2)
    ),
    one('mean should throw an error if called a dimension out of range (-1)', (L) =>
      f(L, 'mean')([1, 2, 3], -1)
    ),
    one('mean should throw an error if called a dimension out of range (matrix)', (L) =>
      f(L, 'mean')(L.matrix(M23), 2)
    ),
    one('mean should throw an error if called with an empty array', (L) => f(L, 'mean')([])),
    one('mean of no arguments', (L) => f(L, 'mean')()),
    one('mean should throw an error if called with invalid type of arguments (Date)', (L) =>
      f(L, 'mean')(new Date(0), 2)
    ),
    one('mean should throw an error if called with invalid type of arguments (strings)', (L) =>
      f(L, 'mean')(['a', 'b'])
    ),
    one('mean should throw an error if called with invalid type of arguments (unit, number)', (L) =>
      f(L, 'mean')([L.unit('5cm'), 3])
    ),
    one('mean should throw an error if called with invalid type of arguments (nested)', (L) =>
      f(L, 'mean')([[2, 4, 6], 4])
    ),
    one('mean should throw an error when called multiple arrays or matrices', (L) =>
      f(L, 'mean')([1, 2], [3, 4])
    ),
    one('mean should throw an error when called multiple arrays or matrices (matrix)', (L) =>
      f(L, 'mean')(L.matrix([1, 2]), L.matrix([3, 4]))
    ),
    one('mean along a dimension', (L) => [
      f(L, 'mean')(M23, 0),
      f(L, 'mean')(M23, 1),
      f(L, 'mean')(L.matrix(M23), 0),
      f(L, 'mean')(M23, L.bignumber(1)),
    ]),
    one('median should return the median of bigints as a bigint', (L) => [
      f(L, 'median')(1n, 3n, 5n, 2n),
      f(L, 'median')([1n, 3n, 5n, 2n, 7n]),
      f(L, 'median')(2n, 4n),
      f(L, 'median')(2n, 5n),
      f(L, 'median')(2n),
    ]),
    one('median should throw an error if called with an empty array', (L) => f(L, 'median')([])),
    one('median of no arguments', (L) => f(L, 'median')()),
    one('median should throw an error if called with not yet supported argument dim', (L) =>
      f(L, 'median')([1, 2, 3], 0)
    ),
    one(
      'median should throw an error if called with not yet supported argument dim (matrix)',
      (L) => f(L, 'median')(L.matrix(M23), 1)
    ),
    one('median of fractions, BigNumbers and units', (L) => [
      f(L, 'median')([L.fraction(1, 3), L.fraction(1, 2)]),
      f(L, 'median')(L.bignumber(1), L.bignumber(4), L.bignumber(2), L.bignumber(3)),
      f(L, 'median')([L.unit('5mm'), L.unit('15mm'), L.unit('10mm')]),
      f(L, 'median')(['1', '3', '2']),
      f(L, 'median')([true, false, true]),
    ]),
    one('mode should throw appropriate error if no parameters are assigned', (L) => f(L, 'mode')()),
    one('mode of an empty array', (L) => f(L, 'mode')([])),
    one('mode of an array containing NaN', (L) => f(L, 'mode')([1, NaN, 2])),
    one('mode of values', (L) => [
      f(L, 'mode')(1, 2, 2, 3, 3),
      f(L, 'mode')([1, 2.7, 3.2, 4, 2.7]),
      f(L, 'mode')(['boston', 'delhi', 'cape town', 'delhi']),
      f(L, 'mode')(L.matrix([13, 24, 35, 46, 13])),
    ]),
    one('prod should throw an error if called with invalid type of arguments (Date)', (L) =>
      f(L, 'prod')(new Date(0), 2)
    ),
    one('prod should throw an error if called with invalid type of arguments (strings)', (L) =>
      f(L, 'prod')(['a', 'b'])
    ),
    one(
      'prod should throw an error if called with invalid type of arguments (matrix, array)',
      (L) =>
        f(L, 'prod')(
          [
            [2, 5],
            [4, 3],
          ],
          [1, 2]
        )
    ),
    one('prod should throw an error if called with not yet supported argument dim', (L) =>
      f(L, 'prod')(
        [
          [2, 5],
          [4, 3],
        ],
        1
      )
    ),
    one('prod should throw an error if called with not yet supported argument dim (matrix)', (L) =>
      f(L, 'prod')(L.matrix(M23), L.bignumber(0))
    ),
    one('prod of an empty array', (L) => f(L, 'prod')([])),
    one('prod of no arguments', (L) => f(L, 'prod')()),
    one('prod of strings', (L) => [f(L, 'prod')('2', '3'), f(L, 'prod')(['2', '3', '4'])]),
    one(
      'quantileSeq should return the quantileSeq from a multidimensional array in the specified dimension',
      (L) => [
        f(L, 'quantileSeq')(DATA, 0.25, false, 1),
        f(L, 'quantileSeq')(DATA, 0.25, 1),
        f(L, 'quantileSeq')(DATA, [0.25, 0.5], 1),
        f(L, 'quantileSeq')(DATA, [0.25, 0.5], false, 0),
        f(L, 'quantileSeq')(DATA, L.bignumber(0.25), 1),
        f(L, 'quantileSeq')(DATA, [L.bignumber(0.25), L.bignumber(0.75)], 1),
        f(L, 'quantileSeq')(L.matrix(DATA), 0.5, 0),
        f(L, 'quantileSeq')(L.matrix(DATA), 0.5, true, 1),
        f(L, 'quantileSeq')(DATA, 3, 1),
      ]
    ),
    one(
      'quantileSeq should return the quantileSeq from a multidimensional array in the specified dimension in the parser',
      (L) => [
        f(
          L,
          'evaluate'
        )('quantileSeq([[3.7, 2.7, 3.3, 1.3, 2.2, 3.1], [3.8, 2.5, 3.2, 1.2, 3.2, 4.1]], 0.25, 2)'),
        f(
          L,
          'evaluate'
        )(
          'quantileSeq([[3.7, 2.7, 3.3, 1.3, 2.2, 3.1], [3.8, 2.5, 3.2, 1.2, 3.2, 4.1]], [0.25, 0.5], 1)'
        ),
        f(
          L,
          'evaluate'
        )(
          'quantileSeq([[3.7, 2.7, 3.3, 1.3, 2.2, 3.1], [3.8, 2.5, 3.2, 1.2, 3.2, 4.1]], 0.25, false, 2)'
        ),
      ]
    ),
    one('quantileSeq of a sequence', (L) => [
      f(L, 'quantileSeq')([3.7, 2.7, 3.3, 1.3, 2.2, 3.1], 0.25),
      f(L, 'quantileSeq')([3.7, 2.7, 3.3, 1.3, 2.2, 3.1], [0.25, 0.75]),
      f(L, 'quantileSeq')([1.3, 2.2, 2.7, 3.1, 3.3, 3.7], 0.25, true),
      f(L, 'quantileSeq')([3.7, 2.7, 3.3, 1.3, 2.2, 3.1], 3),
      f(L, 'quantileSeq')(
        [L.bignumber(3.7), L.bignumber(2.7), L.bignumber(3.3)],
        L.bignumber(0.25)
      ),
      f(L, 'quantileSeq')([L.unit('5mm'), L.unit('15mm'), L.unit('10mm')], 0.5),
    ]),
    one('quantileSeq with a probability out of range', (L) => f(L, 'quantileSeq')([1, 2, 3], -0.5)),
    one('quantileSeq with a non-integer N', (L) => f(L, 'quantileSeq')([1, 2, 3], 1.5)),
    one('quantileSeq of an empty sequence', (L) => f(L, 'quantileSeq')([], 0.5)),
    one('sum should return zero if called with an empty array', (L) => [
      f(L, 'sum')([]),
      f(L, 'sum')(L.matrix([])),
    ]),
    one('sum of no arguments', (L) => f(L, 'sum')()),
    one('sum should throw an error if called with invalid type of arguments (Date)', (L) =>
      f(L, 'sum')(new Date(0), 2)
    ),
    one('sum should throw an error if called with invalid type of arguments (strings)', (L) =>
      f(L, 'sum')(['a', 'b'])
    ),
    one('sum should throw an error if called with invalid type of arguments (one string)', (L) =>
      f(L, 'sum')('a')
    ),
    one('sum should throw an error if called with invalid type of arguments (matrix, array)', (L) =>
      f(L, 'sum')(
        [
          [2, 5],
          [4, 3],
        ],
        [1, 2]
      )
    ),
    one('sum should throw an error if called with invalid type of arguments (unit, number)', (L) =>
      f(L, 'sum')([L.unit('5cm'), 3])
    ),
    one('sum of strings', (L) => [
      f(L, 'sum')('2', '3'),
      f(L, 'sum')(['2', '3', '4']),
      f(L, 'sum')('2'),
    ]),
    one('sum along a dimension', (L) => [
      f(L, 'sum')(M23, 0),
      f(L, 'sum')(M23, 1),
      f(L, 'sum')(L.matrix(M23), 1),
      f(L, 'sum')(L.sparse(M23), 0),
    ]),
  ];
  for (const name of ['max', 'min']) {
    cases.push(
      one(`${name} should return the max of strings by their numerical value`, (L) => [
        f(L, name)('10', '3', '4', '2'),
        f(L, name)(['10', '3', '4', '2']),
        f(L, name)('10'),
        f(L, name)(['10', 3]),
      ])
    );
    cases.push(one(`${name} of strings that are not numeric`, (L) => f(L, name)('a', 'b')));
    cases.push(
      one(`${name} along a dimension`, (L) => [
        f(L, name)(M23, 0),
        f(L, name)(M23, 1),
        f(L, name)(L.matrix(M23), 0),
        f(L, name)(M23, L.bignumber(1)),
      ])
    );
    cases.push(one(`${name} along a dimension out of range`, (L) => f(L, name)(M23, 2)));
    cases.push(
      one(`${name} of a list with a NaN`, (L) => [f(L, name)([1, NaN, 3]), f(L, name)(NaN, 1)])
    );
    cases.push(
      one(`${name} of complex numbers`, (L) => f(L, name)([L.complex(1, 2), L.complex(3, 4)]))
    );
    cases.push(
      one(`${name} of units`, (L) => f(L, name)([L.unit('5cm'), L.unit('2inch'), L.unit('1m')]))
    );
  }
  for (const name of ['std', 'variance']) {
    cases.push(
      one(`${name} should not compute the value of quantities with incompatible units`, (L) =>
        f(L, name)([L.unit('5cm'), L.unit('10kg')])
      ),
      one(`${name} of quantities with compatible units`, (L) =>
        f(L, name)([L.unit('5mm'), L.unit('10mm'), L.unit('15mm')])
      ),
      one(`${name} should return NaN if any of the inputs contains NaN`, (L) => [
        f(L, name)([NaN]),
        f(L, name)([1, NaN, 3]),
        f(L, name)(1, NaN),
        f(L, name)([NaN, NaN]),
        f(L, name)([1, NaN, 3], 'uncorrected'),
        f(L, name)(L.matrix([1, NaN])),
      ]),
      one(`${name} should return the value along a dimension on a matrix`, (L) => [
        f(L, name)(
          [
            [2, 4, 6],
            [1, 3, 5],
          ],
          0
        ),
        f(L, name)(
          [
            [2, 4, 6],
            [1, 3, 5],
          ],
          1
        ),
        f(L, name)(
          L.matrix([
            [2, 4, 6],
            [1, 3, 5],
          ]),
          0
        ),
        f(L, name)(
          L.matrix([
            [2, 4, 6],
            [1, 3, 5],
          ]),
          1,
          'uncorrected'
        ),
        f(L, name)(
          [
            [2, 4, 6],
            [1, 3, 5],
          ],
          L.bignumber(1),
          'biased'
        ),
        f(L, name)(L.sparse(M23), 0),
      ]),
      one(`${name} should throw an error if called with invalid type of arguments (Date)`, (L) =>
        f(L, name)(new Date(0), 2)
      ),
      one(`${name} should throw an error if called with invalid type of arguments (strings)`, (L) =>
        f(L, name)(['a', 'b'])
      ),
      one(
        `${name} should throw an error if called with invalid type of arguments (unit, number)`,
        (L) => f(L, name)([L.unit('5cm'), 3])
      ),
      one(`${name} should throw an error if called with invalid type of arguments (nested)`, (L) =>
        f(L, name)([[2, 4, 6], 4])
      ),
      one(`${name} should throw an error in case of unknown type of normalization`, (L) =>
        f(L, name)([2, 8], 'foo')
      ),
      one(`${name} should throw an error in case of unknown type of normalization (dim)`, (L) =>
        f(L, name)(M23, 0, 'foo')
      ),
      one(`${name} should throw an error in case the dimension exceeds the matrix dimension`, (L) =>
        f(L, name)(M23, 2)
      ),
      one(
        `${name} should throw an error in case the dimension exceeds the matrix dimension (-1)`,
        (L) => f(L, name)(M23, -1)
      ),
      one(
        `${name} should throw an error in case the dimension exceeds the matrix dimension (matrix)`,
        (L) => f(L, name)(L.matrix(M23), 2, 'uncorrected')
      ),
      one(`${name} of an empty array`, (L) => f(L, name)([])),
      one(`${name} of no arguments`, (L) => f(L, name)()),
      one(`${name} with each normalization`, (L) => [
        f(L, name)([2, 4, 6, 8]),
        f(L, name)([2, 4, 6, 8], 'unbiased'),
        f(L, name)([2, 4, 6, 8], 'uncorrected'),
        f(L, name)([2, 4, 6, 8], 'biased'),
        f(L, name)(2, 4, 6, 8),
        f(L, name)([L.bignumber(2), L.bignumber(4), L.bignumber(8)], 'biased'),
        f(L, name)([L.fraction(1, 2), L.fraction(3, 2)], 'uncorrected'),
        f(L, name)([L.complex(1, 2), L.complex(3, -1)]),
        f(L, name)(['2', '4', '9']),
        f(L, name)([5]),
        f(L, name)([L.bignumber(5)]),
      ])
    );
  }
  return cases;
}

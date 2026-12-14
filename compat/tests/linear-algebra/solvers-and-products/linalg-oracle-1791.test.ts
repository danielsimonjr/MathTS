/**
 * #1791 and #1843 (rows 2 to 5) — the linear algebra of the compat instance against the real
 * mathjs 15.3.0: the direct functions, the arguments, the named exports, the classes of a result, the inputs of the mathjs unit tests, and the rows of #1843. The rendering, the fixtures and the case lists are in
 * `helpers/linalg-oracle-1791.ts`; the iterative functions and the instance config have
 * their own files, so that each file stays within the time of one test worker.
 */
import { describe, expect, it } from 'vitest';
import * as mathjsNamed from 'mathjs';
import * as compatNamed from '../../../src/index.js';
import {
  ALL_NAMES,
  argumentCases,
  asLib,
  build,
  compat,
  directCases,
  expectParity,
  fixtures,
  flag,
  oracle,
  rightHandSide,
  sweep,
  TWO_BY_TWO,
  useSeededRandom,
  vectorCases,
  type Case,
  type Lib,
} from '../../helpers/linalg-oracle-1791.js';

useSeededRandom();

// ---------------------------------------------------------------------------------------
// The sweep
// ---------------------------------------------------------------------------------------

describe('linear algebra equals mathjs 15.3.0 (#1791)', () => {
  it('decompositions, solvers, det, inv, products and powers on sizes 1 to 6', () => {
    expectParity(directCases());
  }, 240_000);

  it('cross, dot, kron, rotate and rotationMatrix on vectors', () => {
    expectParity(vectorCases());
  });

  it('a wrong count or type of arguments gives the mathjs error', () => {
    expectParity(argumentCases());
  });

  it('the named exports are the same functions under the default config', () => {
    // Sizes 1 and 2: the named exports are the functions of the instance, swept above.
    const small = fixtures.filter((fixture) => fixture.size <= 2 && fixture.kind !== 'frac');
    const cases: Case[] = [];
    for (const fixture of small) {
      const a = build(fixture, 'arr');
      const d = build(fixture, 'dense');
      const rhs = rightHandSide(fixture);
      for (const fn of [
        'qr',
        'lup',
        'det',
        'inv',
        'pinv',
        'eigs',
        'schur',
        'sqrtm',
        'expm',
        'trace',
        'transpose',
        'ctranspose',
        'norm',
      ]) {
        cases.push({ fn, label: `${fixture.label}/arr`, args: (m) => [a(m)] });
        cases.push({ fn, label: `${fixture.label}/dense`, args: (m) => [d(m)] });
      }
      for (const fn of ['multiply', 'divide', 'kron', 'lyap']) {
        cases.push({ fn, label: fixture.label, args: (m) => [a(m), d(m)] });
      }
      cases.push({ fn: 'sylvester', label: fixture.label, args: (m) => [a(m), a(m), d(m)] });
      cases.push({ fn: 'pow', label: fixture.label, args: (m) => [a(m), -2] });
      for (const fn of ['lusolve', 'lsolve', 'usolve', 'lsolveAll', 'usolveAll']) {
        cases.push({ fn, label: fixture.label, args: (m) => [d(m), rhs(m)] });
      }
    }
    cases.push(...vectorCases().slice(0, 60), ...argumentCases());
    expectParity(cases, asLib(mathjsNamed), asLib(compatNamed));
  }, 240_000);

  it('every function is the typed function of mathjs: signatures, own properties, name', () => {
    const describeFunction = (lib: Lib, name: string): string => {
      const fn = lib[name];
      const signatures = Reflect.get(fn, 'signatures') as Record<string, unknown> | undefined;
      return [
        `name=${fn.name}`,
        `own=${Object.getOwnPropertyNames(fn)
          .filter((key) => key !== 'prototype' && key !== 'length')
          .sort()
          .join(',')}`,
        `signatures=${Object.keys(signatures ?? {}).join(' | ')}`,
      ].join('\n');
    };
    for (const [o, c] of [
      [oracle, compat],
      [asLib(mathjsNamed), asLib(compatNamed)],
    ]) {
      for (const name of ALL_NAMES) {
        expect(describeFunction(c, name), name).toBe(describeFunction(o, name));
      }
    }
    sweep.comparisons += 2 * ALL_NAMES.length;
  });

  it('a result is a matrix of the class of the instance, and a BigNumber of its class', () => {
    const big = compat.bignumber(2);
    const dense = compat.matrix([
      [big, 1],
      [1, big],
    ]);
    const sparse = compat.sparse([
      [4, 1],
      [1, 3],
    ]);
    const densePrototype: unknown = Object.getPrototypeOf(compat.matrix([1]));
    const sparsePrototype: unknown = Object.getPrototypeOf(compat.sparse([[1]]));
    const parts = (value: unknown): unknown[] => {
      if (value === null || typeof value !== 'object') return [];
      if (flag(value, 'isMatrix')) return [value];
      if (Array.isArray(value)) return value.flatMap(parts);
      if (Object.getPrototypeOf(value) !== Object.prototype) return [];
      return Object.values(value).flatMap(parts);
    };
    // mathjs 15.3.0 rejects `expm` of this BigNumber matrix (an implicit conversion of a
    // number with more than 15 digits), so it is in the sparse list only.
    for (const fn of ['inv', 'lup', 'qr', 'eigs', 'transpose', 'pinv', 'schur']) {
      const matrices = parts(compat[fn](dense));
      expect(matrices.length, fn).toBeGreaterThan(0);
      for (const matrix of matrices) {
        expect(Object.getPrototypeOf(matrix), fn).toBe(densePrototype);
        const first = (matrix as { toArray(): unknown[] }).toArray().flat()[0];
        if (first !== null && typeof first === 'object' && flag(first, 'isBigNumber')) {
          expect(first.constructor, fn).toBe((big as object).constructor);
        }
      }
    }
    for (const fn of ['inv', 'lup', 'transpose', 'expm']) {
      for (const matrix of parts(compat[fn](sparse))) {
        expect(Object.getPrototypeOf(matrix), fn).toBe(sparsePrototype);
      }
    }
    expect(Object.getPrototypeOf(compat.multiply(sparse, sparse))).toBe(sparsePrototype);
  });
});

// ---------------------------------------------------------------------------------------
// The inputs of the mathjs 15.3.0 unit tests that #1791 lists
// ---------------------------------------------------------------------------------------

describe('the inputs of the mathjs unit tests of #1791', () => {
  const evaluated =
    (expression: string): ((m: Lib) => unknown) =>
    (m) =>
      m.evaluate(expression);

  it('qr.test.js', () => {
    const complexWide = `[
      [-0.3264527816002377 + 2.493709974375747i, 27.144413452851555 - 95.38310595714056i, 24.851291758133694 - 31.358002980198492i, 17.60452153083572 - 58.02180107190187i, 29.062500250928192 - 57.24316264710557i, 5.699170296748263 - 65.11241969628546i, 19.819861372592023 + 25.900390198129045i, 16.557353232092076 - 37.25486567332457i],
      [8.548264534732331 - 47.59913064936665i, 14.40138539657334 - 90.80495969865513i, 29.343082104326758 - 15.039062252958018i, 27.20916452240602 + 25.774841219390325i, 19.38506691927698 - 95.11167912062224i, 29.17634152715012 - 95.07970712229994i, 2.1987345350210092 - 9.041770826482406i, 2.806832236244097 + 2.0385477771778966i], [24.20532702537307 + 12.879358968749457i, 25.839682426729887 - 18.102222530229938i, 29.093489513094948 - 9.581972254775465i, 12.65038940459419 - 55.38946414968438i, -0.7049513892161683 - 23.70085292748422i, 7.910814607291806 + 24.701861346839564i, 2.4219941297871004 + 28.36329723916822i, 16.535587534250833 - 38.86239252709116i],
      [25.78464278752434 - 59.91370905634549i, 29.424608924558413 - 19.120899022196383i, 25.6548685301034 + 6.075863297676378i, 3.693006642780766 - 63.363384338945906i, 15.716418860938354 - 73.40923022486281i, 28.9161836809681 - 58.38357844908446i, 10.13807260697836 - 3.5085542186585883i, 16.925761654754282 - 37.905623267161424i]
    ]`;
    expectParity([
      {
        fn: 'qr',
        label: 'Prevent regression for complex matricies: #1669',
        args: (m) => [evaluated('[\n[0, 1],\n[i, 0]\n]')(m)],
      },
      {
        fn: 'qr',
        label: 'Prevent regression: #1669',
        args: (m) => [evaluated('[\n[0, 1],\n[1, 0]\n]')(m)],
      },
      {
        fn: 'qr',
        label: 'm x n, n > m, complex numbers, dense format',
        args: (m) => [evaluated(complexWide)(m)],
      },
      {
        fn: 'qr',
        label: 'n x n, dense format',
        args: (m) => [
          m.matrix(
            [
              [15, 42],
              [20, 81],
            ],
            'dense'
          ),
        ],
      },
      {
        fn: 'qr',
        label: 'n x n, dense format (complex 3 x 2)',
        args: (m) => [
          m.matrix([
            [m.complex(24, 3), m.complex(10)],
            [m.complex(12, 53), m.complex(1.46, 10.6)],
            [m.complex(0.345345, 234), m.complex(1)],
          ]),
        ],
      },
      {
        fn: 'qr',
        label: 'a helpfull error for sparse matricies',
        args: (m) => [
          m.matrix(
            [
              [15, 42],
              [20, 81],
            ],
            'sparse'
          ),
        ],
      },
    ]);
    // The upstream tests read the internal implementation off the function.
    expect(typeof Reflect.get(compat.qr, '_denseQRimpl')).toBe('function');
    expect(typeof Reflect.get(oracle.qr, '_denseQRimpl')).toBe('function');
  });

  it('det.test.js', () => {
    const matrices: unknown[] = [
      [5],
      [
        [1, 2],
        [3, 4],
      ],
      [
        [-2, 2, 3],
        [-1, 1, 3],
        [2, 0, -1],
      ],
      [
        [1, 4, 7],
        [3, 0, 5],
        [-1, 9, 11],
      ],
      [
        [1, 7, 4, 3, 7],
        [0, 7, 0, 3, 7],
        [0, 7, 4, 3, 0],
        [1, 7, 5, 9, 7],
        [2, 7, 4, 3, 7],
      ],
      [
        [0, 7, 0, 3, 7],
        [1, 7, 4, 3, 7],
        [0, 7, 4, 3, 0],
        [1, 7, 5, 9, 7],
        [2, 7, 4, 3, 7],
      ],
      [
        [6.123234262925839e-17, -1, 1],
        [-0.8660253882408142, 0.5, 1],
        [-0.6495190262794495, -0.3749999701976776, 1],
      ],
      [],
      [[]],
      [[], []],
    ];
    const cases: Case[] = [];
    matrices.forEach((data, i) => {
      cases.push({ fn: 'det', label: `NxN #${i}/arr`, args: () => [data] });
      cases.push({ fn: 'det', label: `NxN #${i}/matrix`, args: (m) => [m.matrix(data)] });
    });
    cases.push({ fn: 'det', label: 'diag', args: (m) => [m.diag([4, -5, 6])] });
    expectParity(cases);
  });

  it('eigs.test.js', () => {
    const fiveByFive = (m: Lib): unknown => {
      const zeros = m.zeros([5, 5]) as number[][];
      zeros[4][3] = zeros[3][4] = zeros[3][2] = zeros[2][4] = 1;
      return zeros;
    };
    const hermitian = (m: Lib): unknown => {
      const A = [
        [1, 2, 3],
        [2, 4, 0],
        [3, 0, 1],
      ];
      const rotated = m.multiply(m.exp(m.multiply(m.complex(0, 1), -0.1)), A);
      return m.divide(m.add(rotated, m.transpose(rotated)), 2);
    };
    const difficult = [
      [2, 0, 0],
      [-1, -1, 9],
      [0, -1, 5],
    ];
    const H = [
      [-4.78, -1.0, -2.59, -3.26, 4.24, 4.14],
      [-1.0, -2.45, -0.92, -2.33, -4.68, 4.27],
      [-2.59, -0.92, -2.45, 4.17, -3.33, 3.05],
      [-3.26, -2.33, 4.17, 2.51, 1.67, 2.24],
      [4.24, -4.68, -3.33, 1.67, 2.8, 2.73],
      [4.14, 4.27, 3.05, 2.24, 2.73, -4.47],
    ];
    const one = (m: Lib): unknown => m.bignumber(1);
    const zero = (m: Lib): unknown => m.bignumber(0);
    expectParity([
      { fn: 'eigs', label: 'accepts a precision argument', args: () => [difficult, 1e-14] },
      {
        fn: 'eigs',
        label: 'accepts a precision argument (matrix)',
        args: (m) => [m.matrix(difficult), 1e-14],
      },
      {
        fn: 'eigs',
        label: 'accepts a precision argument (options)',
        args: () => [difficult, { precision: 1e-14, eigenvectors: false }],
      },
      { fn: 'eigs', label: '5x5 matrix', args: (m) => [fiveByFive(m)] },
      { fn: 'eigs', label: 'complex matrix eigenvector check', args: (m) => [hermitian(m)] },
      {
        fn: 'eigs',
        label: 'bigNumber identity',
        args: (m) => [
          [
            [one(m), zero(m)],
            [zero(m), one(m)],
          ],
        ],
      },
      {
        fn: 'eigs',
        label: 'bigNumber ones',
        args: (m) => [
          [
            [one(m), one(m)],
            [one(m), one(m)],
          ],
        ],
      },
      { fn: 'eigs', label: 'bigNumber 6x6', args: (m) => [m.bignumber(H)] },
      {
        fn: 'eigs',
        label: 'bigNumber 6x6, no eigenvectors',
        args: (m) => [m.bignumber(H), { eigenvectors: false }],
      },
      {
        fn: 'eigs',
        label: 'BigNumber precision',
        args: (m) => [
          m.bignumber([
            [0, 1],
            [1, 0],
          ]),
        ],
      },
      {
        fn: 'eigs',
        label: '2x2 defective #2879',
        args: () => [
          [
            [2.0, 1.0],
            [0.0, 2.0],
          ],
        ],
      },
      {
        fn: 'eigs',
        label: '2x2 defective',
        args: () => [
          [
            [-2, 1],
            [-1, 0],
          ],
        ],
      },
      {
        fn: 'eigs',
        label: '3x3 defective',
        args: () => [
          [
            [2, -5, 0],
            [0, 2, 0],
            [-1, 4, 1],
          ],
        ],
      },
      {
        fn: 'eigs',
        label: 'fractions',
        args: (m) => {
          const half = m.fraction('1/2');
          return [
            [
              [half, half, half],
              [half, half, half],
              [half, half, half],
            ],
          ];
        },
      },
    ]);
    // The removed property throws when it is read, as in mathjs.
    const reads = (lib: Lib): string => {
      try {
        return String(Reflect.get(lib.eigs([[1]]) as object, 'vectors'));
      } catch (err) {
        return err instanceof Error ? err.message : String(err);
      }
    };
    expect(reads(compat)).toBe(reads(oracle));
  });

  it('expm.test.js, pinv.test.js and solveODE.test.js', () => {
    const complexSquare = `[
      [0.4032 + 0.0876i,   0.1678 + 0.0390i,   0.5425 + 0.5118i],
      [0.3174 + 0.3352i,   0.9784 + 0.4514i,  -0.4416 - 1.3188i],
      [0.4008 - 0.0504i,   0.0979 - 0.2558i,   0.2983 + 0.7800i]
    ]`;
    expectParity([
      { fn: 'expm', label: 'only accepts a square matrix: 5', args: () => [5] },
      { fn: 'expm', label: 'only accepts a square matrix: [1, 2]', args: () => [[1, 2]] },
      { fn: 'expm', label: 'only accepts a square matrix: [[1, 2]]', args: () => [[[1, 2]]] },
      {
        fn: 'expm',
        label: 'only accepts a square matrix: 2x3',
        args: () => [
          [
            [1, 2, 3],
            [4, 5, 6],
          ],
        ],
      },
      { fn: 'pinv', label: 'complex matrices', args: (m) => [evaluated(complexSquare)(m)] },
      { fn: 'pinv', label: 'no argument', args: () => [] },
      { fn: 'pinv', label: 'two arguments', args: () => [[], []] },
      {
        fn: 'solveODE',
        label: 'should respect maxStep',
        args: (m) => [
          (t: unknown, y: unknown) => m.subtract(y, t),
          [0, 4],
          [1.5, 2],
          { maxStep: 0.4 },
        ],
      },
    ]);
  });
});

// ---------------------------------------------------------------------------------------
// #1843, rows 2 to 5
// ---------------------------------------------------------------------------------------

describe('#1843: divide, lusolve, sqrtm and pow of a singular matrix', () => {
  const SINGULAR = [
    [1, 2],
    [2, 4],
  ];
  const NILPOTENT = [
    [0, 1],
    [0, 0],
  ];
  const cases: Case[] = [
    // Row 2: `divide(A, S)` with a singular `S` throws in mathjs.
    { fn: 'divide', label: 'array / singular array', args: () => [TWO_BY_TWO, SINGULAR] },
    {
      fn: 'divide',
      label: 'matrix / singular matrix',
      args: (m) => [m.matrix(TWO_BY_TWO), m.matrix(SINGULAR)],
    },
    { fn: 'divide', label: 'number / singular array', args: () => [1, SINGULAR] },
    {
      fn: 'divide',
      label: 'sparse / singular sparse',
      args: (m) => [m.sparse(TWO_BY_TWO), m.sparse(SINGULAR)],
    },
    {
      fn: 'divide',
      label: 'array / singular 3x3',
      args: () => [
        [
          [1, 2, 3],
          [4, 5, 6],
          [7, 8, 10],
        ],
        [
          [1, 2, 3],
          [4, 5, 6],
          [7, 8, 9],
        ],
      ],
    },
    // Row 3: `lusolve` on a singular system returns a value in mathjs.
    { fn: 'lusolve', label: 'singular array, array', args: () => [SINGULAR, [1, 2]] },
    {
      fn: 'lusolve',
      label: 'singular matrix, column',
      args: (m) => [m.matrix(SINGULAR), m.matrix([[1], [2]])],
    },
    { fn: 'lusolve', label: 'singular sparse', args: (m) => [m.sparse(SINGULAR), [1, 2]] },
    { fn: 'lusolve', label: 'singular, inconsistent', args: () => [SINGULAR, [1, 3]] },
    {
      fn: 'lusolve',
      label: 'zero matrix',
      args: () => [
        [
          [0, 0],
          [0, 0],
        ],
        [1, 1],
      ],
    },
    {
      fn: 'lusolve',
      label: 'singular 3x3',
      args: () => [
        [
          [1, 2, 3],
          [4, 5, 6],
          [7, 8, 9],
        ],
        [1, 2, 3],
      ],
    },
    // Row 4: `sqrtm` of a nilpotent matrix has the mathjs message.
    { fn: 'sqrtm', label: 'nilpotent array', args: () => [NILPOTENT] },
    { fn: 'sqrtm', label: 'nilpotent matrix', args: (m) => [m.matrix(NILPOTENT)] },
    {
      fn: 'sqrtm',
      label: 'nilpotent 3x3',
      args: () => [
        [
          [0, 1, 2],
          [0, 0, 3],
          [0, 0, 0],
        ],
      ],
    },
    // Row 5: `pow(M, -1)` of a singular matrix is a TypeError with no own property.
    { fn: 'pow', label: 'singular array ^ -1', args: () => [SINGULAR, -1] },
    { fn: 'pow', label: 'singular matrix ^ -1', args: (m) => [m.matrix(SINGULAR), -1] },
    { fn: 'pow', label: 'singular array ^ -3', args: () => [SINGULAR, -3] },
    { fn: 'pow', label: 'singular array ^ BigNumber -1', args: (m) => [SINGULAR, m.bignumber(-1)] },
    { fn: 'pow', label: 'nilpotent array ^ -1', args: () => [NILPOTENT, -1] },
  ];

  it('on a create(all) instance', () => {
    expectParity(cases);
  });

  it('on the named exports', () => {
    expectParity(cases, asLib(mathjsNamed), asLib(compatNamed));
  });

  it('inside an expression', () => {
    expectParity(
      [
        '[1, 2; 3, 4] / [1, 2; 2, 4]',
        'lusolve([1, 2; 2, 4], [1; 2])',
        'sqrtm([0, 1; 0, 0])',
        '[1, 2; 2, 4] ^ -1',
        'inv([1, 2; 2, 4])',
        'det([1, 2; 3, 4])',
        '[1, 2; 3, 4] * [5; 6]',
      ].map((expression) => ({
        fn: 'evaluate',
        label: expression,
        args: () => [expression],
      }))
    );
  });

  it('the thrown TypeError of pow has no cause', () => {
    const thrown = (lib: Lib): unknown => {
      try {
        lib.pow(SINGULAR, -1);
      } catch (err) {
        return err;
      }
      return undefined;
    };
    // The own properties that the engine gives every error (`stack` on V8; `line`, `column`
    // and `sourceURL` on JavaScriptCore) are those of the mathjs error of the same engine.
    const expected = Object.getOwnPropertyNames(thrown(oracle)).sort();
    expect(expected).not.toContain('cause');
    for (const lib of [compat, oracle, asLib(compatNamed), asLib(mathjsNamed)]) {
      const caught = thrown(lib);
      expect(caught).toBeInstanceOf(TypeError);
      expect(Object.getOwnPropertyNames(caught).sort()).toEqual(expected);
      expect((caught as Error).cause).toBeUndefined();
    }
  });
});

describe('the size of the sweep', () => {
  it('compares more than eight thousand calls with the oracle', () => {
    expect(sweep.comparisons).toBeGreaterThan(8_000);
  });
});

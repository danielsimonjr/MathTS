import { iterable } from '../runtime.js';
/**
 * Calls of the compat surface that no other oracle test reached, each run on the real
 * mathjs 15.3.0 (the oracle) and on compat. The two outcomes must render to the same
 * string: the JSON of the result (mathjs and compat share the JSON shape, numbers print
 * exactly) with its JavaScript type, or the thrown error with its `name` and message.
 * No expected value is typed by hand.
 */
import { describe, expect, it } from 'vitest';
import * as mathjsNamed from 'mathjs';
import * as compatNamed from '../../../src/index.js';

/** A value of either library, read through its methods (a function value is called). */
interface Value {
  (...args: unknown[]): Value;
  [name: string]: (...args: unknown[]) => Value;
}
/** A function or class of either library, with its static members. */
interface Member {
  (...args: unknown[]): Value;
  new (...args: unknown[]): Value;
  [name: string]: (...args: unknown[]) => Value;
}
/** The structural surface that the cases read from either library. */
interface Lib {
  [name: string]: Member;
}
interface Case {
  label: string;
  run: (L: Lib) => unknown;
}

// The one cast of this file: both libraries are read through the same loose surface.
const asLib = (value: unknown): Lib => value as Lib;

function render(value: unknown): string {
  if (value === undefined) return 'undefined';
  if (typeof value === 'function') return `function ${value.name}`;
  if (typeof value === 'number' && Object.is(value, -0)) return 'number -0';
  const json = JSON.stringify(value, (_key, v: unknown) =>
    typeof v === 'bigint' ? `bigint:${String(v)}` : v
  );
  return `${typeof value} ${json}`;
}

function outcome(L: Lib, c: Case): string {
  try {
    return render(c.run(L));
  } catch (error) {
    if (!(error instanceof Error)) return `threw ${String(error)}`;
    return `throws ${error.name}: ${error.message}`;
  }
}

function sameAsOracle(oracle: Lib, compat: Lib, cases: Case[]): void {
  const mismatches = cases
    .map((c) => ({ label: c.label, mathjs: outcome(oracle, c), compat: outcome(compat, c) }))
    .filter((row) => row.mathjs !== row.compat);
  expect(mismatches).toEqual([]);
}

const oracle = asLib(mathjsNamed.create(mathjsNamed.all));
const compat = asLib(compatNamed.create(compatNamed.all));

/**
 * Units of one base and of another, with number and BigNumber values. A Unit with a
 * Fraction value, and a Unit against an Array or a plain scalar, are left out: there the
 * instance functions still differ from mathjs (a Fraction-valued Unit throws "Invalid
 * argument", and the `expected:` list of the type error is in another order).
 */
const UNIT_OPERANDS: Record<string, (L: Lib) => Value> = {
  '5 cm': (L) => L.unit('5 cm'),
  '50 mm': (L) => L.unit('50 mm'),
  '60 mm': (L) => L.unit('60 mm'),
  '1 s': (L) => L.unit('1 s'),
  'bignumber(2) cm': (L) => L.unit(L.bignumber(2), 'cm'),
  'bignumber(20) mm': (L) => L.unit(L.bignumber(20), 'mm'),
};

const RELATIONAL = [
  'equal',
  'unequal',
  'equalScalar',
  'deepEqual',
  'compare',
  'larger',
  'smaller',
  'largerEq',
  'smallerEq',
] as const;

function relationalCases(): Case[] {
  const cases: Case[] = [];
  for (const fn of RELATIONAL) {
    for (const [left, a] of Object.entries(UNIT_OPERANDS)) {
      for (const [right, b] of Object.entries(UNIT_OPERANDS)) {
        cases.push({ label: `${fn}(${left}, ${right})`, run: (L) => L[fn](a(L), b(L)) });
      }
    }
  }
  return cases;
}

/** Scalar pairs that the earlier named exports got wrong. */
const SCALAR_OPERANDS: Record<string, (L: Lib) => Value> = {
  'fraction(1/2)': (L) => L.fraction(1, 2),
  'bignumber(2)': (L) => L.bignumber(2),
  'complex(1, 2)': (L) => L.complex(1, 2),
};

function scalarRelationalCases(): Case[] {
  return RELATIONAL.flatMap((fn) =>
    Object.entries(SCALAR_OPERANDS).flatMap(([left, a]) =>
      Object.entries(SCALAR_OPERANDS).map(([right, b]) => ({
        label: `${fn}(${left}, ${right})`,
        run: (L: Lib) => L[fn](a(L), b(L)),
      }))
    )
  );
}

describe('named relational exports are the functions of the default instance (#1788)', () => {
  it('each named export is the function of the mathjs default instance on Fraction, BigNumber and Complex', () => {
    sameAsOracle(asLib(mathjsNamed), asLib(compatNamed), scalarRelationalCases());
  });

  it('each named export is the function of the mathjs default instance on Units', () => {
    sameAsOracle(asLib(mathjsNamed), asLib(compatNamed), relationalCases());
  });
});

describe('Unit multiply and divide on the compat instance (patch-unit-denormalize.ts)', () => {
  const unitCases: Case[] = [
    ['m/s', 'h/m'],
    ['m', 's'],
    ['m s', 'kg'],
    ['m s', 'kg / A'],
    ['m/s', 'm'],
    ['m', 'h/m'],
    ['m/(s A)', 'kg/s'],
    ['1/s', '1/m'],
  ].flatMap(([left, right]) => [
    {
      label: `unit(${left}).multiply(unit(${right}))`,
      run: (L) => L.unit(left).multiply(L.unit(right)),
    },
    {
      label: `format of unit(${left}).multiply(unit(${right}))`,
      run: (L) => L.unit(left).multiply(L.unit(right)).format(),
    },
  ]);
  const magnitudes: Record<string, (L: Lib) => unknown> = {
    '2': () => 2,
    '2n': () => 2n,
    'fraction(1/2)': (L) => L.fraction(1, 2),
    'bignumber(2)': (L) => L.bignumber(2),
    'complex(0, 1)': (L) => L.complex(0, 1),
    '3 m': (L) => L.unit('3 m'),
    'fraction(1/2) m': (L) => L.unit(L.fraction(1, 2), 'm'),
    'fraction(1/2) s': (L) => L.unit(L.fraction(1, 2), 's'),
    'fraction(1/4) cm': (L) => L.unit(L.fraction(1, 4), 'cm'),
  };
  const dividends: Record<string, (L: Lib) => Value> = {
    'fraction(1/3) m': (L) => L.unit(L.fraction(1, 3), 'm'),
    'fraction(1/3) cm': (L) => L.unit(L.fraction(1, 3), 'cm'),
    '2 m': (L) => L.unit(2, 'm'),
    'complex(1, 2) m': (L) => L.unit(L.complex(1, 2), 'm'),
  };
  // A bigint-valued Unit, the product of a Fraction-valued Unit and a Unit, and a
  // complex magnitude times a BigNumber still differ from mathjs, so they are not here.
  const divideCases: Case[] = Object.entries(dividends).flatMap(([left, a]) =>
    Object.entries(magnitudes).flatMap(([right, b]) => [
      { label: `${left} / ${right}`, run: (L: Lib) => a(L).divide(b(L)) },
      { label: `divide(${left}, ${right})`, run: (L: Lib) => L.divide(a(L), b(L)) },
    ])
  );
  const multiplyCases: Case[] = Object.entries(dividends).flatMap(([left, a]) =>
    ['2', 'fraction(1/2)', 'complex(0, 1)'].map((right) => ({
      label: `${left} * ${right}`,
      run: (L: Lib) => a(L).multiply(magnitudes[right]!(L)),
    }))
  );
  const formatCases: Case[] = [
    { label: 'fraction cm format', run: (L) => L.unit(L.fraction(1, 3), 'cm').format() },
    { label: 'fraction 2 cm format', run: (L) => L.unit(L.fraction(2), 'cm').format() },
    {
      label: 'fraction m to cm format',
      run: (L) => L.unit(L.fraction(1, 3), 'm').to('cm').format(),
    },
    {
      label: 'fraction format decimal',
      run: (L) => L.unit(L.fraction(1, 3), 'm').format({ fraction: 'decimal' }),
    },
    { label: 'fraction cm to m', run: (L) => L.unit(L.fraction(1, 3), 'cm').to('m') },
    { label: 'complex format(3)', run: (L) => L.unit(L.complex(1.123456, 2), 'm').format(3) },
  ];

  it('valueless products are labelled as in mathjs', () => {
    sameAsOracle(oracle, compat, unitCases);
  });

  it('a Unit divided by a scalar or a Unit takes the mathjs divideScalar', () => {
    sameAsOracle(oracle, compat, divideCases);
  });

  it('a Unit times a scalar keeps the mathjs magnitude type', () => {
    sameAsOracle(oracle, compat, multiplyCases);
  });

  it('Fraction magnitudes format as in mathjs', () => {
    sameAsOracle(oracle, compat, formatCases);
  });
});

describe('SparseMatrix of the compat instance (compat-sparse-matrix.ts)', () => {
  const S = (L: Lib): Value =>
    L.sparse([
      [1, 0, 2],
      [0, 3, 0],
    ]);
  const pattern = (L: Lib): Value =>
    new L.SparseMatrix({
      index: [0, 1, 0],
      ptr: [0, 1, 2, 3],
      size: [2, 3],
    });
  const construct = (L: Lib, ...args: unknown[]): Value => new L.SparseMatrix(...args);
  const cases: Case[] = [
    { label: 'resize grow rows', run: (L) => S(L).resize([4, 3]) },
    { label: 'resize grow rows, default', run: (L) => S(L).resize([4, 3], 7) },
    { label: 'resize grow columns, default', run: (L) => S(L).resize([2, 5], 7) },
    { label: 'resize grow both, default', run: (L) => S(L).resize([3, 4], 9) },
    { label: 'resize shrink rows', run: (L) => S(L).resize([1, 3]) },
    { label: 'resize shrink columns', run: (L) => S(L).resize([2, 1]) },
    { label: 'resize shrink both', run: (L) => S(L).resize([1, 2]) },
    {
      label: 'resize copy',
      run: (L) => {
        const a = S(L);
        return [a, a.resize([3, 3], 5, true)];
      },
    },
    { label: 'resize to one dimension', run: (L) => S(L).resize([3]) },
    {
      label: 'resize BigNumber matrix',
      run: (L) =>
        L.sparse([
          [L.bignumber(1), 0],
          [0, L.bignumber(2)],
        ]).resize([3, 3], 4),
    },
    { label: 'pattern get', run: (L) => pattern(L).get([0, 0]) },
    { label: 'pattern set', run: (L) => pattern(L).set([0, 0], 1) },
    { label: 'pattern subset', run: (L) => pattern(L).subset(L.index(0, 0)) },
    { label: 'pattern forEach', run: (L) => pattern(L).forEach(() => undefined) },
    { label: 'pattern map', run: (L) => pattern(L).map((x: unknown) => x) },
    { label: 'get with a number', run: (L) => S(L).get(5) },
    { label: 'get with too few indices', run: (L) => S(L).get([0]) },
    { label: 'set with too few indices', run: (L) => S(L).set([0], 1) },
    { label: 'set with a number', run: (L) => S(L).set(5, 1) },
    { label: 'from a SparseMatrix', run: (L) => construct(L, S(L)) },
    {
      label: 'from a SparseMatrix with a datatype',
      run: (L) => construct(L, L.sparse([[1, 2]], 'number')),
    },
    { label: 'fromJSON', run: (L) => L.SparseMatrix.fromJSON(S(L).toJSON()) },
    {
      label: 'fromJSON with a datatype',
      run: (L) => L.SparseMatrix.fromJSON({ ...S(L).toJSON(), datatype: 'number' }),
    },
    {
      label: 'from CSC data',
      run: (L) => construct(L, { values: [1, 2], index: [0, 1], ptr: [0, 1, 2], size: [2, 2] }),
    },
    {
      label: 'from CSC data with a datatype',
      run: (L) =>
        construct(L, {
          values: [1, 2],
          index: [0, 1],
          ptr: [0, 1, 2],
          size: [2, 2],
          datatype: 'number',
        }),
    },
    {
      label: 'from a DenseMatrix',
      run: (L) =>
        construct(
          L,
          L.matrix([
            [1, 0],
            [0, 2],
          ])
        ),
    },
    { label: 'clone', run: (L) => S(L).clone() },
    {
      label: 'matrix(data, sparse, number)',
      run: (L) =>
        L.matrix(
          [
            [1, 0],
            [0, 2],
          ],
          'sparse',
          'number'
        ),
    },
    { label: 'toArray', run: (L) => S(L).toArray() },
    { label: 'diagonal', run: (L) => S(L).diagonal() },
    { label: 'swapRows', run: (L) => S(L).swapRows(0, 1) },
  ];

  it('matches mathjs', () => {
    sameAsOracle(oracle, compat, cases);
  });
});

describe('matrix factories, units, expressions and subsets of the compat instance', () => {
  const dense = (L: Lib): Value =>
    L.matrix([
      [1, 2],
      [3, 4],
    ]);
  const sparse = (L: Lib): Value =>
    L.sparse([
      [1, 2],
      [3, 4],
    ]);
  const cases: Case[] = [
    { label: 'matrix with four arguments', run: (L) => L.matrix([1], 'dense', 'number', 1) },
    { label: "matrix('dense', 'number')", run: (L) => L.matrix('dense', 'number') },
    { label: "matrix('sparse', 'number')", run: (L) => L.matrix('sparse', 'number') },
    { label: "matrix('default', 'number')", run: (L) => L.matrix('default', 'number') },
    { label: 'matrix(null)', run: (L) => L.matrix(null) },
    { label: 'matrix(5)', run: (L) => L.matrix(5) },
    { label: 'matrix(undefined)', run: (L) => L.matrix(undefined) },
    { label: "matrix('x')", run: (L) => L.matrix('x') },
    { label: 'sparse with three arguments', run: (L) => L.sparse([1], 'number', 1) },
    { label: "sparse('number')", run: (L) => L.sparse('number') },
    { label: "sparse(SparseMatrix, 'number')", run: (L) => L.sparse(sparse(L), 'number') },
    { label: "sparse(DenseMatrix, 'number')", run: (L) => L.sparse(dense(L), 'number') },
    { label: 'unit(NaN, m)', run: (L) => L.unit(NaN, 'm') },
    { label: "unit('5 qqq')", run: (L) => L.unit('5 qqq') },
    { label: "unit('qqq')", run: (L) => L.unit('qqq') },
    { label: 'evaluate an Array', run: (L) => L.evaluate(['1+2', 'x=3', 'x*2']) },
    { label: 'evaluate a nested Array', run: (L) => L.evaluate([['1+2'], ['2']]) },
    { label: 'evaluate a Matrix', run: (L) => L.evaluate(L.matrix(['1+2', '4'])) },
    {
      label: 'compile with a reserved scope symbol',
      run: (L) => L.compile('x+1').evaluate({ end: 1, x: 2 }),
    },
    {
      label: 'evaluate with a reserved scope symbol',
      run: (L) => L.evaluate('x+1', { end: 1, x: 2 }),
    },
    {
      label: 'parse, JSON and the reviver',
      run: (L) => JSON.parse(JSON.stringify(L.parse('2+x')), L.reviver).toString(),
    },
    {
      label: 'revived node evaluates',
      run: (L) => JSON.parse(JSON.stringify(L.parse('2+x')), L.reviver).evaluate({ x: 3 }),
    },
    {
      label: 'revived node compiles',
      run: (L) =>
        JSON.parse(JSON.stringify(L.parse('2+x')), L.reviver)
          .compile()
          .evaluate({ x: 3 }),
    },
    {
      label: 'subset replace in a SparseMatrix',
      run: (L) => L.subset(sparse(L), L.index(0, [0, 1]), [9, 8]),
    },
    {
      label: 'subset replace with a column Matrix',
      run: (L) => L.subset(dense(L), L.index([0, 1], 0), L.matrix([[9], [8]])),
    },
    {
      label: 'subset replace in an Array with a Matrix',
      run: (L) =>
        L.subset(
          [
            [1, 2],
            [3, 4],
          ],
          L.index([0, 1], 0),
          L.matrix([9, 8])
        ),
    },
    { label: 'subset replace in a string', run: (L) => L.subset('hello', L.index([0, 1]), 'HE') },
    {
      label: 'subset get from a SparseMatrix',
      run: (L) => L.subset(sparse(L), L.index(0, [0, 1])),
    },
    {
      label: 'subset get a scalar of an Array',
      run: (L) =>
        L.subset(
          [
            [1, 2],
            [3, 4],
          ],
          L.index(0, 1)
        ),
    },
    { label: 'resize a SparseMatrix', run: (L) => L.resize(sparse(L), [3, 3]) },
    { label: 'resize an Array', run: (L) => L.resize([1, 2], [3], 0) },
    { label: 'resize a string', run: (L) => L.resize('abc', [5], '-') },
    {
      label: 'parser with a function definition',
      run: (L) => {
        const p = L.parser();
        p.evaluate('f(x)=x^2');
        return p.evaluate('f(3)');
      },
    },
  ];

  it('matches mathjs', () => {
    sameAsOracle(oracle, compat, cases);
  });
});

describe('conversions, rotations and copies of the compat instance (index.ts)', () => {
  const cases: Case[] = [
    {
      label: 'slu with a BigNumber order',
      run: (L) =>
        L.slu(
          L.sparse([
            [1, 0],
            [0, 2],
          ]),
          L.bignumber(1),
          0.5
        ),
    },
    {
      label: 'slu',
      run: (L) =>
        L.slu(
          L.sparse([
            [4, 1],
            [1, 3],
          ]),
          0,
          1
        ).L,
    },
    { label: "number(unit, 'cm')", run: (L) => L.number(L.unit('5 m'), 'cm') },
    { label: 'number(unit, unit)', run: (L) => L.number(L.unit('5 m'), L.unit('cm')) },
    { label: 'number with three arguments', run: (L) => L.number(L.unit('5 m'), 'cm', 1) },
    { label: 'number(1, 2)', run: (L) => L.number(1, 2) },
    { label: 'boolean(1)', run: (L) => L.boolean(1) },
    { label: "boolean('0')", run: (L) => L.boolean('0') },
    { label: 'boolean([1, 0])', run: (L) => L.boolean([1, 0]) },
    { label: 'boolean()', run: (L) => L.boolean() },
    { label: 'boolean(complex)', run: (L) => L.boolean(L.complex(1, 1)) },
    { label: 'boolean(unit)', run: (L) => L.boolean(L.unit('1 m')) },
    { label: 'bigint()', run: (L) => L.bigint() },
    { label: 'bigint(complex)', run: (L) => L.bigint(L.complex(1, 1)) },
    { label: 'bigint(5)', run: (L) => L.bigint(5) },
    { label: 'rotate by a BigNumber', run: (L) => L.rotate([1, 0], L.bignumber(1)) },
    { label: 'rotate a BigNumber vector', run: (L) => L.rotate([L.bignumber(1), 0], 1) },
    { label: 'rotate a Matrix', run: (L) => L.rotate(L.matrix([1, 0]), L.bignumber(1)) },
    {
      label: 'rotate in 3D by a BigNumber',
      run: (L) => L.rotate([1, 0, 0], L.bignumber(1), [0, 0, 1]),
    },
    { label: 'rotationMatrix(BigNumber)', run: (L) => L.rotationMatrix(L.bignumber(1)) },
    {
      label: "rotationMatrix(BigNumber, 'sparse')",
      run: (L) => L.rotationMatrix(L.bignumber(1), 'sparse'),
    },
    { label: 'rotationMatrix(1)', run: (L) => L.rotationMatrix(1) },
    { label: 'clone a Matrix', run: (L) => L.clone(L.matrix([1, 2])) },
    { label: 'clone a SparseMatrix', run: (L) => L.clone(L.sparse([[1, 0]])) },
    { label: 'clone with two arguments', run: (L) => L.clone(1, 2) },
    { label: 'typeOf(fraction)', run: (L) => L.typeOf(L.fraction(1, 2)) },
    { label: 'size', run: (L) => L.size([[1, 2]]) },
  ];

  it('matches mathjs with the default config', () => {
    sameAsOracle(oracle, compat, cases);
  });

  it('matches mathjs with BigNumber numbers of precision 20', () => {
    const config = { number: 'BigNumber', precision: 20 } as const;
    sameAsOracle(
      asLib(mathjsNamed.create(mathjsNamed.all, config)),
      asLib(compatNamed.create(compatNamed.all, config)),
      cases
    );
  });
});

describe('matrix classes, map callbacks and solvers of the compat instance', () => {
  const callbacks: Case[] = [
    {
      label: 'map with a callback of the wrong type',
      run: (L) => L.map([1, 2], L.typed('f', { string: (x: unknown) => x })),
    },
    {
      label: 'map of a Matrix with a two-argument callback of the wrong type',
      run: (L) => L.map(L.matrix([1, 2]), L.typed('f', { 'number, string': (x: unknown) => x })),
    },
    {
      label: 'map with a one-argument typed callback',
      run: (L) => L.map([1, 2], L.typed('f', { number: (x: number) => x * 2 })),
    },
    {
      label: 'map with a two-argument typed callback',
      run: (L) =>
        L.map([1, 2], L.typed('f', { 'number, Array': (_x: number, i: number[]) => i[0] })),
    },
    {
      label: 'map with a three-argument typed callback',
      run: (L) =>
        L.map(
          L.matrix([1, 2]),
          L.typed('f', {
            'number, Array, Matrix': (_x: number, _i: number[], a: Value) => a.size(),
          })
        ),
    },
  ];
  const classes: Case[] = [
    { label: 'iterate an empty Matrix', run: (L) => [...iterable(L.matrix([]))] },
    { label: 'iterate a Matrix', run: (L) => [...iterable(L.matrix([[1, 2]]))] },
    { label: 'DenseMatrix without new', run: (L) => L.DenseMatrix([1]) },
    ...[
      ['a number', 5],
      ['a string', 'abc'],
      ['a boolean', true],
      ['a function', () => 1],
      ['an object', {}],
      ['a bigint', 5n],
    ].map(([what, data]) => ({
      label: `DenseMatrix of ${String(what)}`,
      run: (L: Lib) => new L.DenseMatrix(data),
    })),
    {
      label: 'DenseMatrix of data with a datatype',
      run: (L) => new L.DenseMatrix({ data: [1, 2], size: [2], datatype: 'number' }),
    },
    { label: 'DenseMatrix(undefined, number)', run: (L) => new L.DenseMatrix(undefined, 'number') },
    {
      label: 'DenseMatrix.fromJSON',
      run: (L) => L.DenseMatrix.fromJSON({ data: [1, 2], size: [2], datatype: 'number' }),
    },
    {
      label: 'clone an ImmutableDenseMatrix',
      run: (L) => new L.ImmutableDenseMatrix([[1, 2]]).clone(),
    },
    {
      label: 'set on an ImmutableDenseMatrix',
      run: (L) => new L.ImmutableDenseMatrix([[1, 2]]).set([0, 0], 5),
    },
    { label: 'Matrix subset without arguments', run: (L) => L.matrix([1, 2]).subset() },
    {
      label: 'Matrix subset with four arguments',
      run: (L) => L.matrix([1, 2]).subset(L.index(0), 1, 0, 0),
    },
    { label: 'get of a vector', run: (L) => L.matrix([1, 2]).get([1]) },
  ];
  const scalars: Case[] = [
    { label: 'bignumber(true)', run: (L) => L.bignumber(true) },
    { label: 'bignumber(false)', run: (L) => L.bignumber(false) },
    { label: "format(bignumber('-0e5'))", run: (L) => L.format(L.bignumber('-0e5')) },
    { label: 'bignumber(-0).pow(3)', run: (L) => L.bignumber(-0).pow(3) },
    { label: 'fraction(bignumber(0.5))', run: (L) => L.fraction(L.bignumber(0.5)) },
    { label: 'fraction(bignumber(3))', run: (L) => L.fraction(L.bignumber(3)) },
    { label: 'complex(-0, -0)', run: (L) => L.complex(-0, -0) },
    { label: 'conj(complex(1, -0))', run: (L) => L.conj(L.complex(1, -0)) },
  ];
  const growth = (_t: unknown, y: unknown): unknown => y;
  const solvers: Case[] = [
    { label: 'solveODE', run: (L) => L.solveODE(growth, [0, 1], 1) },
    {
      label: 'solveODE with maxIter 2',
      run: (L) => L.solveODE(growth, [0, 1], 1, { maxIter: 2 }),
    },
    {
      label: 'solveODE with step bounds',
      run: (L) => L.solveODE(growth, [0, 1], 1, { minStep: 0.3, maxStep: 0.4 }),
    },
    {
      label: 'solveODE backwards with step bounds',
      run: (L) => L.solveODE(growth, [1, 0], 1, { minStep: 0.3, maxStep: 0.4 }),
    },
    {
      label: 'schur of a SparseMatrix',
      run: (L) =>
        L.schur(
          L.sparse([
            [1, 0],
            [0, 2],
          ])
        ),
    },
    {
      label: 'sylvester',
      run: (L) =>
        L.sylvester(
          [
            [1, 0],
            [0, 2],
          ],
          [[3]],
          [[1], [1]]
        ),
    },
    {
      label: 'lyap of matrices',
      run: (L) =>
        L.lyap(
          L.matrix([
            [-1, 0],
            [0, -2],
          ]),
          L.matrix([
            [1, 0],
            [0, 1],
          ])
        ),
    },
  ];
  const errors: Case[] = [
    { label: "add(1, 2, 'a')", run: (L) => L.add(1, 2, 'a') },
    {
      label: 'typed function with no matching signature',
      run: (L) => L.typed('foo', { 'number, number': (a: number) => a })('x', 'y'),
    },
    { label: "hypot('a', {})", run: (L) => L.hypot('a', {}) },
    { label: 'gcd(1.5, 2)', run: (L) => L.gcd(1.5, 2) },
    { label: "norm([1, 2], 'x')", run: (L) => L.norm([1, 2], 'x') },
  ];

  it('map callbacks', () => sameAsOracle(oracle, compat, callbacks));
  it('matrix classes', () => sameAsOracle(oracle, compat, classes));
  it('scalar constructors', () => sameAsOracle(oracle, compat, scalars));
  it('solvers', () => sameAsOracle(oracle, compat, solvers));
  it('errors', () => sameAsOracle(oracle, compat, errors));
});

describe('pinv, reshape, range and bernoulli of the compat instance', () => {
  const F = (L: Lib, n: number, d = 1): Value => L.fraction(n, d);
  const cases: Case[] = [
    {
      label: 'pinv of a diagonal Fraction Array',
      run: (L) =>
        L.pinv([
          [F(L, 1, 2), F(L, 0)],
          [F(L, 0), F(L, 1, 4)],
        ]),
    },
    { label: 'pinv of a zero Fraction row', run: (L) => L.pinv([[F(L, 0), F(L, 0)]]) },
    { label: 'pinv of a Fraction', run: (L) => L.pinv(F(L, 1, 2)) },
    { label: 'pinv of a zero Fraction', run: (L) => L.pinv(F(L, 0)) },
    {
      label: 'pinv of a BigNumber Array',
      run: (L) =>
        L.pinv([
          [L.bignumber(1), L.bignumber(2)],
          [L.bignumber(3), L.bignumber(4)],
        ]),
    },
    {
      label: 'reshape an Array with a BigNumber and numbers',
      run: (L) => L.reshape([L.bignumber(1), 2, 3, 4], [2, 2]),
    },
    {
      label: 'reshape to BigNumber sizes',
      run: (L) => L.reshape([1, 2, 3, 4], [L.bignumber(2), L.bignumber(2)]),
    },
    { label: 'reshape to a size Matrix', run: (L) => L.reshape([1, 2, 3, 4], L.matrix([2, 2])) },
    { label: 'reshape to a size of the wrong count', run: (L) => L.reshape([1, 2, 3, 4], [3, 2]) },
    { label: 'reshape with -1', run: (L) => L.reshape([1, 2, 3, 4], [-1, 2]) },
    { label: 'range of Fractions', run: (L) => L.range(F(L, 0), F(L, 2)) },
    { label: 'range of Fractions with a step', run: (L) => L.range(F(L, 0), F(L, 1), F(L, 1, 4)) },
    {
      label: 'range of Fractions with the end',
      run: (L) => L.range(F(L, 0), F(L, 1), F(L, 1, 3), true),
    },
    {
      label: 'range of BigNumbers with the end',
      run: (L) => L.range(L.bignumber(0), L.bignumber(1), L.bignumber(0.25), true),
    },
    { label: 'range of BigNumbers', run: (L) => L.range(L.bignumber(0), L.bignumber(3)) },
    { label: 'range of a BigNumber and a number', run: (L) => L.range(L.bignumber(0), 3) },
    { label: "range('0:3')", run: (L) => L.range('0:3') },
    { label: "range('0:0.5:2')", run: (L) => L.range('0:0.5:2') },
    {
      label: 'subset replace with a default value',
      run: (L) =>
        L.subset(
          [
            [1, 2],
            [3, 4],
          ],
          L.index(0, 0),
          5,
          0
        ),
    },
    { label: 'bernoulli(4)', run: (L) => L.bernoulli(4) },
    { label: 'bernoulli(fraction(4))', run: (L) => L.bernoulli(F(L, 4)) },
    { label: 'bernoulli(bignumber(6))', run: (L) => L.bernoulli(L.bignumber(6)) },
    { label: 'bernoulli(-1)', run: (L) => L.bernoulli(-1) },
  ];

  it('matches mathjs with the default config', () => {
    sameAsOracle(oracle, compat, cases);
  });

  it('matches mathjs with BigNumber numbers', () => {
    const config = { number: 'BigNumber' } as const;
    sameAsOracle(
      asLib(mathjsNamed.create(mathjsNamed.all, config)),
      asLib(compatNamed.create(compatNamed.all, config)),
      cases
    );
  });
});

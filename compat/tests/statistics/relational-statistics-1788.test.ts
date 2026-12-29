import { describe, it, expect, afterEach } from 'vitest';
import * as oracleNamedExports from 'mathjs';
import { requireMembers } from '../helpers/runtime-surface.js';
import {
  create,
  all,
  bignumber as namedBignumber,
  mad as namedMad,
  madDependencies,
  mode as namedMode,
  matrix as namedMatrix,
} from '../../src/index.js';
import {
  issueRelationalCases,
  issueStatisticsCases,
} from '../parity/oracle-harness/issue-1788-cases.js';
import {
  NEAR_PAIRS,
  SWEEP_CONFIGS,
  TOLERANT_NAMES,
  outcome,
  relationalCases,
  statisticsCases,
  type SweepCase,
  type SweepLib,
} from '../parity/oracle-harness/sweep-1788.js';
import {
  EXPECTED_OUTSIDE_COUNTS,
  compatOf,
  expectNativeConfigUnchanged,
  mismatches,
  oracleOf,
  outsideReason,
} from '../parity/oracle-harness/oracle-compare-1788.js';

/**
 * #1788 and #1844 through the compat layer: relational compares and statistics of a
 * `create(all)` instance against the real mathjs 15.3.0 package.
 *
 * Every assertion is differential. A case is a function of a library instance; it runs
 * on a mathjs instance and on a compat instance of the same config, and the two
 * outcomes must be the same text: for a value its mathjs type, shape and precision-14
 * format (and the sign of a zero), for an error the classes it is an instance of, its
 * name and its message (see `sweep-1788.ts`). No expected value is written here, apart
 * from the overflow data and the cases of `OUTSIDE` below.
 */

type Fn = (...args: unknown[]) => unknown;

const oracleNamed = requireMembers<{
  bignumber(v: unknown): unknown;
  mad(...args: unknown[]): unknown;
}>(oracleNamedExports, 'bignumber', 'mad');
const compatNamed = { bignumber: namedBignumber as (v: unknown) => unknown };

afterEach(expectNativeConfigUnchanged);

describe('#1788 the mathjs unit tests that the issue lists', () => {
  const relational = issueRelationalCases();
  const statistics = issueStatisticsCases();

  it('lists every test of the issue', () => {
    // 30 relational and 37 statistics test names; some need more than one case.
    expect(relational.length).toBeGreaterThanOrEqual(30);
    expect(statistics.length).toBeGreaterThanOrEqual(37);
  });

  for (const [configName, config] of SWEEP_CONFIGS) {
    it(`relational cases [${configName}]`, () => {
      expect(mismatches(configName, config, relational, false)).toEqual([]);
    });
    it(`statistics cases [${configName}]`, () => {
      expect(mismatches(configName, config, statistics)).toEqual([]);
    });
  }
});
describe('#1788 the cases left out of the sweeps', () => {
  it('are those of the listed subsystems, and no more', () => {
    const relational = relationalCases();
    const statistics = statisticsCases();
    // every relational case is compared (`mismatches(..., false)`); only statistics are left out
    const counts: Record<string, number> = {};
    for (const [configName] of SWEEP_CONFIGS) {
      for (const { label } of [...statistics, ...issueStatisticsCases()]) {
        const reason = outsideReason(label, configName);
        if (reason !== undefined) counts[reason] = (counts[reason] ?? 0) + 1;
      }
    }
    expect(counts).toEqual(EXPECTED_OUTSIDE_COUNTS);
    const total = SWEEP_CONFIGS.length * (relational.length + statistics.length);
    const left = Object.values(counts).reduce((a, b) => a + b, 0);
    // more than 99% of the cases are compared
    expect(left / total).toBeLessThan(0.01);
  });
});

describe('#1844 a compat instance reads relTol and absTol live', () => {
  const WIDE = { relTol: 1e-6, absTol: 1e-9 };
  const NARROW = { relTol: 1e-14, absTol: 1e-17 };

  // `compareNatural` of two sparse matrices compares their stored values. A compat
  // SparseMatrix stores every number that is not exactly 0 (pinned by the G17 controls
  // of #1582), mathjs drops a number within `absTol` of 0, so the pair with the entry
  // 1e-10 has other stored values there. The seven tolerant functions compare element
  // by element and keep that pair.
  const nearCases = (name: string): SweepCase[] =>
    NEAR_PAIRS.filter(([label]) => !(name === 'compareNatural' && label === 'sparse, sparse')).map(
      ([label, pair]) => ({
        label: `${name}(${label})`,
        run: (L: SweepLib) => {
          const [a, b] = pair(L);
          return (L[name] as (x: unknown, y: unknown) => unknown)(a, b);
        },
      })
    );

  for (const name of [...TOLERANT_NAMES, 'compareNatural', 'deepEqual']) {
    it(`${name}: a tolerance given to create()`, () => {
      for (const config of [{}, WIDE, NARROW]) {
        expect(mismatches('default', config, nearCases(name), false)).toEqual([]);
      }
    });

    it(`${name}: a tolerance set by config() after create(), and set back`, () => {
      const oracle = oracleOf({});
      const compat = compatOf({});
      const cases = nearCases(name);
      const run = (L: SweepLib): string[] => cases.map((c) => outcome(L, c.run));
      const atDefault = run(oracle);
      expect(run(compat)).toEqual(atDefault);
      for (const options of [WIDE, NARROW]) {
        oracle.config(options);
        compat.config(options);
        expect(run(compat)).toEqual(run(oracle));
      }
      oracle.config({ relTol: 1e-12, absTol: 1e-15 });
      compat.config({ relTol: 1e-12, absTol: 1e-15 });
      expect(run(compat)).toEqual(atDefault);
    });

    it(`${name}: the tolerance of one instance does not reach another`, () => {
      const wide = compatOf(WIDE);
      const plain = compatOf({});
      const oracleWide = oracleOf(WIDE);
      const oraclePlain = oracleOf({});
      for (const c of nearCases(name)) {
        // interleaved, so a tolerance held anywhere but in the instance would show
        expect(outcome(wide, c.run), c.label).toBe(outcome(oracleWide, c.run));
        expect(outcome(plain, c.run), c.label).toBe(outcome(oraclePlain, c.run));
      }
    });
  }

  it('the near pairs distinguish the tolerances (the checks are not vacuous)', () => {
    const atDefault = oracleOf({});
    const atWide = oracleOf(WIDE);
    for (const name of TOLERANT_NAMES) {
      const changed = nearCases(name).filter(
        (c) => outcome(atDefault, c.run) !== outcome(atWide, c.run)
      );
      expect(changed.length, name).toBeGreaterThan(8);
    }
  });
});

describe('#1788 the kernel functions keep the instance contract', () => {
  it('results are values of the classes of the instance', () => {
    const math = requireMembers<
      SweepLib & {
        BigNumber: new (v: unknown) => unknown;
        Fraction: new (...v: unknown[]) => unknown;
        Complex: new (...v: unknown[]) => unknown;
        DenseMatrix: new (...v: unknown[]) => unknown;
        SparseMatrix: new (...v: unknown[]) => unknown;
        Unit: new (...v: unknown[]) => unknown;
      }
    >(create(all), 'BigNumber', 'Fraction', 'Complex', 'DenseMatrix', 'SparseMatrix', 'Unit');
    const call = (name: string, ...args: unknown[]): unknown =>
      (math[name] as (...a: unknown[]) => unknown)(...args);
    expect(call('compare', math.bignumber(1), math.bignumber(2))).toBeInstanceOf(math.BigNumber);
    expect(call('compare', math.fraction(1, 3), math.fraction(1, 2))).toBeInstanceOf(math.Fraction);
    expect(call('sum', [math.bignumber(1), math.bignumber(2)])).toBeInstanceOf(math.BigNumber);
    expect(call('mean', [math.fraction(1, 3), math.fraction(1, 2)])).toBeInstanceOf(math.Fraction);
    expect(call('median', [math.fraction(1, 3), math.fraction(1, 2)])).toBeInstanceOf(
      math.Fraction
    );
    expect(call('sum', [math.complex(1, 2), 3])).toBeInstanceOf(math.Complex);
    expect(call('max', [math.unit('5 cm'), math.unit('2 inch')])).toBeInstanceOf(math.Unit);
    expect(call('equal', math.matrix([1, 2]), 1)).toBeInstanceOf(math.DenseMatrix);
    expect(call('larger', math.sparse([[1, 0]]), math.sparse([[0, 0]]))).toBeInstanceOf(
      math.SparseMatrix
    );
    expect(
      call(
        'sum',
        math.matrix([
          [1, 2],
          [3, 4],
        ]),
        0
      )
    ).toBeInstanceOf(math.DenseMatrix);
    expect(call('cumsum', math.matrix([1, 2, 3]))).toBeInstanceOf(math.DenseMatrix);
  });

  it('accepts the values of a mathjs instance (another copy of every class)', () => {
    const math = compatOf({});
    const ref = oracleOf({});
    const call = (L: SweepLib, name: string, ...args: unknown[]): unknown =>
      (L[name] as (...a: unknown[]) => unknown)(...args);
    const show = (v: unknown): string => math.typeOf(v) + ' ' + math.format(v, { precision: 14 });
    const refShow = (v: unknown): string => ref.typeOf(v) + ' ' + ref.format(v, { precision: 14 });
    const foreign: [string, unknown[]][] = [
      ['equal', [ref.fraction(1, 3), ref.fraction(1, 3)]],
      ['unequal', [ref.fraction(1, 3), 1]],
      ['compare', [ref.bignumber(2), ref.bignumber(3)]],
      ['larger', [ref.bignumber('1.5'), ref.bignumber('1.25')]],
      ['equal', [ref.complex(1, 2), ref.complex(1, 2)]],
      ['sum', [[ref.bignumber(1), ref.bignumber(2)]]],
      ['mean', [[ref.fraction(1, 3), ref.fraction(1, 2)]]],
      ['max', [ref.matrix([1, 5, 3])]],
      ['std', [ref.matrix([2, 4, 4, 9])]],
      ['median', [[ref.bignumber(1), ref.bignumber(4), ref.bignumber(2)]]],
    ];
    for (const [name, args] of foreign) {
      expect(show(call(math, name, ...args)), name).toBe(refShow(call(ref, name, ...args)));
    }
  });

  it('builds the kernel on first use, once per instance', () => {
    const math = requireMembers<Record<string, (...a: unknown[]) => unknown>>(create(all), 'add');
    // an instance that only adds never builds its kernel; the first compare does
    expect(math.add(1, 2)).toBe(3);
    expect(math.equal(1, 1)).toBe(true);
    expect(math.sum([1, 2, 3])).toBe(6);
    expect(math.equal.name).toBe('equal');
    expect(math.quantileSeq.name).toBe('quantileSeq');
  });
});

describe('#1788 what the compares and the statistics rest on', () => {
  const same = (config: Record<string, unknown>, run: (L: SweepLib) => unknown): void => {
    expect(outcome(compatOf(config), run)).toBe(outcome(oracleOf(config), run));
  };
  // One pair of default instances for the cases that do not change the config: building
  // an instance per case made these tests slow on a loaded machine.
  let defaults: { oracle: SweepLib; compat: SweepLib } | undefined;
  const sameAtDefault = (run: (L: SweepLib) => unknown): void => {
    defaults ??= { oracle: oracleOf({}), compat: compatOf({}) };
    expect(outcome(defaults.compat, run)).toBe(outcome(defaults.oracle, run));
  };

  it('config() has no epsilon key, and a saved config restores the tolerance', () => {
    for (const config of [{}, { relTol: 1e-2, absTol: 1e-5 }]) {
      same(config, (L) => 'epsilon' in L.config());
      same(config, (L) => {
        const saved = { ...L.config() };
        // compat lists `deterministic` too; it is not a mathjs option
        delete saved.deterministic;
        L.config({ relTol: 1e-3 });
        const changed = L.config().relTol;
        L.config(saved);
        return [changed, L.config().relTol, L.config().absTol, (L.equal as Fn)(1, 0.995)];
      });
    }
  });

  it('a SparseMatrix rejects the cells that mathjs isZero rejects', () => {
    const sparseOf = (L: SweepLib, data: unknown): unknown => L.sparse(data);
    const SparseMatrixOf = (L: SweepLib, data: unknown): unknown =>
      new (L.SparseMatrix as new (d: unknown) => { toArray(): unknown })(data).toArray();
    const data: unknown[] = [
      [
        ['A', 'B'],
        ['C', 'D'],
      ],
      [['A', 1]],
      [[null, 1]],
      [[undefined, 1]],
      [[{ a: 1 }, 1]],
      [['2', '0']],
      [['', 1]],
      [[true, false]],
      [
        [1, 0],
        [0, 2],
      ],
      [[0, -0, 3]],
    ];
    for (const cells of data) {
      sameAtDefault((L) => sparseOf(L, cells));
      sameAtDefault((L) => SparseMatrixOf(L, cells));
    }
    sameAtDefault((L) => sparseOf(L, [[L.bignumber(0), L.bignumber(2)]]));
    sameAtDefault((L) => sparseOf(L, [[L.fraction(0), L.fraction(1, 3)]]));
    sameAtDefault((L) => sparseOf(L, [[L.complex(0, 0), L.complex(1, 2)]]));
    sameAtDefault((L) => sparseOf(L, [[L.unit('0 cm'), L.unit('5 cm')]]));
    sameAtDefault((L) =>
      (L.compareText as Fn)(
        'A',
        sparseOf(L, [
          ['A', 'B'],
          ['C', 'D'],
        ])
      )
    );
    sameAtDefault((L) =>
      (L.sum as Fn)(
        sparseOf(L, [
          [1, 0, 3],
          [0, 5, 9],
        ]),
        1.5
      )
    );
  });

  it('Complex toString and valueOf are those of complex.js', () => {
    const parts = [0, -0, 1, -1, 2.5, -2.5, 1e-16, -1e-16, 1e-15, 1e-14, 1e21, 1e-7, NaN, Infinity];
    for (const re of parts) {
      for (const im of parts) {
        sameAtDefault((L) => {
          const z = L.complex(re, im) as { toString(): string; valueOf(): unknown };
          return [z.toString(), z.valueOf()];
        });
      }
    }
    sameAtDefault((L) => (L.deepEqual as Fn)(L.complex(1 + 1e-13, 1e-17), 1 + 1e-13));
    sameAtDefault((L) => (L.deepEqual as Fn)(L.complex(1, 2), 1));
  });

  it('the expression language uses the same functions', () => {
    const expressions = [
      'std([1, 2, NaN])',
      'variance([[1,2],[3,5]], 1)',
      'std([[1,2],[3,5]], 3)',
      'std([[1,2],[3,5]], 2, "biased")',
      'variance([1,2;3,4], 1, "uncorrected")',
      'sum([])',
      'sum([1,2;3,4], 2)',
      'max([[1,2],[3,5]], 2)',
      'min([1,2;3,4], 1)',
      'mean([[1,2],[3,5]], 1)',
      'mean([[1,2],[3,5]], 3)',
      'mean(5 cm, 2 inch)',
      'cumsum([[1,2],[3,5]], 2)',
      'median([3,1,2], 1)',
      'median(1, 3, 2, 8)',
      'mad(1, 3, 2, 8)',
      'prod([[1,2]], 1)',
      'mode(1,2,2)',
      'quantileSeq([1,2,3,4], 0.5)',
      'quantileSeq([[1,2],[3,4]], 0.5, 1)',
      'quantileSeq([[1,2],[3,4]], [0.25, 0.5], false, 2)',
      'corr([1,2,3],[1,2,4])',
      'max([])',
      'mean()',
      'sum("a")',
      'max("10", "3")',
      'equal(1, 1+1e-13)',
      '1 == 1+1e-13',
      '1 != 1+1e-13',
      '1+1e-13 > 1',
      '1+1e-13 >= 1',
      '1 < 1+1e-13',
      '1 <= 1-1e-13',
      '1 == 0.995',
      '1 > 0.995',
      'compare(1, 0.995)',
      'compareNatural(2, 10)',
      'compareText("a","b")',
      'deepEqual([1,2],[1,2+1e-13])',
      'equalText("a","a")',
      'null == 0',
      'null == null',
      '2 cm == 20 mm',
      '2 cm > 1 inch',
      '1 < 2 < 3',
      'bignumber(1) == bignumber("1.0000000000001")',
      'compare(bignumber(2), 3)',
    ];
    for (const config of [{}, { relTol: 1e-2, absTol: 1e-5 }, { matrix: 'Array' }]) {
      // no expression here changes the config, so one pair of instances serves them all
      const compat = compatOf(config);
      const oracle = oracleOf(config);
      for (const expression of expressions) {
        const run = (L: SweepLib): unknown => (L.evaluate as Fn)(expression);
        expect(outcome(compat, run), expression).toBe(outcome(oracle, run));
      }
    }
  });

  it('uses MathJS midpoint arithmetic for both MAD selections', () => {
    for (const values of [
      [1e308, 1e308],
      [-1e308, -1e308],
      [-1e308, 1e308],
    ]) {
      expect((namedMad as Fn)(values)).toBe(oracleNamed.mad(values));
      expect((namedMad as Fn)([values])).toBe(oracleNamed.mad([values]));
      expect((namedMad as Fn)(...values)).toBe(oracleNamed.mad(...values));
    }
  });

  it('the named export mad returns for a BigNumber NaN (it never returned before)', () => {
    const data = (L: { bignumber(v: unknown): unknown }): unknown[] => [
      L.bignumber(NaN),
      L.bignumber(1),
    ];
    expect(String((namedMad as Fn)(data(compatNamed)))).toBe(
      String(oracleNamed.mad(data(oracleNamed)))
    );
  });
});

it('matches MathJS mode signatures on native-backed named and instance calls', () => {
  for (const [actual, expected, matrix, oracleMatrix] of [
    [namedMode, oracleNamedExports.mode, namedMatrix, oracleNamedExports.matrix],
    [
      create(all).mode,
      oracleNamedExports.create(oracleNamedExports.all).mode,
      namedMatrix,
      oracleNamedExports.matrix,
    ],
  ] as const) {
    const signatures = Reflect.get(actual, 'signatures');
    const reference = Reflect.get(expected, 'signatures');
    expect(Object.keys(signatures)).toEqual(Object.keys(reference));
    const numbers = [4, 2, 2, 4, 6];
    expect(signatures.Array(numbers)).toEqual(reference.Array(numbers));
    expect(signatures['...any'](numbers)).toEqual(reference['...any'](numbers));
    expect(signatures.Matrix(matrix([numbers]))).toEqual(reference.Matrix(oracleMatrix([numbers])));
  }
});

it('matches direct native-backed MAD signatures and collection diagnostics', () => {
  const failure = (invoke: () => unknown) => {
    try {
      invoke();
    } catch (error) {
      if (error instanceof Error) return [error.constructor, error.message, error.cause];
      throw error;
    }
    throw new Error('Expected MAD to reject the input');
  };
  const selected = create({ madDependencies });
  const oracleSelected = oracleNamedExports.create({
    madDependencies: Reflect.get(oracleNamedExports, 'madDependencies'),
  });
  for (const [actual, expected] of [
    [namedMad, oracleNamedExports.mad],
    [create(all).mad, oracleNamedExports.create(oracleNamedExports.all).mad],
    [selected.mad, oracleSelected.mad],
  ] as const) {
    const signatures = Reflect.get(actual, 'signatures');
    const reference = Reflect.get(expected, 'signatures');
    expect(Object.keys(signatures)).toEqual(Object.keys(reference));
    const values = [1, 2, 7, 10];
    expect(signatures.Array(values)).toBe(reference.Array(values));
    expect(signatures['...any'](values)).toBe(reference['...any'](values));
    expect(signatures.Matrix(namedMatrix([values]))).toBe(
      reference.Matrix(oracleNamedExports.matrix([values]))
    );
    for (const input of [[], ['invalid', '5']]) {
      expect(failure(() => signatures.Array(input))).toEqual(failure(() => reference.Array(input)));
    }
  }
});

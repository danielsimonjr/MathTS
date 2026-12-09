import * as compat from '@danielsimonjr/mathts-compat';
import * as mathjs from 'mathjs';
import { expect, it } from 'vitest';
import { describeValue, type SweepLib } from './arithmetic-bitwise-sweep.js';
import baseline from '../../docs/baseline/mathjs-15.3.0-baseline-2026-12-08.json' with { type: 'json' };
import classification from './unwitnessed-signature-classification-1855.json' with { type: 'json' };
import { oracleSignature } from './oracle-signature.js';

/**
 * WP1 classification of the 215 signature keys with no pool witness.
 *
 * (a) `noMochaCoverage` — the mathjs 15.3.0 unit file for that function never
 * calls this operand shape. These are the only keys that can block drop-in,
 * and each one has a witness below.
 *   File check against tag v15.3.0 (`0f5c9095`):
 *   The file check is `MOCHA_NEVER_CALLS_THIS_SHAPE` below, plus
 *   `mapSlices` with a BigNumber dimension and unary `nthRoot(Complex)`.
 * (b) `mochaAlreadyGreen` — shapes the unit files already call, including throws.
 * (c) `nonDeterministic` — `random`, `randomInt`, and `pickRandom`. A shared
 * `randomSeed` makes those draws deterministic (pinned below). The bucket means
 * the pool still has no per-key witness. Drop-in is not blocked on filling `random()`.
 */

const unwitnessed = baseline.unwitnessedSignatures;

it('partitions the 215 unwitnessed signature keys into the three WP1 lists', () => {
  const buckets = [
    classification.noMochaCoverage,
    classification.mochaAlreadyGreen,
    classification.nonDeterministic,
  ];
  const flat = buckets.flat();
  expect(unwitnessed).toHaveLength(215);
  expect(flat).toHaveLength(215);
  expect([...flat].sort()).toEqual([...unwitnessed].sort());
  expect(new Set(flat).size).toBe(215);
  expect(classification.counts).toEqual({
    noMochaCoverage: classification.noMochaCoverage.length,
    mochaAlreadyGreen: classification.mochaAlreadyGreen.length,
    nonDeterministic: classification.nonDeterministic.length,
  });
  expect(classification.counts.noMochaCoverage).toBe(32);
  expect(classification.counts.mochaAlreadyGreen).toBe(145);
  expect(classification.counts.nonDeterministic).toBe(38);
  for (const key of classification.nonDeterministic) {
    expect(
      key.startsWith('random(') || key.startsWith('randomInt(') || key.startsWith('pickRandom(')
    ).toBe(true);
  }
});

/**
 * Operand shapes the mathjs 15.3.0 unit files never call (tag v15.3.0,
 * `0f5c9095`). Filing them under `mochaAlreadyGreen` treats a missing mocha
 * row as coverage. Repro: grep the cited file in `/tmp/mathjs-15.3.0`.
 */
const MOCHA_NEVER_CALLS_THIS_SHAPE: ReadonlyArray<{ key: string; file: string; note: string }> = [
  {
    key: 'apply(Array,BigNumber,function)',
    file: 'test/unit-tests/function/matrix/mapSlices.test.js',
    note: '`apply` is only the synonym case `math.apply([[1, 2], [3, 4]], 0, sum)` — number dim, not BigNumber',
  },
  {
    key: 'apply(Matrix,BigNumber,function)',
    file: 'test/unit-tests/function/matrix/mapSlices.test.js',
    note: 'same synonym; no BigNumber dimension',
  },
  {
    key: 'compile(Matrix)',
    file: 'test/unit-tests/expression/function/compile.test.js',
    note: 'compile(string) and compile(Array) only; no Matrix',
  },
  {
    key: 'setCartesian(Array,Matrix)',
    file: 'test/unit-tests/function/set/setCartesian.test.js',
    note: 'Array,Array and Matrix,Matrix only',
  },
  {
    key: 'setCartesian(Matrix,Array)',
    file: 'test/unit-tests/function/set/setCartesian.test.js',
    note: 'Array,Array and Matrix,Matrix only',
  },
  {
    key: 'gcd(BigNumber,Fraction,...number|BigNumber|Fraction|Matrix|Array)',
    file: 'test/unit-tests/function/arithmetic/gcd.test.js',
    note: 'BigNumber+number and Fraction+number; never BigNumber+Fraction',
  },
  {
    key: 'gcd(Fraction,BigNumber,...number|BigNumber|Fraction|Matrix|Array)',
    file: 'test/unit-tests/function/arithmetic/gcd.test.js',
    note: 'never Fraction+BigNumber',
  },
  {
    key: 'lcm(BigNumber,Fraction,...number|BigNumber|Fraction|Matrix|Array)',
    file: 'test/unit-tests/function/arithmetic/lcm.test.js',
    note: 'never BigNumber+Fraction',
  },
  {
    key: 'lcm(Fraction,BigNumber,...number|BigNumber|Fraction|Matrix|Array)',
    file: 'test/unit-tests/function/arithmetic/lcm.test.js',
    note: 'never Fraction+BigNumber',
  },
  {
    key: 'median(Array,BigNumber)',
    file: 'test/unit-tests/function/statistics/median.test.js',
    note: '`median([], 2)` throws on a number dim; no BigNumber dim',
  },
  {
    key: 'median(Matrix,BigNumber)',
    file: 'test/unit-tests/function/statistics/median.test.js',
    note: 'no Matrix+BigNumber dim',
  },
  {
    key: 'prod(Array,BigNumber)',
    file: 'test/unit-tests/function/statistics/prod.test.js',
    note: '`prod([], 2)` throws on a number dim; no BigNumber dim',
  },
  {
    key: 'prod(Matrix,BigNumber)',
    file: 'test/unit-tests/function/statistics/prod.test.js',
    note: 'no Matrix+BigNumber dim',
  },
  {
    key: 'map(Array,Matrix,...Array|Matrix|function)',
    file: 'test/unit-tests/function/matrix/map.test.js',
    note: 'Array+Array and Matrix+Matrix; no mixed Array+Matrix',
  },
  {
    key: 'map(Matrix,Array,...Array|Matrix|function)',
    file: 'test/unit-tests/function/matrix/map.test.js',
    note: 'no mixed Matrix+Array',
  },
  {
    key: 'partitionSelect(Matrix,number,function)',
    file: 'test/unit-tests/function/matrix/partitionSelect.test.js',
    note: 'comparator is Array-only; Matrix is called without compare',
  },
  {
    key: 'partitionSelect(Matrix,number,string)',
    file: 'test/unit-tests/function/matrix/partitionSelect.test.js',
    note: "'asc'/'desc' is Array-only",
  },
  {
    key: 'simplify(Node,Map)',
    file: 'test/unit-tests/function/algebra/simplify.test.js',
    note: 'no Map scope in simplify.test.js',
  },
  {
    key: 'simplify(Node,Map,Object)',
    file: 'test/unit-tests/function/algebra/simplify.test.js',
    note: 'no Map scope in simplify.test.js',
  },
  {
    key: 'simplify(Node,Array,Map)',
    file: 'test/unit-tests/function/algebra/simplify.test.js',
    note: 'no Map scope in simplify.test.js',
  },
  {
    key: 'simplify(Node,Array,Map,Object)',
    file: 'test/unit-tests/function/algebra/simplify.test.js',
    note: 'no Map scope in simplify.test.js',
  },
  {
    key: 'resolve(Node,null)',
    file: 'test/unit-tests/function/algebra/resolve.test.js',
    note: 'Object and Map scopes; never null',
  },
  {
    key: 'resolve(Node,undefined)',
    file: 'test/unit-tests/function/algebra/resolve.test.js',
    note: 'never undefined as the second argument',
  },
  {
    key: 'resolve(Array,null)',
    file: 'test/unit-tests/function/algebra/resolve.test.js',
    note: 'never null',
  },
  {
    key: 'resolve(Array,undefined)',
    file: 'test/unit-tests/function/algebra/resolve.test.js',
    note: 'never undefined as the second argument of an Array form',
  },
  {
    key: 'resolve(Matrix,null)',
    file: 'test/unit-tests/function/algebra/resolve.test.js',
    note: 'never null',
  },
  {
    key: 'resolve(Matrix,undefined)',
    file: 'test/unit-tests/function/algebra/resolve.test.js',
    note: 'never undefined as the second argument of a Matrix form',
  },
  {
    key: 'evaluate(Array,Map)',
    file: 'test/unit-tests/expression/function/evaluate.test.js',
    note: 'no Array+Map',
  },
  {
    key: 'evaluate(Matrix,Map)',
    file: 'test/unit-tests/expression/function/evaluate.test.js',
    note: 'no Matrix+Map',
  },
];

it('does not file mocha-untested operand shapes as mochaAlreadyGreen', () => {
  const green = new Set(classification.mochaAlreadyGreen);
  const falseGreen = MOCHA_NEVER_CALLS_THIS_SHAPE.filter((row) => green.has(row.key)).map(
    (row) => `${row.key} — ${row.file}: ${row.note}`
  );
  expect(falseGreen).toEqual([]);
});

it('keeps every mocha-untested shape out of mochaAlreadyGreen and inside the 215', () => {
  const unwitnessedSet = new Set(unwitnessed);
  for (const row of MOCHA_NEVER_CALLS_THIS_SHAPE) {
    expect(unwitnessedSet.has(row.key), row.key).toBe(true);
    expect(classification.mochaAlreadyGreen.includes(row.key), row.key).toBe(false);
  }
});

type Outcome =
  | { ok: true; value: string; signature: string | undefined }
  | { ok: false; name: string; message: string; signature: string | undefined };

function call(
  surface: typeof mathjs | typeof compat | typeof compat.default,
  name: string,
  args: unknown[]
): Outcome {
  const fn: unknown = Reflect.get(surface, name);
  if (typeof fn !== 'function') throw new Error(`Missing function ${name}`);
  const signature = surface === mathjs ? oracleSignature(fn, args) : undefined;
  try {
    return {
      ok: true,
      value: describeValue(surface as unknown as SweepLib, Reflect.apply(fn, surface, args)),
      signature,
    };
  } catch (error) {
    if (!(error instanceof Error)) throw error;
    return { ok: false, name: error.name, message: error.message, signature };
  }
}

it('witnesses every signature key whose mocha file never calls that form', () => {
  const surfaces = [mathjs, compat, compat.default] as const;
  const grid = [
    [1, 2],
    [3, 4],
  ] as const;
  const addPair = (row: readonly number[]) => row[0] + row[1];
  const addScalars = (left: number, right: number) => left + right;
  const compareNumbers = (left: number, right: number) => left - right;
  const scope = () => new Map<string, number>([['x', 2]]);
  const cases: Array<{
    key: string;
    name: string;
    args: (lib: SweepLib) => unknown[];
  }> = [
    {
      key: 'Array,BigNumber,function',
      name: 'apply',
      args: (lib) => [grid, lib.bignumber(1), addPair],
    },
    {
      key: 'Matrix,BigNumber,function',
      name: 'apply',
      args: (lib) => [lib.matrix(grid), lib.bignumber(0), (column: unknown) => column],
    },
    {
      key: 'Matrix',
      name: 'compile',
      args: (lib) => [lib.matrix(['1+1'])],
    },
    {
      key: 'Array,Map',
      name: 'evaluate',
      args: () => [['x+1'], scope()],
    },
    {
      key: 'Matrix,Map',
      name: 'evaluate',
      args: (lib) => [lib.matrix(['x+1']), scope()],
    },
    {
      key: 'BigNumber,Fraction,...number|BigNumber|Fraction|Matrix|Array',
      name: 'gcd',
      args: (lib) => [lib.bignumber(6), lib.fraction(3, 1), 2],
    },
    {
      key: 'Fraction,BigNumber,...number|BigNumber|Fraction|Matrix|Array',
      name: 'gcd',
      args: (lib) => [lib.fraction(6, 1), lib.bignumber(3), 2],
    },
    {
      key: 'BigNumber,Fraction,...number|BigNumber|Fraction|Matrix|Array',
      name: 'lcm',
      args: (lib) => [lib.bignumber(6), lib.fraction(3, 1), 2],
    },
    {
      key: 'Fraction,BigNumber,...number|BigNumber|Fraction|Matrix|Array',
      name: 'lcm',
      args: (lib) => [lib.fraction(6, 1), lib.bignumber(3), 2],
    },
    {
      key: 'Array,Matrix,...Array|Matrix|function',
      name: 'map',
      args: (lib) => [[1, 2], lib.matrix([3, 4]), addScalars],
    },
    {
      key: 'Matrix,Array,...Array|Matrix|function',
      name: 'map',
      args: (lib) => [lib.matrix([1, 2]), [3, 4], addScalars],
    },
    {
      key: 'Array,BigNumber,function',
      name: 'mapSlices',
      args: (lib) => [grid, lib.bignumber(1), addPair],
    },
    {
      key: 'Matrix,BigNumber,function',
      name: 'mapSlices',
      args: (lib) => [lib.matrix(grid), lib.bignumber(0), (column: unknown) => column],
    },
    {
      key: 'Array,BigNumber',
      name: 'median',
      args: (lib) => [[1, 2, 3], lib.bignumber(0)],
    },
    {
      key: 'Matrix,BigNumber',
      name: 'median',
      args: (lib) => [lib.matrix([1, 2, 3]), lib.bignumber(0)],
    },
    {
      key: 'Complex',
      name: 'nthRoot',
      args: (lib) => [lib.complex(1, 1)],
    },
    {
      key: 'Matrix,number,function',
      name: 'partitionSelect',
      args: (lib) => [lib.matrix([5, 10, 1]), 1, compareNumbers],
    },
    {
      key: 'Matrix,number,string',
      name: 'partitionSelect',
      args: (lib) => [lib.matrix([5, 10, 1]), 1, 'asc'],
    },
    {
      key: 'Array,BigNumber',
      name: 'prod',
      args: (lib) => [[1, 2, 3], lib.bignumber(0)],
    },
    {
      key: 'Matrix,BigNumber',
      name: 'prod',
      args: (lib) => [lib.matrix([1, 2, 3]), lib.bignumber(0)],
    },
    {
      key: 'Array,null',
      name: 'resolve',
      args: () => [['x+1'], null],
    },
    {
      key: 'Array,undefined',
      name: 'resolve',
      args: () => [['x+1'], undefined],
    },
    {
      key: 'Matrix,null',
      name: 'resolve',
      args: (lib) => [lib.matrix(['x+1']), null],
    },
    {
      key: 'Matrix,undefined',
      name: 'resolve',
      args: (lib) => [lib.matrix(['x+1']), undefined],
    },
    {
      key: 'Node,null',
      name: 'resolve',
      args: (lib) => [lib.parse('x + 1'), null],
    },
    {
      key: 'Node,undefined',
      name: 'resolve',
      args: (lib) => [lib.parse('x + 1'), undefined],
    },
    {
      key: 'Array,Matrix',
      name: 'setCartesian',
      args: (lib) => [
        [1, 2],
        lib.matrix([2, 3]),
      ],
    },
    {
      key: 'Matrix,Array',
      name: 'setCartesian',
      args: (lib) => [lib.matrix([1, 2]), [2, 3]],
    },
    {
      key: 'Node,Array,Map',
      name: 'simplify',
      args: (lib) => [lib.parse('x + 1'), [], scope()],
    },
    {
      key: 'Node,Array,Map,Object',
      name: 'simplify',
      args: (lib) => [lib.parse('x + 1'), [], scope(), {}],
    },
    {
      key: 'Node,Map',
      name: 'simplify',
      args: (lib) => [lib.parse('x + 1'), scope()],
    },
    {
      key: 'Node,Map,Object',
      name: 'simplify',
      args: (lib) => [lib.parse('x + 1'), scope(), {}],
    },
  ];
  expect(cases.map((entry) => `${entry.name}(${entry.key})`).sort()).toEqual(
    [...classification.noMochaCoverage].sort()
  );
  for (const entry of cases) {
    const outcomes = surfaces.map((surface) =>
      call(surface, entry.name, entry.args(surface as unknown as SweepLib))
    );
    const reference = outcomes[0];
    expect(reference.signature, `${entry.name}(${entry.key})`).toBe(entry.key);
    expect(outcomes[1], `${entry.name}(${entry.key})`).toEqual({
      ...reference,
      signature: undefined,
    });
    expect(outcomes[2], `${entry.name}(${entry.key})`).toEqual({
      ...reference,
      signature: undefined,
    });
    const named = outcomes[1];
    const instance = outcomes[2];
    expect(named.ok, `${entry.name}(${entry.key}) named`).toBe(reference.ok);
    expect(instance.ok, `${entry.name}(${entry.key}) default`).toBe(reference.ok);
    if (reference.ok && named.ok && instance.ok) {
      expect(named.value, `${entry.name}(${entry.key}) named value`).toBe(reference.value);
      expect(instance.value, `${entry.name}(${entry.key}) default value`).toBe(reference.value);
    } else if (!reference.ok && !named.ok) {
      expect(named.name, `${entry.name}(${entry.key}) named error`).toBe(reference.name);
      expect(named.message, `${entry.name}(${entry.key}) named message`).toBe(reference.message);
    }
  }
});

it('matches mathjs 15.3.0 on a seeded random* draw (those keys are deterministic)', () => {
  const seed = { randomSeed: 'wp1-challenge' };
  const oracle = mathjs.create(mathjs.all, seed);
  const named = compat.create(compat.all, seed);
  expect(named.random()).toBe(oracle.random());
  expect(named.randomInt(1, 100)).toBe(oracle.randomInt(1, 100));
  expect(named.pickRandom([1, 2, 3, 4, 5])).toBe(oracle.pickRandom([1, 2, 3, 4, 5]));
});

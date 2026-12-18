import * as compat from '@danielsimonjr/mathts-compat';
import * as mathjs from 'mathjs';
import { expect, it } from 'vitest';
import {
  describeValue,
  type SweepLib,
} from '../../parity/oracle-harness/arithmetic-bitwise-sweep.js';
import baseline from '../../../docs/baseline/mathjs-15.3.0-baseline-2026-12-08.json' with { type: 'json' };
import classification from '../../parity/overload-witnesses/unwitnessed-signature-classification-1855.json' with { type: 'json' };
import { oracleSignature } from '../../parity/oracle-harness/oracle-signature.js';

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
 * (c) `seededDeterministic` — `random`, `randomInt`, and `pickRandom`. A shared
 * `randomSeed` makes every one of these 38 keys deterministic. Each key is
 * witnessed below against mathjs 15.3.0. The pool still has no row for them.
 * Drop-in is not blocked on filling `random()`.
 */

const unwitnessed = baseline.unwitnessedSignatures;

it('partitions the 215 unwitnessed signature keys into the three WP1 lists', () => {
  const buckets = [
    classification.noMochaCoverage,
    classification.mochaAlreadyGreen,
    classification.seededDeterministic,
  ];
  const flat = buckets.flat();
  expect(unwitnessed).toHaveLength(215);
  expect(flat).toHaveLength(215);
  expect([...flat].sort()).toEqual([...unwitnessed].sort());
  expect(new Set(flat).size).toBe(215);
  expect(classification.counts).toEqual({
    noMochaCoverage: classification.noMochaCoverage.length,
    mochaAlreadyGreen: classification.mochaAlreadyGreen.length,
    seededDeterministic: classification.seededDeterministic.length,
  });
  expect(classification.counts.noMochaCoverage).toBe(66);
  expect(classification.counts.mochaAlreadyGreen).toBe(111);
  expect(classification.counts.seededDeterministic).toBe(38);
  for (const key of classification.seededDeterministic) {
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
  {
    key: 'evaluate(Array,Object)',
    file: 'test/unit-tests/expression/function/evaluate.test.js',
    note: 'Array forms have no scope argument; Object scopes are string-only',
  },
  {
    key: 'evaluate(Matrix,Object)',
    file: 'test/unit-tests/expression/function/evaluate.test.js',
    note: 'Matrix forms have no scope argument',
  },
  {
    key: 'median(Matrix,number)',
    file: 'test/unit-tests/function/statistics/median.test.js',
    note: '`median([], 2)` is an Array dim; Matrix is called with no dimension',
  },
  {
    key: 'parse(Array,Object)',
    file: 'test/unit-tests/expression/function/parse.test.js',
    note: 'parse(Array) and parse(string, Object); never Array+Object',
  },
  {
    key: 'parse(Matrix,Object)',
    file: 'test/unit-tests/expression/parse.test.js',
    note: 'parse(Matrix) has no options object',
  },
  {
    key: 'prod(Matrix,number)',
    file: 'test/unit-tests/function/statistics/prod.test.js',
    note: '`prod([], 2)` is an Array dim; Matrix is called with no dimension',
  },
  {
    key: 'rationalize(Node,boolean)',
    file: 'test/unit-tests/function/algebra/rationalize.test.js',
    note: 'the boolean detailed flag is always passed with an Object scope',
  },
  {
    key: 'setDifference(Array,Matrix)',
    file: 'test/unit-tests/function/set/setDifference.test.js',
    note: 'Array,Array and Matrix,Matrix only',
  },
  {
    key: 'setDifference(Matrix,Array)',
    file: 'test/unit-tests/function/set/setDifference.test.js',
    note: 'no mixed Matrix+Array',
  },
  {
    key: 'setIntersect(Array,Matrix)',
    file: 'test/unit-tests/function/set/setIntersect.test.js',
    note: 'Array,Array and Matrix,Matrix only',
  },
  {
    key: 'setIntersect(Matrix,Array)',
    file: 'test/unit-tests/function/set/setIntersect.test.js',
    note: 'no mixed Matrix+Array',
  },
  {
    key: 'setIsSubset(Array,Matrix)',
    file: 'test/unit-tests/function/set/setIsSubset.test.js',
    note: 'the file never constructs a Matrix',
  },
  {
    key: 'setIsSubset(Matrix,Array)',
    file: 'test/unit-tests/function/set/setIsSubset.test.js',
    note: 'the file never constructs a Matrix',
  },
  {
    key: 'setIsSubset(Matrix,Matrix)',
    file: 'test/unit-tests/function/set/setIsSubset.test.js',
    note: 'the file never constructs a Matrix',
  },
  {
    key: 'setSize(Matrix)',
    file: 'test/unit-tests/function/set/setSize.test.js',
    note: 'Array only; no Matrix',
  },
  {
    key: 'setSize(Matrix,boolean)',
    file: 'test/unit-tests/function/set/setSize.test.js',
    note: 'the unique flag is Array-only',
  },
  {
    key: 'setSymDifference(Array,Matrix)',
    file: 'test/unit-tests/function/set/setSymDifference.test.js',
    note: 'Array,Array and Matrix,Matrix only',
  },
  {
    key: 'setSymDifference(Matrix,Array)',
    file: 'test/unit-tests/function/set/setSymDifference.test.js',
    note: 'no mixed Matrix+Array',
  },
  {
    key: 'setUnion(Array,Matrix)',
    file: 'test/unit-tests/function/set/setUnion.test.js',
    note: 'Array,Array and Matrix,Matrix only',
  },
  {
    key: 'setUnion(Matrix,Array)',
    file: 'test/unit-tests/function/set/setUnion.test.js',
    note: 'no mixed Matrix+Array',
  },
  {
    key: 'solveODE(function,Array,BigNumber)',
    file: 'test/unit-tests/function/numeric/solveODE.test.js',
    note: '`bignumber(tspan)` stays an Array of BigNumbers, not a scalar BigNumber y0',
  },
  {
    key: 'solveODE(function,Array,BigNumber,Object)',
    file: 'test/unit-tests/function/numeric/solveODE.test.js',
    note: 'no scalar BigNumber y0 with options',
  },
  {
    key: 'solveODE(function,Array,Unit)',
    file: 'test/unit-tests/function/numeric/solveODE.test.js',
    note: 'unit spans are Arrays of Units, not a scalar Unit y0',
  },
  {
    key: 'solveODE(function,Array,Unit,Object)',
    file: 'test/unit-tests/function/numeric/solveODE.test.js',
    note: 'no scalar Unit y0 with options',
  },
  {
    key: 'solveODE(function,Array,number,Object)',
    file: 'test/unit-tests/function/numeric/solveODE.test.js',
    note: 'scalar y0 is called without options; options are called with an Array y0',
  },
  {
    key: 'solveODE(function,Matrix,BigNumber)',
    file: 'test/unit-tests/function/numeric/solveODE.test.js',
    note: 'no Matrix span with a scalar BigNumber y0',
  },
  {
    key: 'solveODE(function,Matrix,BigNumber,Object)',
    file: 'test/unit-tests/function/numeric/solveODE.test.js',
    note: 'no Matrix span with a scalar BigNumber y0 and options',
  },
  {
    key: 'solveODE(function,Matrix,Matrix,Object)',
    file: 'test/unit-tests/function/numeric/solveODE.test.js',
    note: 'Matrix,Matrix is called without an options object',
  },
  {
    key: 'solveODE(function,Matrix,Unit)',
    file: 'test/unit-tests/function/numeric/solveODE.test.js',
    note: 'no Matrix span with a scalar Unit y0',
  },
  {
    key: 'solveODE(function,Matrix,Unit,Object)',
    file: 'test/unit-tests/function/numeric/solveODE.test.js',
    note: 'no Matrix span with a scalar Unit y0 and options',
  },
  {
    key: 'solveODE(function,Matrix,number)',
    file: 'test/unit-tests/function/numeric/solveODE.test.js',
    note: 'scalar y0 is paired with an Array span, not a Matrix span',
  },
  {
    key: 'solveODE(function,Matrix,number,Object)',
    file: 'test/unit-tests/function/numeric/solveODE.test.js',
    note: 'no Matrix span with a scalar number y0 and options',
  },
  {
    key: 'sort(Matrix,function)',
    file: 'test/unit-tests/function/matrix/sort.test.js',
    note: 'a compare function is Array-only; Matrix is called with no compare',
  },
  {
    key: 'sort(Matrix,string)',
    file: 'test/unit-tests/function/matrix/sort.test.js',
    note: "'asc'/'desc'/'natural' is Array-only",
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

const SWEEP_METHODS = [
  'typeOf',
  'bignumber',
  'fraction',
  'complex',
  'unit',
  'matrix',
  'index',
  'parse',
  'lup',
] as const;

function isSweepLib(value: object): value is SweepLib {
  return SWEEP_METHODS.every((name) => typeof Reflect.get(value, name) === 'function');
}

function sweepLib(value: object): SweepLib {
  if (!isSweepLib(value)) {
    throw new Error('surface is missing a sweep method');
  }
  return value;
}

function call(surface: object, name: string, args: unknown[]): Outcome {
  const lib = sweepLib(surface);
  const fn: unknown = Reflect.get(lib, name);
  if (typeof fn !== 'function') throw new Error(`Missing function ${name}`);
  const signature = surface === mathjs ? oracleSignature(fn, args) : undefined;
  try {
    return {
      ok: true,
      value: describeValue(lib, Reflect.apply(fn, lib, args)),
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
  const ode = (_t: number, y: number) => y;
  const span = [0, 0.05] as const;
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
      args: (lib) => [[1, 2], lib.matrix([2, 3])],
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
    {
      key: 'Array,Object',
      name: 'evaluate',
      args: () => [['x+1'], { x: 2 }],
    },
    {
      key: 'Matrix,Object',
      name: 'evaluate',
      args: (lib) => [lib.matrix(['x+1']), { x: 2 }],
    },
    {
      key: 'Matrix,number',
      name: 'median',
      args: (lib) => [lib.matrix([1, 2, 3]), 0],
    },
    {
      key: 'Array,Object',
      name: 'parse',
      args: () => [['1+1'], {}],
    },
    {
      key: 'Matrix,Object',
      name: 'parse',
      args: (lib) => [lib.matrix(['1+1']), {}],
    },
    {
      key: 'Matrix,number',
      name: 'prod',
      args: (lib) => [lib.matrix([1, 2, 3]), 0],
    },
    {
      key: 'Node,boolean',
      name: 'rationalize',
      args: (lib) => [lib.parse('x+1'), true],
    },
    {
      key: 'Array,Matrix',
      name: 'setDifference',
      args: (lib) => [[1, 2, 3], lib.matrix([3, 4])],
    },
    {
      key: 'Matrix,Array',
      name: 'setDifference',
      args: (lib) => [lib.matrix([1, 2, 3]), [3, 4]],
    },
    {
      key: 'Array,Matrix',
      name: 'setIntersect',
      args: (lib) => [[1, 2, 3], lib.matrix([3, 4])],
    },
    {
      key: 'Matrix,Array',
      name: 'setIntersect',
      args: (lib) => [lib.matrix([1, 2, 3]), [3, 4]],
    },
    {
      key: 'Array,Matrix',
      name: 'setIsSubset',
      args: (lib) => [[1, 2], lib.matrix([1, 2, 3])],
    },
    {
      key: 'Matrix,Array',
      name: 'setIsSubset',
      args: (lib) => [lib.matrix([1, 2]), [1, 2, 3]],
    },
    {
      key: 'Matrix,Matrix',
      name: 'setIsSubset',
      args: (lib) => [lib.matrix([1, 2]), lib.matrix([1, 2, 3])],
    },
    {
      key: 'Matrix',
      name: 'setSize',
      args: (lib) => [lib.matrix([1, 1, 2])],
    },
    {
      key: 'Matrix,boolean',
      name: 'setSize',
      args: (lib) => [lib.matrix([1, 1, 2]), true],
    },
    {
      key: 'Array,Matrix',
      name: 'setSymDifference',
      args: (lib) => [[1, 2, 3], lib.matrix([3, 4])],
    },
    {
      key: 'Matrix,Array',
      name: 'setSymDifference',
      args: (lib) => [lib.matrix([1, 2, 3]), [3, 4]],
    },
    {
      key: 'Array,Matrix',
      name: 'setUnion',
      args: (lib) => [[1, 2], lib.matrix([2, 3])],
    },
    {
      key: 'Matrix,Array',
      name: 'setUnion',
      args: (lib) => [lib.matrix([1, 2]), [2, 3]],
    },
    {
      key: 'function,Array,BigNumber',
      name: 'solveODE',
      args: (lib) => [ode, span, lib.bignumber(1)],
    },
    {
      key: 'function,Array,BigNumber,Object',
      name: 'solveODE',
      args: (lib) => [ode, span, lib.bignumber(1), {}],
    },
    {
      key: 'function,Array,Unit',
      name: 'solveODE',
      args: (lib) => [ode, span, lib.unit(1, 's')],
    },
    {
      key: 'function,Array,Unit,Object',
      name: 'solveODE',
      args: (lib) => [ode, span, lib.unit(1, 's'), {}],
    },
    {
      key: 'function,Array,number,Object',
      name: 'solveODE',
      args: () => [ode, span, 1, {}],
    },
    {
      key: 'function,Matrix,BigNumber',
      name: 'solveODE',
      args: (lib) => [ode, lib.matrix(span), lib.bignumber(1)],
    },
    {
      key: 'function,Matrix,BigNumber,Object',
      name: 'solveODE',
      args: (lib) => [ode, lib.matrix(span), lib.bignumber(1), {}],
    },
    {
      key: 'function,Matrix,Matrix,Object',
      name: 'solveODE',
      args: (lib) => [ode, lib.matrix(span), lib.matrix([1]), {}],
    },
    {
      key: 'function,Matrix,Unit',
      name: 'solveODE',
      args: (lib) => [ode, lib.matrix(span), lib.unit(1, 's')],
    },
    {
      key: 'function,Matrix,Unit,Object',
      name: 'solveODE',
      args: (lib) => [ode, lib.matrix(span), lib.unit(1, 's'), {}],
    },
    {
      key: 'function,Matrix,number',
      name: 'solveODE',
      args: (lib) => [ode, lib.matrix(span), 1],
    },
    {
      key: 'function,Matrix,number,Object',
      name: 'solveODE',
      args: (lib) => [ode, lib.matrix(span), 1, {}],
    },
    {
      key: 'Matrix,function',
      name: 'sort',
      args: (lib) => [lib.matrix([5, 10, 1]), compareNumbers],
    },
    {
      key: 'Matrix,string',
      name: 'sort',
      args: (lib) => [lib.matrix([5, 10, 1]), 'asc'],
    },
  ];
  expect(cases.map((entry) => `${entry.name}(${entry.key})`).sort()).toEqual(
    [...classification.noMochaCoverage].sort()
  );
  for (const entry of cases) {
    const outcomes = surfaces.map((surface) =>
      call(surface, entry.name, entry.args(sweepLib(surface)))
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

it('matches mathjs 15.3.0 on every seeded random* signature key', () => {
  const seed = { randomSeed: 'wp1-challenge' };
  const possibles = [1, 2, 3];
  const weights = [1, 1, 1];
  const cases: Array<{
    key: string;
    name: 'random' | 'randomInt' | 'pickRandom';
    args: (lib: SweepLib) => unknown[];
  }> = [
    { key: '', name: 'random', args: () => [] },
    { key: 'number', name: 'random', args: () => [4] },
    { key: 'number,number', name: 'random', args: () => [1, 4] },
    { key: 'Array', name: 'random', args: () => [[2, 2]] },
    { key: 'Matrix', name: 'random', args: (lib) => [lib.matrix([2, 2])] },
    { key: 'Array,number', name: 'random', args: () => [[2], 3] },
    { key: 'Array,number,number', name: 'random', args: () => [[2], 1, 4] },
    { key: 'Matrix,number', name: 'random', args: (lib) => [lib.matrix([2]), 3] },
    { key: 'Matrix,number,number', name: 'random', args: (lib) => [lib.matrix([2]), 1, 4] },
    { key: '', name: 'randomInt', args: () => [] },
    { key: 'number', name: 'randomInt', args: () => [5] },
    { key: 'number,number', name: 'randomInt', args: () => [1, 5] },
    { key: 'bigint', name: 'randomInt', args: () => [10n] },
    { key: 'bigint,bigint', name: 'randomInt', args: () => [1n, 8n] },
    { key: 'Array', name: 'randomInt', args: () => [[2]] },
    { key: 'Array,number', name: 'randomInt', args: () => [[2], 4] },
    { key: 'Array,number,number', name: 'randomInt', args: () => [[2], 1, 4] },
    { key: 'Matrix', name: 'randomInt', args: (lib) => [lib.matrix([2])] },
    { key: 'Matrix,number', name: 'randomInt', args: (lib) => [lib.matrix([2]), 4] },
    { key: 'Matrix,number,number', name: 'randomInt', args: (lib) => [lib.matrix([2]), 1, 4] },
    { key: 'Array', name: 'pickRandom', args: () => [possibles] },
    { key: 'Array,number', name: 'pickRandom', args: () => [possibles, 2] },
    { key: 'Array,Array', name: 'pickRandom', args: () => [possibles, weights] },
    { key: 'Array,Object', name: 'pickRandom', args: () => [possibles, { number: 1 }] },
    { key: 'Array,number,Array', name: 'pickRandom', args: () => [possibles, 1, weights] },
    { key: 'Array,Array,number', name: 'pickRandom', args: () => [possibles, weights, 1] },
    { key: 'Array,Matrix', name: 'pickRandom', args: (lib) => [possibles, lib.matrix(weights)] },
    {
      key: 'Array,Matrix,number',
      name: 'pickRandom',
      args: (lib) => [possibles, lib.matrix(weights), 1],
    },
    {
      key: 'Array,number,Matrix',
      name: 'pickRandom',
      args: (lib) => [possibles, 1, lib.matrix(weights)],
    },
    { key: 'Matrix', name: 'pickRandom', args: (lib) => [lib.matrix(possibles)] },
    { key: 'Matrix,number', name: 'pickRandom', args: (lib) => [lib.matrix(possibles), 1] },
    { key: 'Matrix,Array', name: 'pickRandom', args: (lib) => [lib.matrix(possibles), weights] },
    {
      key: 'Matrix,Array,number',
      name: 'pickRandom',
      args: (lib) => [lib.matrix(possibles), weights, 1],
    },
    {
      key: 'Matrix,Matrix',
      name: 'pickRandom',
      args: (lib) => [lib.matrix(possibles), lib.matrix(weights)],
    },
    {
      key: 'Matrix,Matrix,number',
      name: 'pickRandom',
      args: (lib) => [lib.matrix(possibles), lib.matrix(weights), 1],
    },
    {
      key: 'Matrix,Object',
      name: 'pickRandom',
      args: (lib) => [lib.matrix(possibles), { number: 1 }],
    },
    {
      key: 'Matrix,number,Array',
      name: 'pickRandom',
      args: (lib) => [lib.matrix(possibles), 1, weights],
    },
    {
      key: 'Matrix,number,Matrix',
      name: 'pickRandom',
      args: (lib) => [lib.matrix(possibles), 1, lib.matrix(weights)],
    },
  ];
  expect(cases.map((entry) => `${entry.name}(${entry.key})`).sort()).toEqual(
    [...classification.seededDeterministic].sort()
  );
  for (const entry of cases) {
    const oracle = mathjs.create(mathjs.all, seed);
    const named = compat.create(compat.all, seed);
    const instance = compat.create(compat.all, seed);
    const oracleArgs = entry.args(sweepLib(oracle));
    const label = `${entry.name}(${entry.key})`;
    expect(oracleSignature(Reflect.get(oracle, entry.name), oracleArgs), label).toBe(entry.key);
    const outcomes = [oracle, named, instance].map((surface, index) =>
      call(surface, entry.name, index === 0 ? oracleArgs : entry.args(sweepLib(surface)))
    );
    expect(outcomes[1], label).toEqual({ ...outcomes[0], signature: undefined });
    expect(outcomes[2], label).toEqual({ ...outcomes[0], signature: undefined });
  }
});

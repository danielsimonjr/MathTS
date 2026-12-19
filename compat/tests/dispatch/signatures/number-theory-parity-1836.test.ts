import { properties } from '../../parity/runtime.js';
/**
 * `gcd`, `lcm`, `xgcd` and `invmod` against the REAL mathjs 15.3.0 package (#1785, #1836).
 *
 * The oracle is the `mathjs` devDependency itself, never a MathTS module: every case runs
 * the same call on `mathjs` and on compat and compares the result (type, formatted value,
 * element types) or the thrown error (name, message, class).
 *
 * What it pins: mathjs has no bigint signature for `gcd` and `lcm`, so a bigint converts to a
 * number first (`gcd(12n, 8n)` is the number `4`, and a bigint outside the safe-integer
 * range is a `TypeError`); Fraction never mixes with BigNumber; a nested collection is an
 * `ArgumentsError`; a failing element of a matrix operand keeps its own error.
 */
import { describe, expect, it } from 'vitest';
import * as oracle from 'mathjs';
import * as compat from '../../../src/index.js';

/** The part of a math namespace or instance that the cases use. */
interface MathLike {
  [name: string]: unknown;
}

type Call = (...args: unknown[]) => unknown;

function fn(math: MathLike, name: string): Call {
  const value = math[name];
  if (typeof value !== 'function') throw new Error(`${name} is not a function`);
  return value as Call;
}

function describeValue(math: MathLike, value: unknown): string {
  const typeOf = fn(math, 'typeOf');
  const format = fn(math, 'format');
  let elements = '';
  if (Array.isArray(value)) {
    elements = (value.flat(9) as unknown[]).map((entry) => String(typeOf(entry))).join(',');
  } else if (fn(math, 'isMatrix')(value) === true) {
    const matrix = value as { storage(): string; toArray(): unknown[] };
    elements = `${matrix.storage()}:${(matrix.toArray().flat(9) as unknown[])
      .map((entry) => String(typeOf(entry)))
      .join(',')}`;
  }
  return `${String(typeOf(value))}|${String(format(value))}|${elements}`;
}

/** The observable outcome of a call: the value, or the error that mathjs users can catch. */
function outcome(math: MathLike, run: (math: MathLike) => unknown): string {
  try {
    return describeValue(math, run(math));
  } catch (error) {
    if (!(error instanceof Error)) return `THROW ${String(error)}`;
    const ArgumentsError = math.ArgumentsError as new (...args: never[]) => Error;
    return [
      `THROW ${error.name}`,
      error.message,
      `TypeError=${error instanceof TypeError}`,
      `ArgumentsError=${error instanceof ArgumentsError}`,
    ].join('|');
  }
}

const oracleInstance = properties(oracle.create(oracle.all));
const compatInstance = compat.create(compat.all) as MathLike;
const oracleNamed = oracle as MathLike;
const compatNamed = compat as MathLike;

const SURFACES: ReadonlyArray<[string, MathLike, MathLike]> = [
  ['create(all)', oracleInstance, compatInstance],
  ['named exports', oracleNamed, compatNamed],
];

type Operand = (math: MathLike) => unknown;

const big =
  (value: number | string): Operand =>
  (math) =>
    fn(math, 'bignumber')(value);
const frac =
  (...value: number[]): Operand =>
  (math) =>
    fn(math, 'fraction')(...value);

/** Operands that `gcd` and `lcm` accept, one of each kind that dispatch tells apart. */
const SCALARS: Record<string, Operand> = {
  '7': () => 7,
  '3': () => 3,
  '-4': () => -4,
  '0': () => 0,
  '2.5': () => 2.5,
  '7n': () => 7n,
  '3n': () => 3n,
  '-4n': () => -4n,
  '0n': () => 0n,
  'bignumber(7)': big(7),
  'bignumber(3)': big(3),
  'bignumber(0)': big(0),
  'bignumber(2.5)': big(2.5),
  'fraction(7)': frac(7),
  'fraction(3)': frac(3),
  'fraction(5,2)': frac(5, 2),
  'fraction(0)': frac(0),
  true: () => true,
  false: () => false,
  '"7"': () => '7',
  '"3"': () => '3',
};

const COLLECTIONS: Record<string, Operand> = {
  '[7,9]': () => [7, 9],
  '[7n,9n]': () => [7n, 9n],
  '[fraction(7),fraction(9)]': (math) => [frac(7)(math), frac(9)(math)],
  '[bignumber(7),bignumber(9)]': (math) => [big(7)(math), big(9)(math)],
  'matrix([7,9])': (math) => fn(math, 'matrix')([7, 9]),
  'sparse([[7,9]])': (math) => fn(math, 'sparse')([[7, 9]]),
  '[[7,9]]': () => [[7, 9]],
};

function expectSameOutcome(
  label: string,
  run: (math: MathLike) => unknown,
  oracleMath: MathLike,
  compatMath: MathLike
): void {
  expect(`${label} => ${outcome(compatMath, run)}`).toBe(`${label} => ${outcome(oracleMath, run)}`);
}

describe('number theory parity with the real mathjs 15.3.0 (#1785, #1836)', () => {
  it('the oracle is the mathjs package at 15.3.0, not a MathTS module', () => {
    expect(oracle.version).toBe('15.3.0');
    expect(oracle.gcd).not.toBe(compat.gcd);
    expect(oracle.create).not.toBe(compat.create);
  });

  describe.each(SURFACES)('%s', (_surface, oracleMath, compatMath) => {
    it.each(['gcd', 'lcm'])('%s: every pair of scalar and collection operands', (name) => {
      const operands = { ...SCALARS, ...COLLECTIONS };
      let pairs = 0;
      for (const [left, a] of Object.entries(operands)) {
        for (const [right, b] of Object.entries(operands)) {
          pairs++;
          expectSameOutcome(
            `${name}(${left}, ${right})`,
            (math) => fn(math, name)(a(math), b(math)),
            oracleMath,
            compatMath
          );
        }
      }
      expect(pairs).toBe(28 * 28);
    });

    it.each(['xgcd', 'invmod'])('%s: every pair of scalar operands', (name) => {
      let pairs = 0;
      for (const [left, a] of Object.entries(SCALARS)) {
        for (const [right, b] of Object.entries(SCALARS)) {
          pairs++;
          expectSameOutcome(
            `${name}(${left}, ${right})`,
            (math) => fn(math, name)(a(math), b(math)),
            oracleMath,
            compatMath
          );
        }
      }
      expect(pairs).toBe(21 * 21);
    });

    const CASES: Record<string, (math: MathLike) => unknown> = {
      // bigint: mathjs converts to number first
      'gcd(12n, 8n)': (m) => fn(m, 'gcd')(12n, 8n),
      'gcd(25n, 15n, -10n, 30n)': (m) => fn(m, 'gcd')(25n, 15n, -10n, 30n),
      'gcd(12n, 8)': (m) => fn(m, 'gcd')(12n, 8),
      'gcd(8, 12n)': (m) => fn(m, 'gcd')(8, 12n),
      'gcd(12n, "8")': (m) => fn(m, 'gcd')(12n, '8'),
      'gcd(12n, true)': (m) => fn(m, 'gcd')(12n, true),
      'gcd(0n, 0n)': (m) => fn(m, 'gcd')(0n, 0n),
      'gcd([12n, 8n])': (m) => fn(m, 'gcd')([12n, 8n]),
      'gcd([8n, 12n, 4n])': (m) => fn(m, 'gcd')([8n, 12n, 4n]),
      'gcd([[8n, 12n, 4n]])': (m) => fn(m, 'gcd')([[8n, 12n, 4n]]),
      'gcd(matrix([8n, 12n, 4n]))': (m) => fn(m, 'gcd')(fn(m, 'matrix')([8n, 12n, 4n])),
      'gcd([12n, 8n], 4n)': (m) => fn(m, 'gcd')([12n, 8n], 4n),
      'gcd(matrix([8n, 12n]), matrix([4n, 8n]))': (m) =>
        fn(m, 'gcd')(fn(m, 'matrix')([8n, 12n]), fn(m, 'matrix')([4n, 8n])),
      'gcd([8n, bignumber(16)], [4n, 4n])': (m) => fn(m, 'gcd')([8n, big(16)(m)], [4n, 4n]),
      'lcm(4n, 6n)': (m) => fn(m, 'lcm')(4n, 6n),
      'lcm(4n, 6)': (m) => fn(m, 'lcm')(4n, 6),
      'lcm(4n, "6")': (m) => fn(m, 'lcm')(4n, '6'),
      'lcm(4n, true)': (m) => fn(m, 'lcm')(4n, true),
      'lcm(4n, 6n, 8n)': (m) => fn(m, 'lcm')(4n, 6n, 8n),
      'lcm(0n, 5n)': (m) => fn(m, 'lcm')(0n, 5n),
      'lcm(-4n, 6n)': (m) => fn(m, 'lcm')(-4n, 6n),
      'lcm(2n ** 40n, 3n ** 30n)': (m) => fn(m, 'lcm')(2n ** 40n, 3n ** 30n),
      'lcm([4n, 6n], [6n, 8n])': (m) => fn(m, 'lcm')([4n, 6n], [6n, 8n]),
      'lcm([4n, bignumber(16)], [6n, 6n])': (m) => fn(m, 'lcm')([4n, big(16)(m)], [6n, 6n]),
      // bigint outside the safe-integer range
      'gcd(2n ** 70n, 2n ** 65n)': (m) => fn(m, 'gcd')(2n ** 70n, 2n ** 65n),
      'gcd(2n ** 70n, 8)': (m) => fn(m, 'gcd')(2n ** 70n, 8),
      'gcd(-(2n ** 70n), 8)': (m) => fn(m, 'gcd')(-(2n ** 70n), 8),
      'gcd(bignumber(16), 2n ** 70n, 4n)': (m) => fn(m, 'gcd')(big(16)(m), 2n ** 70n, 4n),
      'lcm(2n ** 70n, 2n ** 65n)': (m) => fn(m, 'lcm')(2n ** 70n, 2n ** 65n),
      // a bigint keeps its exact value next to a BigNumber or a Fraction
      'gcd(bignumber(2^70), 2n ** 70n)': (m) =>
        fn(m, 'gcd')(big('1180591620717411303424')(m), 2n ** 70n),
      'gcd(2n ** 70n, fraction(8))': (m) => fn(m, 'gcd')(2n ** 70n, frac(8)(m)),
      'lcm(bignumber(16), 2n ** 70n)': (m) => fn(m, 'lcm')(big(16)(m), 2n ** 70n),
      // Fraction never mixes with BigNumber
      'gcd(fraction(12), bignumber(8))': (m) => fn(m, 'gcd')(frac(12)(m), big(8)(m)),
      'gcd(8n, bignumber(16), fraction(4))': (m) => fn(m, 'gcd')(8n, big(16)(m), frac(4)(m)),
      'gcd([fraction(8), bignumber(4)])': (m) => fn(m, 'gcd')([frac(8)(m), big(4)(m)]),
      'gcd([fraction(8), fraction(6)], [bignumber(16), 4n])': (m) =>
        fn(m, 'gcd')([frac(8)(m), frac(6)(m)], [big(16)(m), 4n]),
      'lcm(fraction(4), bignumber(6))': (m) => fn(m, 'lcm')(frac(4)(m), big(6)(m)),
      'lcm(4n, bignumber(6), fraction(8))': (m) => fn(m, 'lcm')(4n, big(6)(m), frac(8)(m)),
      'lcm([fraction(8)], [bignumber(16)])': (m) => fn(m, 'lcm')([frac(8)(m)], [big(16)(m)]),
      'xgcd(fraction(36), 163)': (m) => fn(m, 'xgcd')(frac(36)(m), 163),
      'xgcd(fraction(36), fraction(163))': (m) => fn(m, 'xgcd')(frac(36)(m), frac(163)(m)),
      'xgcd(bignumber(163), fraction(36))': (m) => fn(m, 'xgcd')(big(163)(m), frac(36)(m)),
      'xgcd(fraction(1, 2), 3)': (m) => fn(m, 'xgcd')(frac(1, 2)(m), 3),
      'invmod(fraction(7), 5)': (m) => fn(m, 'invmod')(frac(7)(m), 5),
      'invmod(fraction(7), bignumber(5))': (m) => fn(m, 'invmod')(frac(7)(m), big(5)(m)),
      // variadic folds and their conversions
      'gcd(12, 8, 6)': (m) => fn(m, 'gcd')(12, 8, 6),
      'gcd(bignumber(16), 8n, 4n)': (m) => fn(m, 'gcd')(big(16)(m), 8n, 4n),
      'gcd(fraction(16), 8n, 4n)': (m) => fn(m, 'gcd')(frac(16)(m), 8n, 4n),
      'gcd(8n, 4n, fraction(16))': (m) => fn(m, 'gcd')(8n, 4n, frac(16)(m)),
      'gcd(8n, 4n, bignumber(16))': (m) => fn(m, 'gcd')(8n, 4n, big(16)(m)),
      'gcd(12, [8, 6], 4)': (m) => fn(m, 'gcd')(12, [8, 6], 4),
      'gcd(1, 2, [3])': (m) => fn(m, 'gcd')(1, 2, [3]),
      'lcm(4, 6, 8)': (m) => fn(m, 'lcm')(4, 6, 8),
      'lcm(4n, 6n, fraction(8))': (m) => fn(m, 'lcm')(4n, 6n, frac(8)(m)),
      'lcm(4n, 6n, bignumber(8))': (m) => fn(m, 'lcm')(4n, 6n, big(8)(m)),
      // arity and nesting errors
      'gcd()': (m) => fn(m, 'gcd')(),
      'gcd(2)': (m) => fn(m, 'gcd')(2),
      'gcd([])': (m) => fn(m, 'gcd')([]),
      'gcd([5])': (m) => fn(m, 'gcd')([5]),
      'gcd([[12, 8]])': (m) => fn(m, 'gcd')([[12, 8]]),
      'gcd([[12], [8]])': (m) => fn(m, 'gcd')([[12], [8]]),
      'gcd([[1, 2], [3, 4]])': (m) =>
        fn(
          m,
          'gcd'
        )([
          [1, 2],
          [3, 4],
        ]),
      'gcd(matrix([[1, 2], [3, 4]]))': (m) =>
        fn(
          m,
          'gcd'
        )(
          fn(
            m,
            'matrix'
          )([
            [1, 2],
            [3, 4],
          ])
        ),
      'gcd([12, 8], [4, 6, 2])': (m) => fn(m, 'gcd')([12, 8], [4, 6, 2]),
      'lcm()': (m) => fn(m, 'lcm')(),
      'lcm(4)': (m) => fn(m, 'lcm')(4),
      'lcm([4, 6])': (m) => fn(m, 'lcm')([4, 6]),
      'lcm([4, 6], [1, 2, 3])': (m) => fn(m, 'lcm')([4, 6], [1, 2, 3]),
      // unsupported types
      'gcd(complex(1, 2), 2)': (m) => fn(m, 'gcd')(fn(m, 'complex')(1, 2), 2),
      'gcd(unit("5 cm"), 2)': (m) => fn(m, 'gcd')(fn(m, 'unit')('5 cm'), 2),
      'gcd(1, 2, complex(1, 1))': (m) => fn(m, 'gcd')(1, 2, fn(m, 'complex')(1, 1)),
      'gcd(1n, 2n, complex(1, 1))': (m) => fn(m, 'gcd')(1n, 2n, fn(m, 'complex')(1, 1)),
      'lcm(complex(1, 2), 2)': (m) => fn(m, 'lcm')(fn(m, 'complex')(1, 2), 2),
      'lcm(1, 2, complex(1, 1))': (m) => fn(m, 'lcm')(1, 2, fn(m, 'complex')(1, 1)),
      'xgcd([1], 2)': (m) => fn(m, 'xgcd')([1], 2),
      // a failing element of a matrix operand keeps its own error
      'gcd(matrix([7, 9]), 2.5)': (m) => fn(m, 'gcd')(fn(m, 'matrix')([7, 9]), 2.5),
      'gcd(2.5, matrix([7, 9]))': (m) => fn(m, 'gcd')(2.5, fn(m, 'matrix')([7, 9])),
      'gcd(matrix([7, 9]), complex(1, 1))': (m) =>
        fn(m, 'gcd')(fn(m, 'matrix')([7, 9]), fn(m, 'complex')(1, 1)),
      'gcd(complex(1, 1), matrix([7, 9]))': (m) =>
        fn(m, 'gcd')(fn(m, 'complex')(1, 1), fn(m, 'matrix')([7, 9])),
      'gcd(sparse([[7, 9]]), 2.5)': (m) => fn(m, 'gcd')(fn(m, 'sparse')([[7, 9]]), 2.5),
      'gcd(matrix([7, 9]), [1.5, 2])': (m) => fn(m, 'gcd')(fn(m, 'matrix')([7, 9]), [1.5, 2]),
      'lcm(matrix([7, 9]), 2.5)': (m) => fn(m, 'lcm')(fn(m, 'matrix')([7, 9]), 2.5),
      'lcm(2.5, matrix([7, 9]))': (m) => fn(m, 'lcm')(2.5, fn(m, 'matrix')([7, 9])),
      // matrix storage of the result
      'gcd(sparse([[12, 8]]), 4)': (m) => fn(m, 'gcd')(fn(m, 'sparse')([[12, 8]]), 4),
      'gcd(sparse, sparse)': (m) =>
        fn(m, 'gcd')(fn(m, 'sparse')([[12, 8]]), fn(m, 'sparse')([[4, 6]])),
      'gcd(sparse, dense)': (m) =>
        fn(m, 'gcd')(fn(m, 'sparse')([[12, 8]]), fn(m, 'matrix')([[4, 6]])),
      'lcm(sparse([[4, 6]]), 3)': (m) => fn(m, 'lcm')(fn(m, 'sparse')([[4, 6]]), 3),
      'lcm(sparse, sparse)': (m) =>
        fn(m, 'lcm')(fn(m, 'sparse')([[4, 6]]), fn(m, 'sparse')([[6, 8]])),
      'lcm(sparse, dense)': (m) =>
        fn(m, 'lcm')(fn(m, 'sparse')([[4, 6]]), fn(m, 'matrix')([[6, 8]])),
      'lcm(sparse([[8, 12]]), 4n)': (m) => fn(m, 'lcm')(fn(m, 'sparse')([[8, 12]]), 4n),
      // xgcd and invmod
      'xgcd(36, 163)': (m) => fn(m, 'xgcd')(36, 163),
      'xgcd(36n, 163n)': (m) => fn(m, 'xgcd')(36n, 163n),
      'xgcd(36n, 163)': (m) => fn(m, 'xgcd')(36n, 163),
      'xgcd(2n ** 70n, 3n)': (m) => fn(m, 'xgcd')(2n ** 70n, 3n),
      'xgcd(bignumber(36), bignumber(163))': (m) => fn(m, 'xgcd')(big(36)(m), big(163)(m)),
      'xgcd(bignumber(36), 163)': (m) => fn(m, 'xgcd')(big(36)(m), 163),
      'xgcd("36", "163")': (m) => fn(m, 'xgcd')('36', '163'),
      'xgcd(1.5, 2)': (m) => fn(m, 'xgcd')(1.5, 2),
      'xgcd(-4, 6)': (m) => fn(m, 'xgcd')(-4, 6),
      'xgcd(0, 0)': (m) => fn(m, 'xgcd')(0, 0),
      'invmod(7, 5)': (m) => fn(m, 'invmod')(7, 5),
      'invmod(7n, 5n)': (m) => fn(m, 'invmod')(7n, 5n),
      'invmod(7n, 5)': (m) => fn(m, 'invmod')(7n, 5),
      'invmod(2n ** 70n, 5n)': (m) => fn(m, 'invmod')(2n ** 70n, 5n),
      'invmod(bignumber(7), bignumber(5))': (m) => fn(m, 'invmod')(big(7)(m), big(5)(m)),
      'invmod(2, 4)': (m) => fn(m, 'invmod')(2, 4),
      'invmod(7, 0)': (m) => fn(m, 'invmod')(7, 0),
      'invmod(1.5, 4)': (m) => fn(m, 'invmod')(1.5, 4),
    };

    it.each(Object.keys(CASES))('%s', (label) => {
      expectSameOutcome(label, CASES[label], oracleMath, compatMath);
    });
  });

  describe('expression parser and chain', () => {
    const EXPRESSIONS = [
      'gcd(12, 8)',
      'gcd(bigint(12), bigint(8))',
      'gcd(bigint(25), bigint(15), bigint(-10))',
      'gcd(fraction(12), bignumber(8))',
      'gcd([[1, 2], [3, 4]])',
      'gcd([12, 8], [4, 6])',
      'lcm(4, 6)',
      'lcm(bigint(4), bigint(6))',
      'lcm(fraction(4), bignumber(6))',
      'xgcd(36, 163)',
      'invmod(7, 5)',
      'invmod(fraction(7), 5)',
    ];

    it.each(EXPRESSIONS)('evaluate(%s)', (expression) => {
      expectSameOutcome(
        expression,
        (m) => fn(m, 'evaluate')(expression),
        oracleInstance,
        compatInstance
      );
    });

    it('chain(12n).gcd(8n) and chain(4n).lcm(6n) are numbers', () => {
      interface Chain {
        gcd(value: unknown): Chain;
        lcm(value: unknown): Chain;
        done(): unknown;
      }
      const chain = (m: MathLike, value: unknown): Chain => fn(m, 'chain')(value) as Chain;
      expectSameOutcome(
        'chain gcd',
        (m) => chain(m, 12n).gcd(8n).done(),
        oracleInstance,
        compatInstance
      );
      expectSameOutcome(
        'chain lcm',
        (m) => chain(m, 4n).lcm(6n).done(),
        oracleInstance,
        compatInstance
      );
      expect(chain(compatInstance, 12n).gcd(8n).done()).toBe(4);
      expect(chain(compatInstance, 4n).lcm(6n).done()).toBe(12);
    });
  });

  it('the instance member and the named export are one function', () => {
    expect(compatInstance.gcd).toBeTypeOf('function');
    expect(compat.gcd(12n, 8n)).toBe(4);
    expect(compat.lcm(4n, 6n)).toBe(12);
    expect(fn(compatInstance, 'gcd')(12n, 8n)).toBe(4);
    expect(fn(compatInstance, 'lcm')(4n, 6n)).toBe(12);
  });
});

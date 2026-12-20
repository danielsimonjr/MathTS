/**
 * #1779 — fraction.js surface: `toString`, `valueOf`, `toJSON`, `fraction()`, and replacer.
 */
import { requireMembers } from '../helpers/runtime-surface.js';
import { describe, expect, it } from 'vitest';
import { Fraction as CoreFraction } from '@danielsimonjr/mathts-core';
import {
  create,
  all,
  fraction,
  bignumber,
  replacer,
  reviver,
  type CompatFractionValue,
} from '../../src/index.js';
import { isCompatFractionValue } from '../../src/fraction/fraction-class.js';
import { isSparseStructuralZero } from '../../src/matrix/sparse-structural-zero.js';
import FractionJS from 'fraction.js';
import { create as createMathjs, all as mathjsAll } from 'mathjs';

const mathjsOracle = createMathjs(mathjsAll);

const math = create(all);

type FractionFields = { s: bigint | number; n: bigint | number; d: bigint | number };

function equalFraction(a: FractionFields, b: FractionFields): void {
  expect(a.s).toBe(b.s);
  expect(a.n).toBe(b.n);
  expect(a.d).toBe(b.d);
}

it('exposes the MathJS names on the fraction factory and JSON replacer', () => {
  expect(fraction.name).toBe(mathjsOracle.fraction.name);
  expect(replacer.name).toBe(mathjsOracle.replacer.name);
});

describe('#1779 Fraction type', () => {
  it('valueOf on fraction(1, 2)', () => {
    expect(math.fraction(1, 2).valueOf()).toBe(0.5);
  });

  it('toJSON uses string n and d', () => {
    expect((new math.Fraction(0.375) as CompatFractionValue).toJSON()).toEqual({
      mathjs: 'Fraction',
      n: '3',
      d: '8',
    });
    expect((new math.Fraction(-0.375) as CompatFractionValue).toJSON()).toEqual({
      mathjs: 'Fraction',
      n: '-3',
      d: '8',
    });
  });

  it('fromJSON decimal toString', () => {
    expect(math.Fraction.fromJSON({ n: 3, d: 8 }).toString()).toBe('0.375');
    expect(math.Fraction.fromJSON({ n: -3, d: 8 }).toString()).toBe('-0.375');
    expect(math.Fraction.fromJSON({ n: 3, d: -8 }).toString()).toBe('-0.375');
  });
});

describe('#1779 fraction()', () => {
  it('creates rationals matching fraction.js', () => {
    equalFraction(math.fraction(1, 3), new FractionJS(1, 3));
    equalFraction(math.fraction(0.3), new FractionJS(0.3));
    equalFraction(math.fraction('1/3'), new FractionJS(1, 3));
    equalFraction(math.fraction({ n: 1, d: 3 }) as CompatFractionValue, new FractionJS(1, 3));
    equalFraction(math.fraction(null) as CompatFractionValue, new FractionJS(0));
  });

  it('approximates pi like mathjs', () => {
    equalFraction(math.fraction(math.pi) as CompatFractionValue, new FractionJS(11985110, 3814979));
  });

  it('rejects non-integer two-arg quotient', () => {
    expect(() => math.fraction(4, 5.1)).toThrow(/Parameters must be integer/);
    expect(() => math.fraction(62.8, 10)).toThrow(/Parameters must be integer/);
    expect(() => math.fraction(Infinity, 3)).toThrow(/Parameters must be integer/);
  });

  it('matches MathJS rejections of BigNumber and Fraction quotient operands', () => {
    const outcome = (fn: (...args: never[]) => unknown, args: unknown[]) => {
      try {
        Reflect.apply(fn, undefined, args);
      } catch (error) {
        if (!(error instanceof TypeError)) throw error;
        return { message: error.message, data: Reflect.get(error, 'data') };
      }
      throw new Error('Expected an invalid fraction quotient');
    };
    const expected = mathjsOracle.fraction;
    for (const [actual, decimal] of [
      [fraction, bignumber],
      [math.fraction, math.bignumber],
    ] as const) {
      const candidate = decimal(2);
      const reference = mathjsOracle.bignumber(2);
      expect(outcome(actual, [candidate, 3])).toEqual(outcome(expected, [reference, 3]));
      expect(outcome(actual, [2, candidate])).toEqual(outcome(expected, [2, reference]));
      expect(outcome(actual, [candidate, candidate])).toEqual(
        outcome(expected, [reference, reference])
      );
      expect(outcome(actual, [actual(2), 3])).toEqual(outcome(expected, [expected(2), 3]));
    }
    const configured = create(all, { number: 'BigNumber' });
    const configuredOracle = createMathjs(mathjsAll, { number: 'BigNumber' });
    expect(outcome(configured.evaluate, ['num(fraction(2, 3))'])).toEqual(
      outcome(configuredOracle.evaluate, ['num(fraction(2, 3))'])
    );
  });

  it('converts BigNumber and bigint', () => {
    const b = math.bignumber(2).div(3);
    equalFraction(
      math.fraction(b),
      new FractionJS('0.6666666666666666666666666666666666666666666666666666666666666667')
    );
    equalFraction(math.fraction(42), new FractionJS(42));
    equalFraction(math.fraction(42n), new FractionJS(42));
    equalFraction(math.fraction(1n, 3n), new FractionJS(1, 3));
  });

  it('converts unit magnitudes', () => {
    equalFraction(
      (math.fraction(math.unit(0.5, 'cm')) as { toNumeric: (u: string) => unknown }).toNumeric(
        'cm'
      ) as CompatFractionValue,
      new FractionJS(1, 2)
    );
    equalFraction(
      (
        math.fraction(math.unit(math.bignumber(0.5), 'cm')) as { toNumeric: (u: string) => unknown }
      ).toNumeric('cm') as CompatFractionValue,
      new FractionJS(1, 2)
    );
    equalFraction(
      (math.fraction(math.unit(10, 'inch')) as { toNumeric: (u: string) => unknown }).toNumeric(
        'cm'
      ) as CompatFractionValue,
      new FractionJS(127, 5)
    );
  });

  it('maps arrays and matrices', () => {
    const arr = math.fraction([0.2, 0.25, 0.125]) as CompatFractionValue[];
    expect(Array.isArray(arr)).toBe(true);
    equalFraction(arr[0] as CompatFractionValue, new FractionJS(1, 5));
    equalFraction(arr[1] as CompatFractionValue, new FractionJS(1, 4));
    equalFraction(arr[2] as CompatFractionValue, new FractionJS(1, 8));

    const mat = math.fraction(math.matrix([0.2, 0.25, 0.125])) as ReturnType<typeof math.matrix>;
    const rows = mat.toArray() as CompatFractionValue[];
    equalFraction(rows[0] as CompatFractionValue, new FractionJS(1, 5));
  });
});

describe('#1779 replacer', () => {
  it('stringifies Fraction with string n/d', () => {
    const b = new math.Fraction(0.375);
    const json = '{"mathjs":"Fraction","n":"3","d":"8"}';
    expect(JSON.stringify(b)).toBe(json);
    expect(JSON.stringify(b, replacer)).toBe(json);
  });
});

describe('#1779 reviver', () => {
  it('revives v5 string and v4 number Fraction JSON to compat MathjsFraction', () => {
    const v5 = JSON.parse(
      '{"mathjs":"Fraction","n":"3","d":"8"}',
      math.reviver
    ) as CompatFractionValue;
    expect(v5).toBeInstanceOf(math.Fraction);
    expect(isCompatFractionValue(v5)).toBe(true);
    equalFraction(v5, new FractionJS(3, 8));

    const v4 = JSON.parse('{"mathjs":"Fraction","n":3,"d":8}', math.reviver) as CompatFractionValue;
    expect(v4).toBeInstanceOf(math.Fraction);
    equalFraction(v4, new FractionJS(3, 8));

    const neg = JSON.parse(
      '{"mathjs":"Fraction","n":"-3","d":"8"}',
      reviver
    ) as CompatFractionValue;
    expect(neg).toBeInstanceOf(math.Fraction);
    equalFraction(neg, new FractionJS(-3, 8));
  });
});

describe('#1779 core Fraction prototype isolation', () => {
  it('does not mutate native core Fraction instances or crash on compat predicates', () => {
    const coreFrac = new CoreFraction(1, 3);
    expect(isCompatFractionValue(coreFrac)).toBe(false);
    expect(isCompatFractionValue(null)).toBe(false);
    expect(isCompatFractionValue(42)).toBe(false);
    expect(coreFrac.toString()).toBe('0.(3)');
    expect(CoreFraction.prototype.toJSON.name).toBe('toJSON');
    expect(math.isPositive(coreFrac)).toBe(true);
    expect(math.isNegative(new CoreFraction(-1, 3))).toBe(true);
    expect(math.isZero(new CoreFraction(0, 1))).toBe(true);
    expect(math.isInteger(new CoreFraction(2, 1))).toBe(true);
  });
});

describe('#1779 isPrime on Fraction', () => {
  it('throws TypeError matching mathjs 15.3.0 on Fraction input', () => {
    expect(() => math.isPrime(math.fraction(7, 1))).toThrow(
      /Cannot implicitly convert a Fraction to BigNumber/
    );
    expect(math.isPrime(7)).toBe(true);
    expect(math.isPrime(4)).toBe(false);
  });
});

describe('#1779 unit with Fraction formatting', () => {
  it('formats unit magnitudes as ratios matching mathjs 15.3.0', () => {
    const u1 = math.fraction(math.unit('2 m')) as {
      toString(): string;
      valueOf(): string;
      format(opts?: unknown): string;
    };
    expect(u1.toString()).toBe('2/1 m');
    expect(u1.valueOf()).toBe('2/1 m');
    expect(u1.format({ fraction: 'decimal' })).toBe('2 m');

    expect((math.fraction(math.unit(0.5, 'cm')) as { toString(): string }).toString()).toBe(
      '1/2 cm'
    );
    expect((math.fraction(math.unit(-1.5, 'm')) as { toString(): string }).toString()).toBe(
      '-3/2 m'
    );
  });
});

describe('#1779 fraction helpers and edge cases', () => {
  it('covers fraction() null, non-finite, passthrough, and sparse matrix', () => {
    equalFraction(math.fraction(null) as CompatFractionValue, new FractionJS(0));
    expect(() => math.fraction(NaN)).toThrow(/cannot be represented as a fraction/);
    expect(() => math.fraction(Infinity)).toThrow(/cannot be represented as a fraction/);

    const existing = math.fraction(2, 5);
    expect(math.fraction(existing)).toBe(existing);

    const sparse = math.sparse([
      [0.5, 0],
      [0, 0.25],
    ]);
    const mapped = math.fraction(sparse) as ReturnType<typeof math.sparse>;
    expect(mapped.size()).toEqual([2, 2]);
  });

  it('covers fraction.js sign, denominator, equals, and mul', () => {
    const f = math.fraction(-3, 4);
    expect(f.s * f.n).toBe(-3n);
    expect(f.d).toBe(4n);
    expect(Reflect.get(f, 'numerator')).toBeUndefined();
    const fCompat = f as CompatFractionValue & {
      equals(y: unknown): boolean;
      mul(y: unknown): CompatFractionValue;
    };
    expect(fCompat.equals(new CoreFraction(-3, 4))).toBe(true);
    expect(fCompat.equals(new CoreFraction(1, 4))).toBe(false);
    expect(fCompat.equals({ invalid: true })).toBe(false);
    equalFraction(fCompat.mul(math.fraction(2, 3)), new FractionJS(-1, 2));
  });

  it('covers equal, unary predicates, fix, and multiplyScalar on fractions', () => {
    expect(math.equal(math.fraction(1, 2), 0.5)).toBe(true);
    expect(math.equal(0.5, math.fraction(1, 2))).toBe(true);
    expect(math.equal(math.fraction(1, 2), math.fraction(2, 4))).toBe(true);

    expect(math.isPositive([math.fraction(1, 2), math.fraction(-1, 2)])).toEqual([true, false]);
    expect(math.isNegative([math.fraction(1, 2), math.fraction(-1, 2)])).toEqual([false, true]);
    expect(math.isInteger([math.fraction(2, 1), math.fraction(1, 2)])).toEqual([true, false]);
    expect(math.isZero([math.fraction(0, 1), math.fraction(1, 2)])).toEqual([true, false]);

    equalFraction(math.fix(math.fraction(3, 2)) as CompatFractionValue, new FractionJS(1));
    equalFraction(math.fix(math.fraction(-3, 2)) as CompatFractionValue, new FractionJS(-1));
    equalFraction(math.fix(math.fraction(1, 3), 2) as CompatFractionValue, new FractionJS(33, 100));
    equalFraction(
      math.fix(math.fraction(1, 3), 2n) as CompatFractionValue,
      new FractionJS(33, 100)
    );
    // #1787: a non-integer digit count throws the error of mathjs 15.3.0 (the oracle), the
    // RangeError of its bigint conversion; the earlier shim threw "Not an integer".
    const fixError = (L: typeof math | typeof mathjsOracle): string => {
      try {
        (L.fix as (x: unknown, n: unknown) => unknown)(L.fraction(1, 3), 1.5);
      } catch (error) {
        return `${(error as Error).constructor.name}: ${(error as Error).message}`;
      }
      return 'returned';
    };
    expect(fixError(math)).toBe(fixError(mathjsOracle));
    expect(fixError(math)).toMatch(/^RangeError: /);
    const fixedArr = math.fix([math.fraction(3, 2), math.fraction(-3, 2)]) as CompatFractionValue[];
    equalFraction(fixedArr[0] as CompatFractionValue, new FractionJS(1));
    equalFraction(fixedArr[1] as CompatFractionValue, new FractionJS(-1));
    expect(math.fix([1.5, -1.5], 0)).toEqual([1, -1]);

    equalFraction(
      math.multiplyScalar(math.fraction(2, 3), 3) as CompatFractionValue,
      new FractionJS(2)
    );
    equalFraction(
      math.multiplyScalar(3, math.fraction(2, 3)) as CompatFractionValue,
      new FractionJS(2)
    );
    equalFraction(
      math.multiplyScalar(math.fraction(2, 3), math.fraction(3, 4)) as CompatFractionValue,
      new FractionJS(1, 2)
    );

    equalFraction(math.pow(math.fraction(2, 3), 2) as CompatFractionValue, new FractionJS(4, 9));
    equalFraction(math.pow(math.fraction(2, 3), -2) as CompatFractionValue, new FractionJS(9, 4));
    equalFraction(math.pow(math.fraction(2, 3), 0) as CompatFractionValue, new FractionJS(1, 1));
    equalFraction(
      math.pow(math.fraction(4, 9), math.fraction(1, 2)) as CompatFractionValue,
      new FractionJS(2, 3)
    );
    equalFraction(
      math.pow(math.fraction(2, 3), math.fraction(2, 1)) as CompatFractionValue,
      new FractionJS(4, 9)
    );

    expect(math.equal(math.fraction(1, 2), '0.5')).toBe(true);
    expect(math.equal('0.5', math.fraction(1, 2))).toBe(true);
    expect(() => math.equal(math.fraction(1, 2), Infinity)).toThrow();
    expect(() => math.equal(Infinity, math.fraction(1, 2))).toThrow();

    // #1853: pow of Fractions is the mathjs factory of the instance; the same calls as the
    // deleted fraction-pow helper, against the oracle.
    const powOutcome = (
      lib: { pow(a: unknown, b: unknown): unknown; fraction(n: number, d: number): unknown },
      base: [number, number],
      exponent: [number, number]
    ): string => {
      try {
        return String(lib.pow(lib.fraction(...base), lib.fraction(...exponent)));
      } catch (error) {
        return `${(error as Error).name}: ${(error as Error).message}`;
      }
    };
    const predictable = create(all, { predictable: true });
    const predictableOracle = createMathjs(mathjsAll, { predictable: true });
    for (const [base, exponent] of [
      [
        [4, 9],
        [1, 2],
      ],
      [
        [-8, 1],
        [1, 3],
      ],
      [
        [-1, 1],
        [1, 2],
      ],
      [
        [2, 1],
        [1, 2],
      ],
    ] as [[number, number], [number, number]][]) {
      expect(powOutcome(math, base, exponent)).toBe(powOutcome(mathjsOracle, base, exponent));
      expect(powOutcome(predictable, base, exponent)).toBe(
        powOutcome(predictableOracle, base, exponent)
      );
    }
  });

  it('isZero of the instance matches mathjs across scalar types (#1853)', () => {
    type Lib = {
      isZero(x: unknown): unknown;
      bignumber(x: number): unknown;
      complex(re: number, im: number): unknown;
      fraction(n: number, d: number): unknown;
      unit(value: number | string, name?: string): unknown;
    };
    const cases: Record<string, (L: Lib) => unknown> = {
      '0': () => 0,
      '1e-20': () => 1e-20,
      '1': () => 1,
      false: () => false,
      true: () => true,
      '0n': () => 0n,
      '1n': () => 1n,
      "'0'": () => '0',
      "'5'": () => '5',
      'bignumber(0)': (L) => L.bignumber(0),
      'bignumber(2)': (L) => L.bignumber(2),
      'complex(0, 0)': (L) => L.complex(0, 0),
      'complex(1, 0)': (L) => L.complex(1, 0),
      'fraction(0, 1)': (L) => L.fraction(0, 1),
      'fraction(1, 2)': (L) => L.fraction(1, 2),
      '0 m': (L) => L.unit(0, 'm'),
      '2 m': (L) => L.unit(2, 'm'),
      m: (L) => L.unit('m'),
    };
    const outcome = (L: Lib, input: (L: Lib) => unknown): string => {
      try {
        return String(L.isZero(input(L)));
      } catch (error) {
        return `${(error as Error).name}: ${(error as Error).message}`;
      }
    };
    // The one cast of this test: both instances are read through the same loose surface.
    const oracleLib = requireMembers<Lib>(mathjsOracle, 'fraction');
    const compatLib = requireMembers<Lib>(math, 'fraction');
    for (const [label, input] of Object.entries(cases)) {
      expect(`${label}: ${outcome(compatLib, input)}`).toBe(
        `${label}: ${outcome(oracleLib, input)}`
      );
    }
  });

  it('isSparseStructuralZero across scalar types', () => {
    expect(isSparseStructuralZero(null)).toBe(true);
    expect(isSparseStructuralZero(0)).toBe(true);
    expect(isSparseStructuralZero(1e-100)).toBe(false);
    expect(isSparseStructuralZero(false)).toBe(true);
    expect(isSparseStructuralZero(0n)).toBe(true);
    expect(isSparseStructuralZero(new CoreFraction(0, 1))).toBe(true);
    expect(isSparseStructuralZero(math.fraction(0, 1))).toBe(true);
    expect(isSparseStructuralZero(math.bignumber(0))).toBe(true);
    expect(isSparseStructuralZero(math.unit(0, 'm'))).toBe(true);
    expect(isSparseStructuralZero(math.unit('m'))).toBe(false);
    expect(isSparseStructuralZero({ isZero: () => true })).toBe(true);
    expect(isSparseStructuralZero({})).toBe(false);
  });
});

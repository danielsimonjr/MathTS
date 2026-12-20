import { describe, expect, it } from 'vitest';
import { all as mathjsAll, create as createMathjs } from 'mathjs';
import { all, create, type CompatConfig } from '../../../src/index.js';
import { requireMembers, runtimeRecord } from '../../helpers/runtime-surface.js';

// The MathJS declarations omit the BigNumber constructor and zero-argument config overload.
type PrecisionOracle = Omit<ReturnType<typeof createMathjs>, 'config'> & {
  BigNumber: { precision: number };
  config(): { precision: number };
  config(options: Partial<CompatConfig>): unknown;
};
const createOracle = (options: unknown): PrecisionOracle =>
  requireMembers<PrecisionOracle>(
    Reflect.apply(createMathjs, undefined, [mathjsAll, options]),
    'BigNumber',
    'config'
  );
const createActual = (options: unknown): ReturnType<typeof create> =>
  requireMembers<ReturnType<typeof create>>(
    Reflect.apply(create, undefined, [all, options]),
    'config'
  );

function outcome(run: () => unknown): unknown {
  try {
    return run();
  } catch (error) {
    if (!(error instanceof Error)) throw error;
    return { className: error.constructor.name, message: error.message };
  }
}

describe('compatibility BigNumber precision validation (#1852)', () => {
  it.each(['number', 'BigNumber', 'Fraction'] as const)(
    'defers Decimal-dependent constants and constructors in %s mode',
    (number) => {
      const options = { number, precision: 0 };
      const actual = create(all, options);
      const reference = createOracle(options);
      expect(actual.config().precision).toBe(reference.config().precision);
      const precisionErrors = (api: Record<string, unknown>) =>
        Object.keys(api)
          .flatMap((key) => {
            try {
              void api[key];
              return [];
            } catch (error) {
              if (!(error instanceof Error)) throw error;
              return [[key, error.constructor.name, error.message]];
            }
          })
          .sort(([a], [b]) => a.localeCompare(b));
      const expected = precisionErrors(runtimeRecord(reference));
      expect(expected).toHaveLength(325);
      expect(precisionErrors(runtimeRecord(actual))).toEqual(expected);

      actual.config({ precision: 17 });
      reference.config({ precision: 17 });
      expect(actual.BigNumber.precision).toBe(reference.BigNumber.precision);
      expect(String(actual.pi)).toBe(String(reference.pi));
      expect(actual.bignumber(3).toString()).toBe(reference.bignumber(3).toString());
    }
  );

  it.each(['x', '32', 0, -1, 2.5, 1e9 + 1, NaN, Infinity, null])(
    'matches deferred BigNumber use and failed precision updates for %s',
    (value) => {
      const options = { precision: value };
      const actual = createActual(options);
      const reference = createOracle(options);
      expect(actual.config().precision).toBe(reference.config().precision);
      expect(outcome(() => actual.bignumber(2).toString())).toEqual(
        outcome(() => reference.bignumber(2).toString())
      );
      expect(outcome(() => actual.BigNumber.precision)).toEqual(
        outcome(() => reference.BigNumber.precision)
      );

      const live = create(all, { precision: 32 });
      const oracle = createOracle({ precision: 32 });
      expect(live.BigNumber.precision).toBe(oracle.BigNumber.precision);
      expect(outcome(() => Reflect.apply(live.config, live, [options]))).toEqual(
        outcome(() => Reflect.apply(oracle.config, oracle, [options]))
      );
      expect(live.config().precision).toBe(oracle.config().precision);
      expect(live.BigNumber.precision).toBe(oracle.BigNumber.precision);
      live.config({ precision: 17 });
      oracle.config({ precision: 17 });
      expect(live.bignumber(1).dividedBy(3).toString()).toBe(
        oracle.bignumber(1).dividedBy(3).toString()
      );
    }
  );
});

it('uses the Decimal constructor precision for direct instance arithmetic', () => {
  const a = create(all, { precision: 8 });
  const b = createOracle({ precision: 8 });
  const independent = create(all, { precision: 15 });
  const x = a.bignumber(1);
  const y = b.bignumber(1);

  for (const precision of [3, 11]) {
    Reflect.set(a.BigNumber, 'precision', precision);
    b.BigNumber.precision = precision;
    expect(x.dividedBy(3).toString()).toBe(y.dividedBy(3).toString());
    expect(a.config().precision).toBe(b.config().precision);
    expect(independent.bignumber(1).dividedBy(3).toString()).toBe('0.333333333333333');
  }

  a.config({ precision: 17 });
  b.config({ precision: 17 });
  expect(x.dividedBy(3).toString()).toBe(y.dividedBy(3).toString());
});

it('uses the left decimal constructor precision in typed scalar division and multiplication', () => {
  for (const operation of ['divide', 'multiply'] as const) {
    const a = create(all, { precision: 8 });
    const b = createOracle({ precision: 8 });
    const foreign = create(all, { precision: 15 });
    const foreignOracle = createOracle({ precision: 15 });
    Reflect.set(a.BigNumber, 'precision', 3);
    b.BigNumber.precision = 3;
    const compare = (left: [unknown, unknown], right: [unknown, unknown]) =>
      expect(String(Reflect.apply(a[operation], a, [left[0], right[0]]))).toBe(
        String(Reflect.apply(b[operation], b, [left[1], right[1]]))
      );

    const own: [unknown, unknown] = [a.bignumber('1.2345'), b.bignumber('1.2345')];
    const other: [unknown, unknown] = [
      foreign.bignumber('1.2345'),
      foreignOracle.bignumber('1.2345'),
    ];
    for (const left of [own, other, [3, 3] as [number, number]]) {
      for (const right of [own, other, [3, 3] as [number, number]]) {
        compare(left, right);
      }
    }
  }
});

it.each(['add', 'subtract', 'addScalar', 'subtractScalar', 'multiplyScalar', 'divideScalar'])(
  'uses the receiver constructor precision in %s',
  (name) => {
    const a = create(all, { precision: 8 });
    const b = createOracle({ precision: 8 });
    const other = create(all, { precision: 15 });
    const otherOracle = createOracle({ precision: 15 });
    Reflect.set(a.BigNumber, 'precision', 3);
    b.BigNumber.precision = 3;

    const expectedOther = Reflect.get(otherOracle, 'BigNumber');
    const expectedOwn = Reflect.get(b, 'BigNumber');
    for (const [left, leftOracle, expectedCtor, oracleCtor] of [
      [a.bignumber('1234.56'), b.bignumber('1234.56'), a.BigNumber, expectedOwn],
      [
        other.bignumber('1234.56'),
        otherOracle.bignumber('1234.56'),
        other.BigNumber,
        expectedOther,
      ],
      [1, 1, a.BigNumber, expectedOwn],
    ]) {
      const actual = Reflect.apply(Reflect.get(a, name), a, [left, other.bignumber('0.12345')]) as {
        valueOf(): string;
        constructor: unknown;
      };
      const expected = Reflect.apply(Reflect.get(b, name), b, [
        leftOracle,
        otherOracle.bignumber('0.12345'),
      ]) as typeof actual;
      expect(actual.valueOf()).toBe(expected.valueOf());
      expect(actual.constructor).toBe(expectedCtor);
      expect(expected.constructor).toBe(oracleCtor);
    }
  }
);

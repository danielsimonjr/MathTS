import * as compat from '@danielsimonjr/mathts-compat';
import * as oracle from 'mathjs';
import { expect, it } from 'vitest';

it('returns the constructor of a BigNumber base from another instance', () => {
  const left = compat.create(compat.all, { precision: 3 });
  const right = compat.create(compat.all, { precision: 8 });
  const oracleLeft = oracle.create(oracle.all, { precision: 3 });
  const oracleRight = oracle.create(oracle.all, { precision: 8 });
  const referenceCtor = Reflect.get(oracleLeft, 'BigNumber');
  expect(Reflect.set(left.BigNumber, 'precision', 16)).toBe(true);
  expect(Reflect.set(referenceCtor, 'precision', 16)).toBe(true);
  const base = left.bignumber('1.2345');
  const referenceBase = oracleLeft.bignumber('1.2345');

  for (const exponent of ['17', '-2', '0.5', '0']) {
    const expected = Reflect.apply(oracleRight.pow, oracleRight, [
      referenceBase,
      oracleRight.bignumber(exponent),
    ]);
    const actual = right.pow(base, right.bignumber(exponent)) as { valueOf(): string };
    expect(expected).toBeInstanceOf(referenceCtor);
    expect(actual).toBeInstanceOf(left.BigNumber);
    expect(actual.valueOf()).toBe(expected.valueOf());
  }
});

it('matches operand and instance rounding for Decimal trig and non-integer powers', () => {
  const actual = compat.create(compat.all, { precision: 8 });
  const expected = oracle.create(oracle.all, { precision: 8 });

  function observe(instance: object, rounding: number) {
    const owner = Reflect.get(instance, 'BigNumber');
    Reflect.set(owner, 'rounding', 8 - rounding);
    const Operand = owner.clone({ precision: 6, rounding });
    const x = new Operand(2);
    const calls = [
      ['pow', [x, new Operand('0.5')], Operand],
      ['sin', [x], Operand],
      ['cot', [x], owner],
      ['csc', [x], owner],
    ] as const;
    return calls.map(([name, args, constructor]) => {
      const result = Reflect.apply(Reflect.get(instance, name), instance, args) as {
        valueOf(): string;
        constructor: unknown;
      };
      return [result.valueOf(), result.constructor === constructor];
    });
  }

  for (let rounding = 0; rounding < 9; rounding++) {
    const reference = observe(expected, rounding);
    expect(reference.every(([, owned]) => owned)).toBe(true);
    expect(observe(actual, rounding), `rounding mode ${rounding}`).toEqual(reference);
  }
});

it.each([false, true])('matches terminal BigNumber powers with predictable=%s', (predictable) => {
  const actual = compat.create(compat.all, { precision: 64, predictable });
  const expected = oracle.create(oracle.all, { precision: 64, predictable });
  const values = ['NaN', '-Infinity', 'Infinity', '-0', '0', '-2', '0.5', '1', '2'];
  const terminal = new Set(values.slice(0, 5));
  for (const x of values) {
    for (const y of values) {
      if (!terminal.has(x) && !terminal.has(y)) continue;
      const result = actual.bignumber(x);
      const reference = expected.bignumber(x);
      const exponent = actual.bignumber(y);
      const referenceExponent = expected.bignumber(y);
      expect(result.pow(exponent).valueOf(), `method ${x}, ${y}`).toBe(
        reference.pow(referenceExponent).valueOf()
      );
      const actualPower = actual.pow(result, exponent) as { valueOf(): unknown };
      const expectedPower = Reflect.apply(expected.pow, expected, [reference, referenceExponent]);
      expect(actualPower.valueOf(), `function ${x}, ${y}`).toEqual(expectedPower.valueOf());
    }
  }
});

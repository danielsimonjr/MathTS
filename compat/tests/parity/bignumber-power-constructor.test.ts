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

import * as compat from '@danielsimonjr/mathts-compat';
import * as oracle from 'mathjs';
import { expect, it } from 'vitest';

it('matches all MathJS constructor modulo modes and leaves typed mod floored', () => {
  const a = compat.create(compat.all, { precision: 8 });
  const b = oracle.create(oracle.all, { precision: 8 });
  const independent = compat.create(compat.all, { precision: 8 });
  const Decimal = Reflect.get(a, 'BigNumber');
  const OracleDecimal = Reflect.get(b, 'BigNumber');
  expect(Decimal.modulo).toBe(OracleDecimal.modulo);
  for (let mode = 0; mode <= 9; mode++) {
    Reflect.set(Decimal, 'modulo', mode);
    Reflect.set(OracleDecimal, 'modulo', mode);
    for (const [left, right] of [
      ['-7.5', '3'],
      ['-4.5', '-3'],
      ['4.5', '3'],
      ['7.5', '-3'],
      ['-5.123456789', '3'],
      ['-6', '3'],
      ['-0', '3'],
      ['-0', '0'],
      ['-5', '-Infinity'],
      ['Infinity', '3'],
    ]) {
      const x = a.bignumber(left);
      const y = b.bignumber(left);
      expect(x.mod(right).valueOf()).toBe(y.mod(right).valueOf());
      const alias = Reflect.apply(Reflect.get(x, 'modulo'), x, [right]) as typeof x;
      expect(alias).toHaveProperty('constructor', Decimal);
      expect(alias.valueOf()).toBe(y.modulo(right).valueOf());
      expect(Decimal.mod(left, right).valueOf()).toBe(OracleDecimal.mod(left, right).valueOf());
    }
    expect(a.mod(a.bignumber('-5'), a.bignumber('3')).valueOf()).toBe(
      b.mod(b.bignumber('-5'), b.bignumber('3')).valueOf()
    );
    expect(independent.bignumber('-5').mod('3').valueOf()).toBe('1');
  }
});

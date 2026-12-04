import { isUnitValue, type UnitInstance } from '@danielsimonjr/mathts-core';
import * as compat from '@danielsimonjr/mathts-compat';
import * as oracle from 'mathjs';
import { expect, it } from 'vitest';

it('keeps the component list until formatting a unit product or quotient (#2478)', () => {
  const actual = compat.create(compat.all);
  const expected = oracle.create(oracle.all);
  for (const expression of [
    '2 J/K/g * 2 g',
    '2 J/K/g * 2K',
    '2 J*g/K / (2 g)',
    '(2 J/K/g * 2 g) * 3',
    '(2 J/K/g * 2 g) / 3',
    '2 cm / 1 m',
  ]) {
    function observe(result: unknown) {
      if (!isUnitValue(result)) return result;
      const unit = result as UnitInstance;
      return [unit.value, unit.formatUnits(), unit.toString(), unit.toJSON()];
    }
    expect(observe(actual.evaluate(expression)), expression).toEqual(
      observe(expected.evaluate(expression))
    );
  }
});

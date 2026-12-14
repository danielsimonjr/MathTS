import { expect, it } from 'vitest';
import * as compat from '@danielsimonjr/mathts-compat';
import * as mathjs from 'mathjs';
import { unit as nativeUnit } from '@danielsimonjr/mathts-functions';

it.each([{}, { matrix: 'Array' }, { number: 'BigNumber' }] as const)(
  'matches creating velocity units under %j',
  (config) => {
    const shim = compat.create(compat.all, config);
    const oracle = mathjs.create(mathjs.all, config);
    const expressions = [
      'createUnit("knot", {definition: "0.514444444 m/s", aliases: ["knots", "kt", "kts"]})',
      'createUnit("mph", "1 mile/hour")',
    ];
    for (const expression of expressions) {
      expect(shim.format(shim.evaluate(expression))).toBe(
        oracle.format(oracle.evaluate(expression))
      );
    }
    for (const name of ['knot', 'knots', 'kt', 'kts', 'mph']) {
      expect(String(shim.unit(2, name).toNumeric('m/s'))).toBe(
        String(oracle.unit(2, name).toNumeric('m/s'))
      );
    }
    expect(() => shim.createUnit('knot', '2 m/s')).toThrow();
    expect(String(nativeUnit('1 knot'))).toBe('1 knot');
  }
);

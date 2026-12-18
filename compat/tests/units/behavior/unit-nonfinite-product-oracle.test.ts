import * as oracle from 'mathjs';
import { describe, expect, it } from 'vitest';
import * as compat from '../../../src/index.js';

describe('Unit products with non-finite scalars (#1851)', () => {
  it.each(['named', 'instance'] as const)('matches the %s API', (surface) => {
    const actual = surface === 'named' ? compat : compat.create(compat.all);
    const expected = surface === 'named' ? oracle : oracle.create(oracle.all);
    for (const quantity of ['5 cm', 'm', '0 m']) {
      const unit = actual.unit(quantity);
      const reference = expected.unit(quantity);
      for (const scalar of [Infinity, -Infinity, NaN]) {
        expect(actual.format(actual.multiply(unit, scalar))).toBe(
          expected.format(expected.multiply(reference, scalar))
        );
        expect(actual.format(actual.multiply(scalar, unit))).toBe(
          expected.format(expected.multiply(scalar, reference))
        );
      }
    }
  });
});

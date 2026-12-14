import * as oracle from 'mathjs';
import { describe, expect, it } from 'vitest';
import * as compat from '../../../src/index.js';

describe('complex Unit multiplication against MathJS 15.3.0 (#1851)', () => {
  it.each(['named', 'instance'] as const)('matches the %s API', (surface) => {
    const expected = surface === 'named' ? oracle : oracle.create(oracle.all);
    const actual = surface === 'named' ? compat : compat.create(compat.all);
    const quantity = actual.unit(actual.complex(2, 3), 'cm');
    const factor = actual.bignumber(4);
    const reference = expected.unit(expected.complex(2, 3), 'cm');
    const expectedFactor = expected.bignumber(4);

    expect(actual.format(actual.multiply(quantity, factor))).toBe(
      expected.format(expected.multiply(reference, expectedFactor))
    );
    expect(actual.format(actual.multiply(factor, quantity))).toBe(
      expected.format(expected.multiply(expectedFactor, reference))
    );
    expect(actual.format(actual.multiply(quantity, actual.unit(factor, 's')))).toBe(
      expected.format(expected.multiply(reference, expected.unit(expectedFactor, 's')))
    );
  });
});

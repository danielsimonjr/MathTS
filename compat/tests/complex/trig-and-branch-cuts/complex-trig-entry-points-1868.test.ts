import { expect, it } from 'vitest';
import * as oracle from 'mathjs';
import * as compat from '../../../src/index.js';

const instance = compat.create(compat.all);
const selected = compat.create({ ...compat.acschDependencies, ...compat.sinhDependencies });

it('keeps complex.js values on named, instance, selected-factory and prototype calls', () => {
  const re = Number.MIN_VALUE;
  const expected = oracle.acsch(oracle.complex(re, 0));
  const z = compat.complex(re, 0);
  for (const lib of [compat, instance, selected]) {
    const actual = (lib.acsch as typeof compat.acsch)(z);
    expect(actual).toMatchObject({ re: expected.re, im: expected.im });
    expect((lib.sinh as typeof compat.sinh)(compat.complex(Infinity, 0))).toMatchObject({
      re: Infinity,
      im: NaN,
    });
  }
  expect(compat.complex(Infinity, 0).sinh().im).toBeNaN();
  const large = compat.sinh(compat.complex(400, 0)) as ReturnType<typeof compat.complex>;
  expect(large.sinh().im).toBeNaN();
});

it('keeps the mathjs real-promotion formula in named and instance calls', () => {
  for (const lib of [compat, instance]) {
    for (const [name, x] of [
      ['acosh', -1e300],
      ['asech', -Number.MIN_VALUE],
    ] as const) {
      const actual = (lib[name] as typeof compat.acosh)(x);
      expect(actual).toMatchObject({ re: Infinity, im: Math.PI });
    }
  }
});

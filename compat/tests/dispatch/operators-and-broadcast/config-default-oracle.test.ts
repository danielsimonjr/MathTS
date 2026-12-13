import * as oracle from 'mathjs';
import { describe, expect, it } from 'vitest';
import * as compat from '../../../src/index.js';

describe('MathJS configuration snapshots (#1852)', () => {
  it('matches named and complete-instance defaults', () => {
    const actual = compat.create(compat.all);
    const expected = oracle.create(oracle.all);
    expect(compat.config()).toStrictEqual(Reflect.get(oracle, 'config')());
    expect(actual.config()).toStrictEqual(Reflect.apply(expected.config, expected, []));
    expect(actual.evaluate('config()')).toStrictEqual(expected.evaluate('config()'));
  });

  it('retains explicitly supplied properties', () => {
    for (const deterministic of [false, true]) {
      const config = { deterministic };
      const actual = compat.create(compat.all, config);
      const expected = oracle.create(oracle.all);
      Reflect.apply(expected.config, expected, [config]);
      expect(actual.config()).toStrictEqual(Reflect.apply(expected.config, expected, []));
    }
  });
});

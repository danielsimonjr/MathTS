import { all as oracleAll, create as createOracle } from 'mathjs';
import { describe, expect, it } from 'vitest';
import { all, create, sparse, typed } from '../../../src/index.js';

describe('sparse typed callback errors (#1848)', () => {
  it('wraps typed callback failures through the named and instance constructors', () => {
    const oracle = createOracle(oracleAll);
    const math = create(all);
    const fail = () => {
      throw new Error('callback failed');
    };
    const sample = [[1, 0]];
    const expected = () => oracle.sparse(sample).map(oracle.typed('sample', { number: fail }));
    let message = '';
    try {
      expected();
    } catch (error) {
      expect(error).toBeInstanceOf(TypeError);
      message = (error as Error).message;
    }
    expect(message).toContain('Function map cannot apply callback arguments');
    for (const matrix of [sparse(sample), math.sparse(sample)]) {
      expect(() => matrix.map(typed('sample', { number: fail }))).toThrow(new TypeError(message));
      expect(() => matrix.map(fail)).toThrow(new Error('callback failed'));
    }
  });
});

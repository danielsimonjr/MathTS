import { all as oracleAll, create as createOracle, format as oracleFormat } from 'mathjs';
import { describe, expect, it } from 'vitest';
import { all, create, format } from '../../../src/index.js';

describe('public format hooks from the mixed MathJS string utility suite (#1855)', () => {
  it('passes precision options unchanged to top-level and nested value formatters', () => {
    const instance = create(all);
    const oracleInstance = createOracle(oracleAll);
    const value = {
      format(options?: unknown) {
        return options === undefined ? 'custom' : `custom ${JSON.stringify(options)}`;
      },
    };
    for (const input of [value, [value], { value }]) {
      expect(format(input)).toBe(oracleFormat(input));
      expect(instance.format(input)).toBe(oracleInstance.format(input));
      for (const options of [4, { precision: 4 }]) {
        expect(format(input, options)).toBe(oracleFormat(input, options));
        expect(instance.format(input, options)).toBe(oracleInstance.format(input, options));
      }
    }
  });
});

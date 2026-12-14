import { Unit as NativeUnit } from '@danielsimonjr/mathts-core';
import { all as oracleAll, create as createOracle, unit as oracleUnit } from 'mathjs';
import { describe, expect, it } from 'vitest';
import { all, create, unit } from '../../../src/index.js';

describe('logarithmic unit names in MathJS 15.3.0', () => {
  it.each(['dB', 'dBm', 'dBW', 'Np'])('matches default lookup for %s', (name) => {
    const math = create(all);
    const oracle = createOracle(oracleAll);
    const expected = new SyntaxError(`Unit "${name}" not found.`);

    expect(() => oracleUnit(3, name)).toThrow(expected);
    expect(() => oracle.unit(`3 ${name}`)).toThrow(expected);
    expect(() => unit(3, name)).toThrow(expected);
    expect(() => math.unit(`3 ${name}`)).toThrow(expected);
    expect(() => math.Unit.parse(name)).toThrow(expected);
    expect(() => math.unit(`m/${name}`)).toThrow(expected);
    expect(NativeUnit.isValuelessUnit(name)).toBe(true);
  });

  it('accepts definitions local to a compatibility instance', () => {
    const math = create(all);
    const oracle = createOracle(oracleAll);
    math.createUnit('dB', '2 m');
    oracle.createUnit('dB', '2 m');

    expect(math.unit(3, 'dB').toNumber('m')).toBe(oracle.unit(3, 'dB').toNumber('m'));
    expect(() => unit(3, 'dB')).toThrow(new SyntaxError('Unit "dB" not found.'));
  });
});

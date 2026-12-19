/** #1869 — named Unit, unit and createUnit use the default compat instance. */
import { requireMembers } from '../../helpers/runtime-surface.js';
import { afterEach, describe, expect, it } from 'vitest';
import { getJsonTypeKey, setJsonTypeKey } from '@danielsimonjr/mathts-core/internal';
import { createUnit as mathjsCreateUnit, unit as mathjsUnit } from 'mathjs';
import { Unit, createUnit, unit } from '../../../src/index.js';

describe('#1869 named Unit ownership', () => {
  const previousKey = getJsonTypeKey();

  afterEach(() => setJsonTypeKey(previousKey));

  it('constructs and revives through the named default-instance class', () => {
    setJsonTypeKey('mathts');
    const value = new Unit(2, 'cm');
    const restored = Unit.fromJSON(value.toJSON());

    expect(value).toBeInstanceOf(Unit);
    expect(restored).toBeInstanceOf(Unit);
    expect(value.toJSON()).toHaveProperty('mathjs', 'Unit');
    expect(restored.toString()).toBe('2 cm');
  });

  it('forwards named unit and createUnit while retaining typed metadata', () => {
    expect(unit.name).toBe('unit');
    expect(unit.length).toBe(mathjsUnit.length);
    expect(requireMembers<{ signatures: unknown }>(unit, 'signatures').signatures).toBeDefined();

    const name = `namedUnit${Date.now()}`;
    const definition = '201.168 m';
    createUnit(name, definition);
    mathjsCreateUnit(name, definition);
    expect(unit(`1 ${name}`).toString()).toBe(`1 ${name}`);
    expect(unit(`1 ${name}`).toNumber('m')).toBe(mathjsUnit(`1 ${name}`).toNumber('m'));
    expect(() => unit('1 definitelyNotAUnit1869')).toThrow(SyntaxError);
  });
});

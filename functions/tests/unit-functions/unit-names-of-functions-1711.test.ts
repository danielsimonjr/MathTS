/**
 * Units that share a name with a function, and readings on a logarithmic scale (#1711).
 *
 * The expected sizes are the definitions: SI Brochure (min, degree), NIST Handbook 44 (cwt, the
 * short hundredweight of 100 lb), and level L = 10 log10(P / 1 mW) for dBm.
 */
import { describe, expect, it } from 'vitest';
import { Unit } from '@danielsimonjr/mathts-core';
import * as functions from '../../src/index.js';
import { add, evaluate, multiply, parse, parser } from '../../src/index.js';

const NAMES = Object.entries(functions)
  .filter(([name, value]) => typeof value === 'function' && Unit.isValuelessUnit(name))
  .map(([name]) => name);

describe('a unit with the name of a function', () => {
  it('covers the names that the issue lists', () => {
    expect(NAMES).toEqual(
      expect.arrayContaining(['cg', 'chain', 'cwt', 'cycles', 'degree', 'kelvin', 'lt', 'min'])
    );
    expect(NAMES).toEqual(expect.arrayContaining(['newton', 'sec']));
  });

  it.each(NAMES)('%s after a number and after `to` is the unit', (name) => {
    for (const options of [{}, { unsafe: true }]) {
      expect(String(evaluate(`3 ${name}`, {}, options))).toBe(`3 ${name}`);
      expect(String(evaluate(`3 ${name} to ${name}`, {}, options))).toBe(`3 ${name}`);
      expect(String(evaluate(`x ${name}`, { x: 2 }, options))).toBe(`2 ${name}`);
    }
  });

  it.each([
    ['5 min + 30 sec to s', '330 s'],
    ['60 km/min to m/s', '1000 m / s'],
    ['90 km/hour to km/min', '1.5 km / min'],
    ['1 h in min', '60 min'],
    ['1 cwt to lb', '100 lb'],
    ['pi rad to degree', '180 degree'],
    ['2 m sec^-1 to m/s', '2 m / s'],
    ['[1, 2] min', '[1 min, 2 min]'],
    ['1 / sec to Hz', '1 Hz'],
  ])('%s', (text, expected) => {
    const value = evaluate(text);
    const options = { precision: 12 };
    expect(functions.format(value, options)).toBe(expected);
  });

  it('a compiled node reads the same units, and so does a callback of map', () => {
    for (const text of ['3 min', '3 slug', '3 bbl', '3 coulomb']) {
      expect(String(parse(text).compile().evaluate())).toBe(text);
    }
    expect(String(evaluate('map([1, 2], f(x) = x min)', {}, { unsafe: true }))).toBe(
      '[1 min, 2 min]'
    );
  });

  it('stays the function in a call, alone and as an argument', () => {
    expect(evaluate('min(3, 2)')).toBe(2);
    expect(evaluate('2 min(3, 4)')).toBe(6);
    expect(evaluate('min')).toBeTypeOf('function');
    expect(evaluate('sec(0)')).toBe(1);
    expect(() => evaluate('max * 2')).toThrow(TypeError);
  });

  it('a variable or a parameter with the name wins', () => {
    expect(evaluate('5 min', { min: 3 })).toBe(15);
    expect(evaluate('12 / sec', { sec: 4 })).toBe(3);
    const p = parser({ definitions: true });
    p.evaluate('f(min) = 2 min');
    expect(p.evaluate('f(7)')).toBe(14);
  });
});

describe('a number times a logarithmic unit is a level', () => {
  it.each([-30, 0, 2, 20])('%d dBm', (level) => {
    const watts = 1e-3 * 10 ** (level / 10);
    const value = Number(functions.number(evaluate(`${level} dBm`), 'W'));
    expect(Math.abs(value / watts - 1)).toBeLessThan(1e-12);
    expect(String(evaluate(`${level} dBm`))).toBe(String(new Unit(level, 'dBm')));
    expect(String(multiply(new Unit(null, 'dBm'), level))).toBe(`${level} dBm`);
  });

  it('dB and Np give the same quantity as unit()', () => {
    expect(String(evaluate('20 dB'))).toBe('20 dB');
    expect(functions.format(evaluate('1 Np to dB'), { precision: 12 })).toBe(
      `${Number((20 / Math.LN10).toPrecision(12))} dB`
    );
  });

  it('a level times a number still scales the power', () => {
    expect(functions.format(evaluate('10 dBm * 10'), { precision: 12 })).toBe('20 dBm');
  });
});

it('a quantity plus a number names the reason', () => {
  expect(() => evaluate('3 cm + 1')).toThrow('add: cannot add 3 cm and 1: one of them has no unit');
  expect(() => add(1, new Unit(3, 's'))).toThrow(/one of them has no unit/);
  expect(String(add(new Unit(3, 's'), new Unit(1, 's')))).toBe('4 s');
});

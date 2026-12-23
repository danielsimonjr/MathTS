import { describe, expect, it } from 'vitest';
import * as mathjs from 'mathjs';
import { scipyConstants } from '@danielsimonjr/mathts-core';
import { all, create } from '../../../src/index.js';

/**
 * The native scipy.constants are numbers in the namespace that compat evaluates in, so `1 bbl`
 * gave 0.158987... and `1 slug` gave 14.59... mathjs 15.3.0 reads such a name as a unit when it
 * has one, and as an undefined symbol otherwise (#1711). mathjs is the oracle.
 */
const compat = create(all);
const reference = mathjs.create(mathjs.all);

const NAMES = Object.entries(scipyConstants)
  .filter(([, value]) => typeof value === 'number')
  .map(([name]) => name);

function outcome(evaluate: (text: string) => unknown, text: string): string {
  try {
    const value = evaluate(text);
    // The source text of a function is not part of the comparison.
    return typeof value === 'function' ? 'function' : `${typeof value}: ${String(value)}`;
  } catch (error) {
    return `throws ${(error as Error).message}`;
  }
}

const UNITS = ['barrel', 'bbl', 'slug', 'carat', 'micron', 'mach', 'mmHg', 'coulomb', 'inch'];

// Natively a function name in a unit position is the unit. mathjs multiplies by the function.
const SHARED = ['cg', 'chain', 'cwt', 'cycles', 'degree', 'kelvin', 'lt', 'min', 'newton', 'sec'];

describe('a name that is a function and a unit reads as in mathjs', () => {
  it.each(SHARED)('%s', (name) => {
    for (const text of [`1 ${name}`, `6 m / ${name}`, `3 cm to ${name}`, `2 ${name}^2`, name]) {
      const expected = outcome((t) => reference.evaluate(t), text);
      expect(outcome((t) => compat.evaluate(t), text)).toBe(expected);
      expect(outcome((t) => compat.compile(t).evaluate(), text)).toBe(expected);
    }
  });

  it('a logarithmic unit is unknown', () => {
    for (const text of ['2 dBm', '3 cm + 1', '1 + 3 cm']) {
      expect(outcome((t) => compat.evaluate(t), text)).toBe(
        outcome((t) => reference.evaluate(t), text)
      );
    }
  });
});

describe('a scipy constant name in a compat expression reads as in mathjs', () => {
  it.each(UNITS)('1 %s', (name) => {
    for (const text of [name, `1 ${name}`, `3 ${name} + 2 ${name}`]) {
      const expected = outcome((t) => reference.evaluate(t), text);
      expect(outcome((t) => compat.evaluate(t), text)).toBe(expected);
      expect(outcome((t) => compat.compile(t).evaluate(), text)).toBe(expected);
      expect(outcome((t) => compat.parser().evaluate(t), text)).toBe(expected);
    }
  });

  it('for every numeric constant', () => {
    expect(NAMES.length).toBeGreaterThan(50);
    const differing = NAMES.filter(
      (name) =>
        outcome((t) => compat.evaluate(t), `1 ${name}`) !==
        outcome((t) => reference.evaluate(t), `1 ${name}`)
    );
    expect(differing).toEqual([]);
  });

  it('Unit.parse and unit() refuse the native-only names as mathjs does', () => {
    for (const name of ['barrel', 'barrels', 'slug', 'carat', 'carats', 'micron', 'microns']) {
      const expected = outcome((t) => reference.unit(t), `1 ${name}`);
      expect(expected).toMatch(/^throws/);
      expect(outcome((t) => compat.unit(t), `1 ${name}`)).toBe(expected);
    }
  });

  it('a name that the caller defines still wins', () => {
    const scope = { slug: 4, kilo: 5 };
    expect(compat.evaluate('slug * kilo', scope)).toBe(reference.evaluate('slug * kilo', scope));
    const [own, theirs] = [create(all), mathjs.create(mathjs.all)];
    own.import({ barrel: 7 }, { override: true });
    theirs.import({ barrel: 7 }, { override: true });
    expect(own.evaluate('barrel + 1')).toBe(theirs.evaluate('barrel + 1'));
    own.createUnit('slug', '14.6 kg');
    theirs.createUnit('slug', '14.6 kg');
    expect(String(own.evaluate('2 slug to kg'))).toBe(String(theirs.evaluate('2 slug to kg')));
  });
});

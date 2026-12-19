import { members } from '../../parity/runtime.js';
import { describe, it, expect } from 'vitest';
import * as oracle from 'mathjs';
import { create, all } from '../../../src/index.js';
import { fraction } from '../../../src/factories/shims.js';
import { Fraction } from '@danielsimonjr/mathts-core';

type UnitOut = { toString(): string; toNumber(): number };
type Formattable = { format(options: { precision: number }): string };

type G32bApi = {
  fraction: (n: number | string, d?: number) => unknown;
  config: (c?: { matrix: string }) => { matrix: string };
  size: (x: unknown) => { constructor: { name: string }; toArray?: () => number[] };
  zeros: (...dims: number[]) => unknown;
  createUnit: (name: string, def: string, options?: { override?: boolean }) => void;
  evaluate: (expr: string) => unknown;
  evaluateWithOptions: ReturnType<typeof create>['evaluateWithOptions'];
  unit: (v: number, u: string) => { to: (u: string) => UnitOut };
};

describe('dogfood G32b formatting and units', () => {
  const mt = create(all) as G32bApi;

  it('#743 Fraction toString and toJSON match mathjs style', () => {
    expect(String(fraction(0.1))).toBe('0.1');
    expect(String(new Fraction(1n, 10n))).toBe('0.1');
    const third = mt.fraction(1, 3) as { n: number; d: number };
    expect(String(third)).toBe('0.(3)');
    const j = JSON.parse(JSON.stringify(third));
    expect(j).toEqual({ mathjs: 'Fraction', n: '1', d: '3' });
    const huge = JSON.parse(JSON.stringify(mt.fraction(`${2n ** 60n}/3`))) as {
      n: string;
      d: string;
    };
    expect(huge.n).toBe((2n ** 60n).toString());
    expect(huge.d).toBe('3');
  });

  it('size returns an Array in both matrix modes, as in mathjs 15', () => {
    for (const matrix of ['Matrix', 'Array'] as const) {
      mt.config({ matrix });
      expect(mt.size(mt.zeros(2, 3))).toEqual([2, 3]);
      expect(
        mt.size([
          [1, 2, 3],
          [4, 5, 6],
        ])
      ).toEqual([2, 3]);
    }
    mt.config({ matrix: 'Matrix' });
  });

  it('#739 createUnit replaces furlong only with an explicit override', () => {
    expect(() => mt.createUnit('furlong', '220 yard')).toThrow(/already exists/);
    expect(() => mt.createUnit('furlong', '1 meter')).toThrow(/already exists/);
    expect(() => mt.createUnit('furlong', '220 yard', { override: true })).not.toThrow();
    expect(String(mt.evaluate('1 furlong to meter'))).toContain('201.168');
  });

  it('#739 safe evaluate cannot reach createUnit', () => {
    // #1549: the default policy follows mathjs (createUnit is callable there);
    // the `{ safe: true }` opt-in keeps it unreachable.
    expect(() =>
      (mt.evaluateWithOptions as (e: string, s?: unknown, o?: { safe: boolean }) => unknown)(
        'createUnit("sneakyUnit", "1 m")',
        {},
        { safe: true }
      )
    ).toThrow();
    expect(() => mt.unit(1, 'sneakyUnit')).toThrow();
  });

  it.each([
    [1, 'L', 'mL'],
    [1, 'km', 'm'],
    [1, 'ft', 'inch'],
    [5, 'cm', 'inch'],
    [100, 'degC', 'degF'],
  ] as const)('#742 converts %s %s to %s with MathJS rounding', (value, from, to) => {
    const actual = mt.unit(value, from).to(to);
    const expected = oracle.unit(value, from).to(to);
    expect(String(actual)).toBe(String(expected));
    expect(actual.toNumber()).toBe(expected.toNumber());
  });

  it('#742 a fixed precision makes the strings of both libraries agree', () => {
    const format = (u: UnitOut): string =>
      (members(u, 'format') as Formattable).format({ precision: 14 });
    expect(format(mt.unit(5, 'cm').to('inch'))).toBe('1.9685039370079 inch');
    expect(format(mt.unit(1, 'L').to('mL'))).toBe('1000 mL');
    expect(format(mt.unit(100, 'degC').to('degF'))).toBe('212 degF');
  });
});

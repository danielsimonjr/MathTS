/**
 * #1877: native units. Prefixed ampere-hours, the reactive volt-ampere, prefixed `ton`, the
 * display unit of a product, rounding to digits in a target unit under any tolerance, and
 * units whose value is a Fraction, BigNumber, bigint or Complex.
 *
 * Expected values are exact: an ampere-hour is 3600 C by definition (1 A × 3600 s), a
 * newton-metre is a joule (1 N·m = 1 kg·m²/s² = 1 J), a volt-ampere a watt, and so on (SI
 * Brochure, 9th ed., Table 4).
 */
import { describe, it, expect } from 'vitest';
import {
  unit,
  multiply,
  divide,
  ceil,
  floor,
  fix,
  round,
  fraction,
  bignumber,
  complex,
  add,
  subtract,
  equal,
  smaller,
  compare,
  format,
  runWithConfig,
} from '../../src/index.js';
import { Unit as CoreUnit, AmbiguousUnitError, Fraction } from '@danielsimonjr/mathts-core';

type U = InstanceType<typeof CoreUnit>;
const u = (text: string): U => unit(text) as U;

describe('#1877 prefixed ampere-hours', () => {
  it('Ah is one unit of charge, 3600 C, and takes the short prefixes', () => {
    expect(u('2 Ah').toNumeric('C')).toBe(7200);
    expect(u('2 mAh').toNumeric('C')).toBe(7.2);
    expect(u('2 kAh').toNumeric('C')).toBe(7.2e6);
    expect(u('1 MAh').toNumeric('Ah')).toBe(1e6);
    expect(u('2 mAh').toString()).toBe('2 mAh');
  });

  it('A h is still the product of an ampere and an hour, which simplifies to a charge', () => {
    const product = u('2 A h');
    expect(product.units.map((c) => c.unit.name)).toEqual(['A', 'h']);
    expect(product.toNumeric('C')).toBe(7200);
    const q = multiply(u('2 A'), u('3 h')) as U;
    expect(q.toNumeric('C')).toBe(21600);
    expect(q.toString()).toBe('21.6 kC');
  });
});

describe('#1877 reactive volt-ampere (VAR)', () => {
  it('parses VAR and every prefixed VAR; the value is imaginary volt-amperes', () => {
    const q = u('1.5 VAR');
    expect(q.toString()).toBe('1.5 VAR');
    const v = q.toNumeric('VA') as { re: number; im: number };
    expect(v.re).toBe(0);
    expect(v.im).toBe(1.5);
    const k = u('2 kVAR').toNumeric('VA') as { re: number; im: number };
    expect(k.re).toBe(0);
    expect(k.im).toBe(2000);
    expect(u('2 mVAR').toString()).toBe('2 mVAR');
  });
});

describe('#1877 a prefixed ton is refused with its readings', () => {
  it('kton and Mtons throw AmbiguousUnitError naming the metric and the short/long readings', () => {
    let caught: unknown;
    try {
      unit('2 kton');
    } catch (e) {
      caught = e;
    }
    expect(caught).toBeInstanceOf(AmbiguousUnitError);
    const err = caught as AmbiguousUnitError;
    expect(err.readings).toEqual(['1000 longton', '1000 shortton', 'kt']);
    expect(err.message).toMatch(/TNT/);
    expect(() => unit('3 Mtons')).toThrow(AmbiguousUnitError);
    // The metric readings it points to parse: a kilotonne is 1e6 kg.
    expect(u('1 kt').toNumeric('kg')).toBe(1e6);
  });
});

describe('#1877 display unit of a product or quotient', () => {
  const cases: ReadonlyArray<readonly [string, () => unknown, string]> = [
    ['N*m', () => multiply(u('2 N'), u('3 m')), '6 J'],
    ['V*A', () => multiply(u('2 V'), u('3 A')), '6 W'],
    ['W*s', () => multiply(u('2 W'), u('3 s')), '6 J'],
    ['Pa*m^3', () => multiply(u('2 Pa'), u('3 m^3')), '6 J'],
    ['J/s', () => divide(u('6 J'), u('3 s')), '2 W'],
    ['C/s', () => divide(u('6 C'), u('3 s')), '2 A'],
    ['V/A', () => divide(u('6 V'), u('3 A')), '2 ohm'],
    ['kg*m/s^2', () => multiply(u('2 kg'), u('3 m/s^2')), '6 N'],
    ['m/s*s', () => multiply(u('2 m/s'), u('3 s')), '6 m'],
    ['kN*m', () => multiply(u('2 kN'), u('3 m')), '6 kJ'],
  ];
  for (const [label, run, want] of cases) {
    it(`${label} prints as ${want}`, () => {
      expect(String(run())).toBe(want);
      expect(String((run() as U).simplify())).toBe(want);
    });
  }

  it('does not depend on units parsed earlier (no global history)', () => {
    unit('1 GeV');
    unit('1 kWh');
    expect(String(multiply(u('2 N'), u('3 m')))).toBe('6 J');
  });

  it('keeps an operand unit of the same dimension: 2 eV * 3 is 6 eV, 2 inch * 3 inch is 6 inch^2', () => {
    expect(String(multiply(u('2 eV'), 3))).toBe('6 eV');
    expect(String(multiply(u('2 inch'), u('3 inch')))).toBe('6 inch^2');
  });

  it('a unit system set with setUnitSystem picks only from that system', () => {
    const U = u('1 m').constructor as unknown as {
      getUnitSystem(): string;
      setUnitSystem(name: string): void;
    };
    const before = U.getUnitSystem();
    U.setUnitSystem('cgs');
    try {
      // 2 N * 3 m = 6 J = 6e7 erg, printed with the best prefix of erg.
      expect(String(multiply(u('2 N'), u('3 m')))).toBe('60 Merg');
    } finally {
      U.setUnitSystem(before);
    }
  });

  it('a long chain of products stays bounded (the exact quantity is capped)', () => {
    let q = u('1 m');
    for (let i = 0; i < 2000; i++) q = multiply(q, 1.001) as U;
    // 1.001^2000 has a 6000-digit denominator exactly: the stored exact quantity stays below
    // 2^1024 (or is dropped), so the work per product does not grow with the chain.
    const exact = (q as unknown as { _exactSI?: { num: bigint; den: bigint } })._exactSI;
    if (exact !== undefined) expect(exact.den <= 1n << 1024n).toBe(true);
    expect((q.toNumeric('m') as number) / 1.001 ** 2000).toBeCloseTo(1, 10);
  });

  it('the unit constructor result keeps its unit list (no automatic simplification)', () => {
    expect(String(u('6 N m'))).toBe('6 N m');
  });
});

describe('#1877 rounding to digits in a target unit is exact under any tolerance', () => {
  const tolerances = [{}, { relTol: 1e-3, absTol: 1e-6 }, { relTol: 0.1, absTol: 0 }];
  for (const tol of tolerances) {
    const label = JSON.stringify(tol);
    it(`ceil/floor/fix/round of 2.567 m to 2 digits in cm under ${label}`, () => {
      runWithConfig(tol, () => {
        const cm = u('cm');
        expect(String(ceil(u('2.567 m'), 2, cm))).toBe('256.7 cm');
        expect(String(floor(u('2.567 m'), 2, cm))).toBe('256.7 cm');
        expect(String(fix(u('2.567 m'), 2, cm))).toBe('256.7 cm');
        expect(String(round(u('2.567 m'), 2, cm))).toBe('256.7 cm');
        expect(String(ceil(u('-2.567 m'), 2, cm))).toBe('-256.7 cm');
        expect(String(floor(u('-2.567 m'), 2, cm))).toBe('-256.7 cm');
        expect(String((ceil([u('2.567 m')], 2, cm) as U[])[0])).toBe('256.7 cm');
        // 3.241 cm to 2 digits: ceil 3.25, floor 3.24, fix 3.24, round 3.24 (exact decimals).
        expect(String(ceil(u('3.241 cm'), 2, cm))).toBe('3.25 cm');
        expect(String(floor(u('3.241 cm'), 2, cm))).toBe('3.24 cm');
        expect(String(fix(u('-3.241 cm'), 2, cm))).toBe('-3.24 cm');
        expect(String(round(u('3.245 cm'), 2, cm))).toBe('3.25 cm');
        expect(String(round(u('-3.245 cm'), 2, cm))).toBe('-3.25 cm');
        // 1 inch is 2.54 cm exactly.
        expect(String(ceil(u('1 inch'), 1, cm))).toBe('2.6 cm');
        expect(String(floor(u('1 inch'), 1, cm))).toBe('2.5 cm');
      });
    });
  }
});

describe('#1877 units with Fraction, BigNumber, bigint and Complex values', () => {
  it('a Fraction-valued unit prints, formats, converts and compares exactly', () => {
    const half = unit(fraction(1, 2), 'm') as U;
    expect(half.toString()).toBe('1/2 m');
    expect(format(half)).toBe('1/2 m');
    expect(String(half.to('cm'))).toBe('50 cm');
    expect(String(half.toNumeric('cm'))).toBe('50');
    expect(String(add(half, half))).toBe('1 m');
    expect(equal(half, unit('50 cm'))).toBe(true);
    expect(smaller(half, unit('1 m'))).toBe(true);
    expect(CoreUnit.fromJSON(half.toJSON()).toString()).toBe('1/2 m');
  });

  it('a BigNumber-valued unit keeps its type through conversion and arithmetic', () => {
    const q = unit(bignumber('1.5'), 'cm') as U;
    expect(q.toString()).toBe('1.5 cm');
    expect(String(q.toNumeric('mm'))).toBe('15');
    expect(String(subtract(q, unit(bignumber('0.5'), 'cm')))).toBe('1 cm');
    expect(compare(q, unit('1 m'))).toBe(-1);
  });

  it('a bigint-valued core Unit is held exactly (as a Fraction) and every member works', () => {
    const q = new CoreUnit(3n as unknown as number, 'cm');
    expect(q.value).toBeInstanceOf(Fraction);
    expect(q.toString()).toBe('3 cm');
    expect(String(q.toNumeric('mm'))).toBe('30');
    expect(String(q.to('mm'))).toBe('30 mm');
    expect(JSON.stringify(q.toJSON())).toContain('"unit":"cm"');
    expect(String(multiply(q, 2))).toBe('6 cm');
    expect(equal(q, unit('30 mm'))).toBe(true);
  });

  it('a Complex-valued unit converts; its deprecated toNumber refuses a nonzero imaginary part', () => {
    const q = unit(complex(1, 2), 'cm') as U;
    expect(q.toString()).toBe('(1 + 2i) cm');
    expect(String(q.toNumeric('mm'))).toBe('10 + 20i');
    expect(() => q.toNumber('mm')).toThrow(/imaginary/);
    expect((unit(complex(3, 0), 'cm') as U).toNumber('mm')).toBe(30);
  });
});

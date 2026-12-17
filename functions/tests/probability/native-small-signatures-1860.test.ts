import { describe, it, expect } from 'vitest';
import { BigNumber, Complex, Fraction } from '@danielsimonjr/mathts-core';
import {
  compile,
  conj,
  evaluate,
  index,
  matrix,
  multinomial,
  parse,
  pickRandom,
  pinv,
  resolve,
  seedProbabilityRng,
  sparse,
  subset,
  to,
  unit,
} from '../../src/index.js';

/**
 * Work packages 4 and 5 of the native-parity audit (#1860,
 * docs/reports/2026-11-30-native-mathjs-parity-audit.md): signatures that mathjs 15.3.0 has and
 * the native functions lacked. Each block checks the capability and the value.
 */

type U = { toNumeric(unit?: string): unknown; formatUnits(): string };
const u = (value: unknown, name?: string): U =>
  (name === undefined ? unit(value as string) : unit(value as number, name)) as unknown as U;
const call = (f: unknown, ...args: unknown[]): unknown =>
  (f as (...a: unknown[]) => unknown)(...args);
const toArr = (x: unknown): unknown => (x as { toArray(): unknown }).toArray();
const isMatrix = (x: unknown): boolean => (x as { isMatrix?: boolean } | null)?.isMatrix === true;

describe('conj(Unit)', () => {
  it('conjugates the value of a complex-valued unit and keeps the unit', () => {
    const r = call(conj, u(new Complex(2, 3), 'm')) as U;
    expect(r.formatUnits()).toBe('m');
    const v = r.toNumeric('m') as Complex;
    expect([v.re, v.im]).toEqual([2, -3]);
  });

  it('is the identity on a real-valued unit, in the shown unit', () => {
    const r = call(conj, u('2 cm')) as U;
    expect(r.formatUnits()).toBe('cm');
    expect(r.toNumeric('cm')).toBe(2);
  });

  it('maps over a collection of units', () => {
    const r = call(conj, [u(new Complex(1, -1), 'km'), u('3 s')]) as U[];
    const v = r[0].toNumeric('km') as Complex;
    expect([v.re, v.im]).toEqual([1, 1]);
    expect(r[1].toNumeric('s')).toBe(3);
  });

  it('does not change its argument', () => {
    const x = u(new Complex(2, 3), 'm');
    call(conj, x);
    expect((x.toNumeric('m') as Complex).im).toBe(3);
  });
});

describe('to on collections of units', () => {
  it('converts every unit of an Array to one target', () => {
    const r = call(to, [u('2 m'), u('3 cm')], u('cm')) as U[];
    expect(Array.isArray(r)).toBe(true);
    expect(r.map((x) => x.formatUnits())).toEqual(['cm', 'cm']);
    expect(r[0].toNumeric('cm')).toBe(200);
    expect(r[1].toNumeric('cm')).toBe(3);
  });

  it('keeps a Matrix a Matrix, with a string or a Unit target', () => {
    const r = call(to, matrix([u('2 m'), u('3 cm')] as unknown as number[]), 'mm');
    expect(isMatrix(r)).toBe(true);
    expect((toArr(r) as U[]).map((x) => x.toNumeric('mm'))).toEqual([2000, 30]);
  });

  it('converts one unit to a collection of targets', () => {
    const r = call(to, u('2 m'), ['cm', 'mm']) as U[];
    expect(r.map((x) => x.formatUnits())).toEqual(['cm', 'mm']);
    expect(r.map((x) => x.toNumeric())).toEqual([200, 2000]);
  });

  it('pairs units and targets element-wise, with broadcasting', () => {
    const pairs = call(to, [u('2 m'), u('3 m')], ['cm', 'mm']) as U[];
    expect(pairs.map((x) => x.toNumeric())).toEqual([200, 3000]);
    const grid = call(to, [[u('2 m')], [u('3 m')]], ['cm', 'mm']) as U[][];
    expect(grid.map((row) => row.map((x) => x.toNumeric()))).toEqual([
      [200, 2000],
      [300, 3000],
    ]);
  });

  it('gives a Matrix when either side is a Matrix', () => {
    const r = call(to, [u('2 m')], matrix(['cm'] as unknown as number[]));
    expect(isMatrix(r)).toBe(true);
    expect((toArr(r) as U[])[0].toNumeric('cm')).toBe(200);
  });

  it('rejects collections that do not broadcast', () => {
    expect(() => call(to, [u('2 m'), u('3 m')], ['cm', 'mm', 'km'])).toThrow(/mismatch/);
  });

  it('rejects an incompatible target inside a collection', () => {
    expect(() => call(to, [u('2 m')], 's')).toThrow();
  });
});

describe('pinv of a scalar', () => {
  it('is the reciprocal of a Complex value, and 0 for 0', () => {
    const r = call(pinv, new Complex(2, 1)) as Complex;
    expect(r).toBeInstanceOf(Complex);
    // 1 / (2 + i) = (2 - i) / 5
    expect(r.re).toBeCloseTo(0.4, 15);
    expect(r.im).toBeCloseTo(-0.2, 15);
    const z = call(pinv, new Complex(0, 0)) as Complex;
    expect(z).toBeInstanceOf(Complex);
    expect([z.re, z.im]).toEqual([0, 0]);
  });

  it('does not overflow for a large Complex value', () => {
    // |z|^2 = 2e600 overflows; 1 / (1e300 + 1e300 i) = (5e-301, -5e-301).
    const r = call(pinv, new Complex(1e300, 1e300)) as Complex;
    expect(r.re / 5e-301).toBeCloseTo(1, 14);
    expect(r.im / -5e-301).toBeCloseTo(1, 14);
    // |z|^2 = 1e-600 underflows to 0; 1 / (1e-300 i) = -1e300 i.
    const tiny = call(pinv, new Complex(0, 1e-300)) as Complex;
    expect(tiny.re).toBe(0);
    expect(tiny.im / -1e300).toBeCloseTo(1, 14);
  });

  it('keeps BigNumber and Fraction exact', () => {
    const b = call(pinv, new BigNumber(4)) as BigNumber;
    expect(b).toBeInstanceOf(BigNumber);
    expect(b.toString()).toBe('0.25');
    const b3 = call(pinv, new BigNumber(3)) as BigNumber;
    expect(
      b3.times(new BigNumber(3)).minus(new BigNumber(1)).abs().lessThan(new BigNumber('1e-60'))
    ).toBe(true);
    const zero = call(pinv, new BigNumber(0)) as BigNumber;
    expect(zero).toBeInstanceOf(BigNumber);
    expect(zero.isZero()).toBe(true);
    const f = call(pinv, new Fraction(1, 3)) as Fraction;
    expect(f).toBeInstanceOf(Fraction);
    expect(f.toString()).toBe('3');
    const fz = call(pinv, new Fraction(0)) as Fraction;
    expect(fz).toBeInstanceOf(Fraction);
    expect(fz.isZero()).toBe(true);
    expect((call(pinv, new Fraction(-2, 7)) as Fraction).toString()).toBe('-3.5');
  });

  it('keeps the number results', () => {
    expect(call(pinv, 4)).toBe(0.25);
    expect(call(pinv, 0)).toBe(0);
  });
});

describe('multinomial with mixed numeric types', () => {
  it('accepts a bigint next to a BigNumber, as mathjs does', () => {
    const r = call(multinomial, new BigNumber(2), 2n) as BigNumber;
    expect(r).toBeInstanceOf(BigNumber);
    expect(r.toString()).toBe('6');
    const a = call(multinomial, [new BigNumber(2), 2n]) as BigNumber;
    expect(a.toString()).toBe('6');
  });

  it('gives an exact bigint for bigint counts', () => {
    expect(call(multinomial, 2n, 2n)).toBe(6n);
    expect(call(multinomial, [2n, 1n, 1n])).toBe(12n);
    // C(200, 100), exact (SymPy binomial(200, 100)).
    expect(call(multinomial, 100n, 100n)).toBe(
      90548514656103281165404177077484163874504589675413336841320n
    );
    // Beyond 2^53 a count is not a safe number; the bigint stays exact: (2^60 + 1)! / (2^60)! 1!.
    expect(call(multinomial, 2n ** 60n, 1n)).toBe(2n ** 60n + 1n);
  });

  it('reads an integer Fraction as its integer', () => {
    expect(call(multinomial, new Fraction(2), 2)).toBe(6);
    const f = call(multinomial, new Fraction(2), 2n) as Fraction;
    expect(f).toBeInstanceOf(Fraction);
    expect(f.toString()).toBe('6');
    expect(() => call(multinomial, new Fraction(1, 2), 2)).toThrow(TypeError);
    expect(() => call(multinomial, -1n, 2n)).toThrow(TypeError);
  });

  it('keeps the number result of numbers', () => {
    expect(call(multinomial, 2, 1, 1)).toBe(12);
    expect(call(multinomial, 2, 2n)).toBe(6);
  });
});

describe('pickRandom with an options object', () => {
  const values = [10, 20, 30, 40];

  it('takes number, weights and elementWise', () => {
    seedProbabilityRng('wp5-options');
    const one = call(pickRandom, values, {});
    expect(values).toContain(one);
    const many = call(pickRandom, values, { number: 50 }) as number[];
    expect(many).toHaveLength(50);
    for (const v of many) expect(values).toContain(v);
    // `number: 1` gives an array of one, as in mathjs.
    expect(call(pickRandom, values, { number: 1 })).toHaveLength(1);
  });

  it('never picks a value of weight zero', () => {
    seedProbabilityRng('wp5-weights');
    const picks = call(pickRandom, values, { number: 2000, weights: [1, 0, 3, 0] }) as number[];
    expect(new Set(picks)).toEqual(new Set([10, 30]));
    // A single pick with weights only.
    for (let i = 0; i < 200; i++) {
      expect([10, 30]).toContain(call(pickRandom, values, { weights: [1, 0, 3, 0] }));
    }
    // The last positive weight is not the last entry: the rounding fallback must not pick 40.
    for (let i = 0; i < 2000; i++) {
      expect(call(pickRandom, values, [1, 1, 1, 0])).not.toBe(40);
    }
  });

  it('follows the weights in distribution', () => {
    seedProbabilityRng('wp5-distribution');
    const picks = call(pickRandom, [0, 1], { number: 20000, weights: [1, 3] }) as number[];
    const ones = picks.filter((p) => p === 1).length / picks.length;
    // p = 0.75, sd = sqrt(p(1-p)/n) = 0.0031; 6 sd.
    expect(Math.abs(ones - 0.75)).toBeLessThan(0.019);
  });

  it('picks whole rows with elementWise: false', () => {
    seedProbabilityRng('wp5-rows');
    const rows = [
      [1, 2],
      [3, 4],
    ];
    const row = call(pickRandom, rows, { elementWise: false }) as number[];
    expect(rows).toContainEqual(row);
    const picks = call(pickRandom, rows, { elementWise: false, number: 5 }) as number[][];
    expect(picks).toHaveLength(5);
    for (const r of picks) expect(rows).toContainEqual(r);
    const weighted = call(pickRandom, rows, {
      elementWise: false,
      number: 100,
      weights: [0, 1],
    }) as number[][];
    for (const r of weighted) expect(r).toEqual([3, 4]);
    // elementWise: true (the default) flattens.
    const flat = call(pickRandom, rows, { elementWise: true, number: 20 }) as number[];
    for (const v of flat) expect([1, 2, 3, 4]).toContain(v);
  });

  it('accepts a Matrix of values and a Matrix of weights', () => {
    seedProbabilityRng('wp5-matrix');
    const picks = call(pickRandom, matrix([1, 2, 3]), {
      number: 50,
      weights: matrix([0, 0, 1]),
    }) as { toArray(): unknown[] };
    expect(picks.toArray()).toEqual(new Array(50).fill(3));
  });

  it('ignores an unknown key, as mathjs does', () => {
    expect([1, 2]).toContain(call(pickRandom, [1, 2], { a: 2 }));
  });

  it('rejects weights of another length and a bad count', () => {
    expect(() => call(pickRandom, values, { weights: [1, 2] })).toThrow(RangeError);
    expect(() => call(pickRandom, values, { number: -1 })).toThrow(RangeError);
  });
});

describe('resolve, compile and evaluate of collections', () => {
  it('resolves an Array or a Matrix of nodes with an object scope', () => {
    const r = call(resolve, [parse('x'), parse('2')], { x: 3 }) as unknown[];
    expect(r.map(String)).toEqual(['3', '2']);
    const m = call(resolve, matrix([parse('x + y'), parse('y')] as unknown as number[]), {
      x: 1,
      y: parse('x'),
    });
    expect(isMatrix(m)).toBe(true);
    expect((toArr(m) as unknown[]).map(String)).toEqual(['1 + 1', '1']);
    const nested = call(resolve, [[parse('x')], [parse('x * 2')]], { x: 5 }) as unknown[][];
    expect(nested.map((row) => row.map(String))).toEqual([['5'], ['5 * 2']]);
  });

  it('keeps the cycle check in the collection form', () => {
    expect(() => call(resolve, [parse('x')], { x: parse('y'), y: parse('x') })).toThrow(
      ReferenceError
    );
  });

  it('compiles an Array of expression strings', () => {
    const compiled = call(compile, ['2', '3+1', 'x^2']) as Array<{
      evaluate(scope?: object): unknown;
    }>;
    expect(compiled).toHaveLength(3);
    expect(compiled.map((c) => c.evaluate({ x: 3 }))).toEqual([2, 4, 9]);
    const nested = call(compile, [['1'], ['2+2']]) as Array<Array<{ evaluate(): unknown }>>;
    expect(nested.map((row) => row.map((c) => c.evaluate()))).toEqual([[1], [4]]);
  });

  it('compiles and evaluates a Matrix of expression strings into a Matrix', () => {
    const m = matrix(['2', '3+1'] as unknown as number[]);
    const compiled = call(compile, m);
    expect(isMatrix(compiled)).toBe(true);
    const values = (toArr(compiled) as Array<{ evaluate(): unknown }>).map((c) => c.evaluate());
    expect(values).toEqual([2, 4]);
    const evaluated = call(evaluate, m);
    expect(isMatrix(evaluated)).toBe(true);
    expect(toArr(evaluated)).toEqual([2, 4]);
    expect(call(evaluate, [['1+1'], ['x']], { x: 7 })).toEqual([[2], [7]]);
  });

  it('applies the sandbox to every entry of a collection', () => {
    const blocked = ['evaluate("1")', 'parse("1")', 'f(x) = x', '[].constructor'];
    for (const expr of blocked) {
      let scalarError: unknown;
      try {
        (call(compile, expr) as { evaluate(): unknown }).evaluate();
      } catch (e) {
        scalarError = e;
      }
      expect(scalarError).toBeInstanceOf(Error);
      expect(() =>
        (call(compile, ['1', expr]) as Array<{ evaluate(): unknown }>).forEach((c) => c.evaluate())
      ).toThrow((scalarError as Error).message);
      expect(() => call(evaluate, matrix(['1', expr] as unknown as number[]))).toThrow(
        (scalarError as Error).message
      );
    }
  });

  it('still rejects a non-string entry', () => {
    expect(() => call(compile, [1, 2])).toThrow(TypeError);
  });
});

describe('sparse subset with a scalar replacement', () => {
  const values = (m: unknown): unknown => toArr(m);

  it('broadcasts a scalar over a range of a sparse matrix', () => {
    const s = sparse([
      [1, 2],
      [3, 4],
    ]);
    const r = call(subset, s, index([0, 1], [0, 1]), new Complex(2, 1));
    expect((r as { storage(): string }).storage()).toBe('sparse');
    const data = values(r) as Complex[][];
    for (const row of data) for (const v of row) expect([v.re, v.im]).toEqual([2, 1]);
    // The argument is not changed.
    expect(values(s)).toEqual([
      [1, 2],
      [3, 4],
    ]);
  });

  it('broadcasts over one column and over a one-axis index', () => {
    const s = sparse([
      [1, 2],
      [3, 4],
    ]);
    expect(values(call(subset, s, index([0, 1], 0), 9))).toEqual([
      [9, 2],
      [9, 4],
    ]);
    expect(values(call(subset, s, index([0, 1], 1), new BigNumber(3)))).toEqual([
      [1, new BigNumber(3)],
      [3, new BigNumber(3)],
    ]);
    // A one-axis index of a 2-D sparse matrix addresses the first column (mathjs).
    expect(values(call(subset, s, index([0, 1]), 9))).toEqual([
      [9, 2],
      [9, 4],
    ]);
  });

  it('broadcasts a row replacement and stores a zero as no entry', () => {
    const s = sparse([
      [1, 2],
      [3, 4],
    ]);
    expect(values(call(subset, s, index([0, 1], [0, 1]), [7, 8]))).toEqual([
      [7, 8],
      [7, 8],
    ]);
    const zeroed = call(subset, s, index([0, 1], [0, 1]), 0) as { density(): number };
    expect(zeroed.density()).toBe(0);
  });

  it('grows the matrix with the default value', () => {
    const s = sparse([
      [1, 2],
      [3, 4],
    ]);
    expect(values(call(subset, s, index([3], [0, 1]), 9, 5))).toEqual([
      [1, 2],
      [3, 4],
      [5, 5],
      [9, 9],
    ]);
    expect(values(call(subset, s, index([2, 3], [0, 1]), 9))).toEqual([
      [1, 2],
      [3, 4],
      [9, 9],
      [9, 9],
    ]);
  });

  it('keeps the dense results', () => {
    expect(
      call(
        subset,
        [
          [1, 2],
          [3, 4],
        ],
        index([0, 1], [0, 1]),
        new Fraction(1, 3)
      )
    ).toEqual([
      [new Fraction(1, 3), new Fraction(1, 3)],
      [new Fraction(1, 3), new Fraction(1, 3)],
    ]);
  });

  it('still rejects a replacement that does not broadcast', () => {
    const s = sparse([
      [1, 2],
      [3, 4],
    ]);
    expect(() => call(subset, s, index([0, 1], [0, 1]), [1, 2, 3])).toThrow();
  });
});

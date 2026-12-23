/**
 * `VectorAround` with correlated propagation, and the remaining `scipy.constants` names (#1710).
 * Expected values come from `units-1710-ref.py` (SciPy, and SymPy for the exact gradients).
 */
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import {
  Around,
  AroundReplace,
  Unit,
  VectorAround,
  isVectorAround,
  scipyConstants,
  yobi,
  yocto,
  yotta,
  zebi,
  zepto,
  zetta,
} from '../../../../src/index.js';
import { DimensionMismatchError } from '../../../../src/types/unit/errors.js';

const ref = JSON.parse(readFileSync(new URL('./units-1710-ref.json', import.meta.url), 'utf8'));
const { values, cov } = ref as { values: number[]; cov: number[][] };

function close(got: number, want: number, rel: number): void {
  expect(Math.abs(got - want)).toBeLessThanOrEqual(rel * Math.max(Math.abs(want), 1e-300));
}

describe('scipy.constants names (#1710)', () => {
  it('match SciPy exactly', () => {
    const named: Record<string, number> = { yobi, yocto, yotta, zebi, zepto, zetta };
    for (const [name, want] of Object.entries(ref.constants)) {
      expect(scipyConstants[name as keyof typeof scipyConstants]).toBe(want);
      if (name in named) expect(named[name]).toBe(want);
    }
  });

  it('leave the Unit year at the Julian year', () => {
    expect(new Unit(1, 'year').toNumeric('s')).toBe(scipyConstants.Julian_year);
    expect(scipyConstants.year).toBe(365 * 86400);
  });
});

describe('VectorAround (#1710)', () => {
  it('reads a covariance matrix, and gives back deviations and correlations', () => {
    const v = VectorAround(values, cov);
    expect(isVectorAround(v)).toBe(true);
    expect(v.value).toEqual(values);
    v.uncertainty.forEach((s, i) => close(s, Math.sqrt(cov[i]![i]!), 1e-15));
    v.correlation.forEach((r, i) => r.forEach((c, j) => close(c, ref.corr[i][j], 1e-14)));
    const same = VectorAround(values, [v.uncertainty, v.correlation]);
    same.covariance.forEach((r, i) => r.forEach((c, j) => close(c, cov[i]![j]!, 1e-14)));
    expect(v.toArray().map((a) => a.uncertainty)).toEqual(v.uncertainty);
  });

  it('propagates the correlations through AroundReplace', () => {
    const v = VectorAround(values, cov);
    for (const [text, want, sigma] of ref.propagated as [string, number, number][]) {
      const r = AroundReplace(text, v, ['x', 'y', 'z']);
      close(r.value, want, 1e-14);
      // The gradient comes from central differences.
      close(r.uncertainty, sigma, 1e-9);
    }
    const r = AroundReplace(
      (x, y) => x! - y!,
      VectorAround(values.slice(0, 2), [
        [0.04, 0.01],
        [0.01, 0.09],
      ])
    );
    close(r.uncertainty, Math.sqrt(0.11), 1e-10);
  });

  it('agrees with independent Around values when nothing is correlated', () => {
    const items = [Around(3, 0.1), Around(4, 0.2)];
    const f = (x: number, y: number): number => Math.hypot(x, y);
    const want = AroundReplace(f, items);
    for (const v of [VectorAround(items), VectorAround([3, 4], [0.1, 0.2])]) {
      const got = AroundReplace(f, v);
      expect(got.value).toBe(want.value);
      close(got.uncertainty, want.uncertainty, 1e-9);
      expect(v.correlation).toEqual([
        [1, 0],
        [0, 1],
      ]);
    }
  });

  it('cancels a fully correlated difference', () => {
    const v = VectorAround(
      [5, 3],
      [
        [0.5, 0.5],
        [
          [1, 1],
          [1, 1],
        ],
      ]
    );
    expect(AroundReplace((x, y) => x! - y!, v).uncertainty).toBeLessThan(1e-8);
    close(AroundReplace((x, y) => x! + y!, v).uncertainty, 1, 1e-9);
  });

  it('takes Units of different dimensions', () => {
    const v = VectorAround(
      [new Unit(2, 'm'), new Unit(20, 'degC')],
      [new Unit(5, 'cm'), new Unit(0.5, 'K')]
    );
    expect(v.unit).toEqual(['m', 'degC']);
    close(v.uncertainty[0]!, 0.05, 1e-14);
    close(v.uncertainty[1]!, 0.5, 1e-12);
    expect(v.toString()).toContain('± 0.05) m');
    expect(() => VectorAround([new Unit(2, 'm')], [new Unit(1, 's')])).toThrow();
    expect(() => VectorAround([2], [new Unit(1, 's')])).toThrow(DimensionMismatchError);
  });

  it('rejects wrong input', () => {
    const untyped = (...args: unknown[]): unknown => Reflect.apply(VectorAround, undefined, args);
    expect(() => VectorAround([], [])).toThrow(RangeError);
    expect(() => VectorAround([1, 2], [0.1])).toThrow(RangeError);
    expect(() => VectorAround([1], [-1])).toThrow(RangeError);
    expect(() => VectorAround([1], [NaN])).toThrow(RangeError);
    expect(() => VectorAround([1], [Infinity])).toThrow(RangeError);
    expect(() => untyped(['1'], [1])).toThrow(TypeError);
    expect(() => untyped([1], ['1'])).toThrow(TypeError);
    expect(() => untyped([1])).toThrow(TypeError);
    expect(() => untyped(1, 1)).toThrow(TypeError);
    // Not symmetric; an impossible covariance; a singular pair that no variance supports.
    const bad = [
      [
        [1, 0.5],
        [0.4, 1],
      ],
      [
        [1, 2],
        [2, 1],
      ],
      [
        [0, 1],
        [1, 1],
      ],
      [
        [-1, 0],
        [0, 1],
      ],
      [
        [1, NaN],
        [NaN, 1],
      ],
    ];
    for (const c of bad) expect(() => VectorAround([1, 2], c)).toThrow(RangeError);
    // Every pair is possible, the triple is not: the eigenvalues are 1.9, 1.9 and -0.8.
    const triple = [
      [1, -0.9, -0.9],
      [-0.9, 1, -0.9],
      [-0.9, -0.9, 1],
    ];
    expect(() => VectorAround([1, 2, 3], triple)).toThrow(RangeError);
    expect(() => VectorAround([Around(1, [0.1, 0.2])])).toThrow(RangeError);
  });

  it('rejects wrong use in AroundReplace', () => {
    const v = VectorAround([1, 2], [0.1, 0.1]);
    expect(() => AroundReplace('x + y', v, ['x'])).toThrow(TypeError);
    expect(() => AroundReplace((x) => Math.log(-x!), v)).toThrow(RangeError);
    expect(() => AroundReplace((() => 'a') as never, v)).toThrow(TypeError);
  });
});

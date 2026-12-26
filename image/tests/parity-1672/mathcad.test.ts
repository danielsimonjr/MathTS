/**
 * PTC Mathcad image rows of #1672 and #1673 against SciPy, NumPy, colorsys and scikit-image
 * (`mathcad-ref.py`). Mathcad cannot run here; the generator states the stand-in of each row.
 */
import { readFileSync } from 'node:fs';
import { describe, it, expect } from 'vitest';
import * as image from '../../src/index.js';
import { type RefCase, expectClose, runCases } from './close-to.js';

const ref = JSON.parse(readFileSync(new URL('./mathcad-ref.json', import.meta.url), 'utf8')) as {
  cases: RefCase[];
  callbacks: Record<'A' | 'funconv' | 'funconvWrap' | 'funcdeconv' | 'funmap', number[][]>;
};
// The functions integration suite runs the shared fixture's clip case.
const imageCases = ref.cases.filter((c) => c.fn !== 'clip');

describe('Mathcad recorded calls', () => {
  for (const fn of new Set(imageCases.map((c) => c.fn))) {
    it(fn, () => {
      runCases(
        imageCases.filter((c) => c.fn === fn),
        image,
        1e-12
      );
    });
  }
});

describe('Mathcad functions with callbacks', () => {
  const { A, ...cb } = ref.callbacks;
  const bell = (r: number, c: number): number => Math.exp(-(r * r + 2 * c * c) / 2);

  it('funconv and funcdeconv (1672-36, 1672-35)', () => {
    expectClose(image.funconv(A, bell, 2), cb.funconv, 1e-12);
    const blurred = image.funconv(A, bell, 2, { mode: 'wrap' });
    expectClose(blurred, cb.funconvWrap, 1e-12);
    expectClose(image.funcdeconv(blurred, bell, 2, 0.01), cb.funcdeconv, 1e-9);
  });

  it('funmap (1672-37)', () => {
    expectClose(
      image.funmap(A, (v) => Math.sqrt(v) + 1),
      cb.funmap,
      1e-12
    );
  });
});

describe('getnoise (1672-45)', () => {
  // Identity: the noise variance is the image variance divided by the ratio. The sample has
  // 10^4 values, so its variance is within 5% (3.5 standard errors) for a correct generator.
  const wave = Array.from({ length: 100 }, (_, r) =>
    Array.from({ length: 100 }, (__, c) => 10 * Math.sin(r / 7) * Math.cos(c / 5))
  );
  const stats = (m: number[][]): { mean: number; variance: number } => {
    const v = m.flat();
    const mean = v.reduce((a, b) => a + b, 0) / v.length;
    return { mean, variance: v.reduce((a, b) => a + (b - mean) ** 2, 0) / v.length };
  };

  it('reaches the requested signal-to-noise ratio', () => {
    const signal = stats(wave).variance;
    for (const o of [
      { snr: 4, options: { seed: 3 } },
      { snr: 4, options: { seed: 3, distribution: 'uniform' as const } },
      { snr: 10 * Math.log10(4), options: { seed: 5, unit: 'dB' as const } },
    ]) {
      const { mean, variance } = stats(image.getnoise(wave, o.snr, o.options) as number[][]);
      expect(Math.abs(mean)).toBeLessThan(0.1);
      expect(Math.abs((variance * 4) / signal - 1)).toBeLessThan(0.05);
    }
  });

  it('repeats with a seed', () => {
    const a = image.getnoise(wave, 2, { seed: 9 });
    expect(image.getnoise(wave, 2, { seed: 9 })).toEqual(a);
    expect(image.getnoise(wave, 2, { seed: 10 })).not.toEqual(a);
  });
});

describe('Mathcad edge cases', () => {
  it('handles empty images', () => {
    expect(image.invertimage([])).toEqual([]);
    expect(image.imhist([], 4)).toEqual([0, 0, 0, 0]);
    expect(image.kirsch([])).toEqual([]);
    expect(image.cnvxhull([[0, 0]])).toEqual([[0, 0]]);
  });

  it('passes NaN and Infinity through point operations', () => {
    expect(image.invertimage([[NaN, Infinity]], 1)).toEqual([[NaN, -Infinity]]);
    expect(image.rgbToHsv([[[NaN, 0, 0]]])).toEqual([[[NaN, NaN, NaN]]]);
  });

  it('rejects wrong types and ranges', () => {
    expect(() => image.invertimage('a' as never)).toThrow(TypeError);
    expect(() => image.rgbToHsv([[1, 2]])).toThrow();
    expect(() => image.blend([[1]], [[1, 2]])).toThrow(RangeError);
    expect(() => image.blend([[1]], [[1]], { mode: 'overlay' as never })).toThrow(TypeError);
    expect(() => image.levelmap([[3]], [0, 1])).toThrow(RangeError);
    expect(() => image.imhist([[0.5]])).toThrow(RangeError);
    expect(() => image.subcolor([[[1, 2, 3]]], 0, 3)).toThrow(RangeError);
    expect(() => image.canny([[1, NaN]], { low: 2, high: 1 })).toThrow(RangeError);
    expect(() => image.getnoise([[1, 2]], 0)).toThrow(RangeError);
    expect(() => image.funconv([[1]], () => 0, 1)).toThrow(RangeError);
  });
});

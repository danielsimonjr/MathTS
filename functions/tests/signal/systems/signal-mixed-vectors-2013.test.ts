import { expect, it } from 'vitest';
import { bignumber, evaluate, freqz, matrix, zpk2tf } from '../../../src/index.js';

type BoxedVector<T> = { size(): number[]; toArray(): T[] };
type Response = { h: BoxedVector<{ re: number; im: number }>; w: BoxedVector<number> };

const b = [1, 2];
const a = [1, 0.5];
const bins = [0, Math.PI / 4, Math.PI / 2, (3 * Math.PI) / 4];
// scipy.signal.freqz(b, a, worN=4) with SciPy 1.17.0.
const amplitudes = [
  [2, 0],
  [1.9251718859622269, -0.541953143270378],
  [1.6, -1.2],
  [0.4277692905083616, -1.9537178491527307],
];

it.each(['b', 'a', 'w'])('freqz accepts a boxed %s independently', (boxed) => {
  const scope = {
    b: boxed === 'b' ? matrix(b) : b,
    a: boxed === 'a' ? matrix(a) : a,
    w: boxed === 'w' ? matrix(bins) : 4,
  };
  for (const result of [
    freqz(scope.b, scope.a, scope.w),
    evaluate('freqz(b,a,w)', scope),
  ] as unknown as Response[]) {
    expect(result.w.size()).toEqual([4]);
    expect(result.h.size()).toEqual([4]);
    expect(result.w.toArray()).toEqual(bins);
    const samples = result.h.toArray();
    for (const [i, [re, im]] of amplitudes.entries()) {
      expect(samples[i].re).toBeCloseTo(re, 13);
      expect(samples[i].im).toBeCloseTo(im, 13);
    }
  }
});

it.each(['z', 'p'])('zpk2tf accepts a boxed %s independently', (boxed) => {
  const z = boxed === 'z' ? matrix([1]) : [1];
  const p = boxed === 'p' ? matrix([-1, 2]) : [-1, 2];
  // scipy.signal.zpk2tf([1], [-1,2], 2).
  for (const result of [zpk2tf(z, p, 2), evaluate('zpk2tf(z,p,2)', { z, p })] as unknown as {
    re: number;
    im: number;
  }[][][]) {
    expect(result.map((poly) => poly.map((c) => [c.re, c.im]))).toEqual([
      [
        [2, 0],
        [-2, 0],
      ],
      [
        [1, 0],
        [-1, 0],
        [-2, 0],
      ],
    ]);
  }
});

it('keeps exact coefficients for mixed root vectors with a default gain', () => {
  const z = matrix([9007199254740993n]);
  const p = [-2n];
  for (const result of [zpk2tf(z, p), evaluate('zpk2tf(z,p)', { z, p })]) {
    expect(result).toEqual([
      [1n, -9007199254740993n],
      [1n, 2n],
    ]);
  }
});

it('preserves serialized field order for the default and explicit frequency grids', () => {
  const coefficients = matrix(b);
  expect(Object.keys(freqz(coefficients, a) as Response)).toEqual(['w', 'h']);
  expect(Object.keys(freqz(coefficients, a, 4) as Response)).toEqual(['h', 'w']);
  expect(Object.keys(freqz(b, a))).toEqual(['h', 'w']);
});

it('uses a converted numeric count to generate the frequency grid', () => {
  const coefficients = matrix(b);
  const grid = bignumber(4);
  for (const result of [
    freqz(coefficients, a, grid),
    evaluate('freqz(b,a,n)', { b: coefficients, a, n: grid }),
  ] as Response[]) {
    expect(result.w.toArray()).toEqual(bins);
  }
});

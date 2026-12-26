import { describe, it, expect } from 'vitest';
import {
  braidRepresentation,
  lensSpaceWRT,
  turaevViro,
  fibonacciCategory,
  isingCategory,
  cyclicCategory,
} from '../src/index.js';
import { power } from '../src/checks.js';

describe('braids and oriented 3-manifold invariants', () => {
  const fib = fibonacciCategory();
  const vertices = [0, 1, 2, 3, 4];
  const sphere = vertices.map((x) => vertices.filter((y) => x !== y));
  it('represents Artin relations, distant commutation and inverses', () => {
    const braid = (word: number[]) => braidRepresentation(fib, 1, 4, 1, word).matrix;
    expect(braid([]).length).toBe(3);
    expect(braid([1, 2, 1])).toEqual(braid([2, 1, 2]));
    expect(braid([1, 3])).toEqual(braid([3, 1]));
    expect(braid([2, -2])).toEqual(braid([]));
    expect(braid([1])).not.toEqual(braid([2]));
    const z4 = cyclicCategory(4);
    expect(braidRepresentation(z4, 1, 4, 0, [3]).matrix[0][0].equals(z4.T[1])).toBe(true);
    expect(braidRepresentation(z4, 1, 4, 1, [3]).matrix).toEqual([]);
    expect(() => braidRepresentation(fib, 1, 3, 1, [3])).toThrow();
    expect(() => braidRepresentation(fib, 1, 30, 1, [])).toThrow();
  });
  it('normalizes S³ and S¹ × S² with framing correction', () => {
    expect(lensSpaceWRT(fib, 0).equals(1n)).toBe(true);
    expect(lensSpaceWRT(fib, 1).mul(fib.D).equals(1n)).toBe(true);
    expect(lensSpaceWRT(fib, 5, 2).equals(lensSpaceWRT(fib, 5, 3))).toBe(true);
    expect(lensSpaceWRT(cyclicCategory(2), 2).equals(0n)).toBe(true);
    expect(() => lensSpaceWRT(fib, -2)).toThrow();
    expect(() => lensSpaceWRT(fib, 4, 2)).toThrow();
    expect(() => lensSpaceWRT(fib, 200, 199)).toThrow();
    expect(() => power(fib.D, Infinity)).toThrow();
  });
  for (const [name, m] of [
    ['Fibonacci', fib],
    ['Ising', isingCategory()],
    ['Z/3', cyclicCategory(3)],
    ['Z/4', cyclicCategory(4)],
  ] as const) {
    it(
      'compares an independent S³ state sum with the norm square for ' + name,
      () => {
        const tv = turaevViro(m, sphere);
        const wrt = lensSpaceWRT(m, 1);
        expect(tv.mul(m.D).mul(m.D).equals(1n)).toBe(true);
        expect(tv.equals(wrt.mul(wrt.conjugate()))).toBe(true);
      },
      30000
    );
  }
  it('preserves the Z/2 sum after stellar subdivision', () => {
    const m = cyclicCategory(2);
    const refined = [
      ...sphere.slice(1),
      ...sphere[0].map((x) => [...sphere[0].filter((y) => x !== y), 5]),
    ];
    expect(turaevViro(m, refined)).toEqual(turaevViro(m, sphere));
  });
  it('rejects bad gluings and stops before exceeding the state bound', () => {
    expect(() => turaevViro(fib, sphere, 1)).toThrow(/budget/);
    expect(() => turaevViro(fib, [])).toThrow();
    expect(() => turaevViro(fib, [[0, 1, 2, 2]])).toThrow();
    expect(() => turaevViro(fib, sphere.slice(1))).toThrow();
    expect(() => turaevViro(fib, [...sphere, ...sphere.map((t) => t.map((v) => v + 5))])).toThrow(
      /connected/
    );
    const rp2 = ['012', '013', '024', '035', '045', '125', '134', '145', '234', '235'];
    const suspension = rp2.flatMap((t) => [6, 7].map((x) => [...t.split('').map(Number), x]));
    expect(() => turaevViro(fib, suspension)).toThrow(/orientable/);
  });
});

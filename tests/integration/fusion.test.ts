import { it, expect } from 'vitest';
import { wigner6j } from '@danielsimonjr/mathts-functions';
import { su2Category } from '../../fusion/src/index.js';

it('recovers the classical all-spin-one 6j in the large-level limit', () => {
  // The two Racah terms at s=3,4 simplify to ([5]-1)/[4]!.
  function allOnes(k: number): number {
    const t = Math.PI / (k + 2);
    const q = (j: number) => Math.sin(j * t) / Math.sin(t);
    return (q(5) - 1) / (q(2) * q(3) * q(4));
  }
  for (const k of [4, 6]) {
    const m = su2Category(k);
    // Equal intermediate spins cancel the gauge factors. Remove the dimension.
    const z = m.F(2, 2, 2, 2, 2, 2).div(m.dimensions[2]);
    const real = z.coefficients.reduce(
      (s, x, i) =>
        s + (Math.cos((2 * Math.PI * i) / z.order) * Number(x.numerator)) / Number(x.denominator),
      0
    );
    expect(real).toBeCloseTo(allOnes(k), 13);
  }
  const classical = wigner6j(1, 1, 1, 1, 1, 1);
  expect(classical).toBeCloseTo(1 / 6, 14);
  expect(allOnes(1_000_000)).toBeCloseTo(classical, 10);
});

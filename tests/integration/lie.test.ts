import { describe, it, expect } from 'vitest';
import { clebschGordan, wigner3j, wigner6j, WignerD } from '@danielsimonjr/mathts-functions';
import { lieCharacter, tensorDecomposition, weylDimension } from '../../lie/src/index.js';

describe('A1 labels and SU(2) spins', () => {
  it('matches the angular-momentum selection rule and exact dimensions', () => {
    for (let m = 0; m <= 4; m++)
      for (let n = 0; n <= 4; n++) {
        const terms = tensorDecomposition('A1', [m], [n]);
        expect(terms.reduce((s, t) => s + weylDimension('A1', t.weight) * t.multiplicity, 0n)).toBe(
          BigInt((m + 1) * (n + 1))
        );
        for (let k = 0; k <= m + n; k++) {
          const expected = terms.find((t) => t.weight[0] === k)?.multiplicity ?? 0n;
          let total = 0;
          for (const {
            weight: [a],
          } of lieCharacter('A1', [m])) {
            const b = k - a;
            if (Math.abs(b) > n || (n - b) % 2 !== 0) continue;
            const cg = clebschGordan(m / 2, a / 2, n / 2, b / 2, k / 2, k / 2);
            total += cg * cg;
          }
          expect(total).toBeCloseTo(Number(expected), 11);
        }
      }
  });
  it('retains spin-half phases in the physics convention', () => {
    const j = Number(weylDimension('A1', [1]) - 1n) / 2;
    expect(wigner3j(j, j, 0, j, -j, 0)).toBeCloseTo(1 / Math.sqrt(2), 12);
    expect(wigner6j(j, j, 0, j, j, 0)).toBeCloseTo(-0.5, 12);
    const alpha = 0.5,
      beta = 1,
      gamma = 0.25;
    const d = WignerD([j, j, -j], -alpha, -beta, -gamma);
    expect(d.re).toBeCloseTo(-Math.sin(beta / 2) * Math.cos((alpha - gamma) / 2), 12);
    expect(d.im).toBeCloseTo(Math.sin(beta / 2) * Math.sin((alpha - gamma) / 2), 12);
  });
});

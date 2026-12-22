/**
 * Differential tests for complex & analytically continued hypergeometric functions
 * (hyp0f1, hyp1f1, hyp2f1, pFq), polylogarithm (polylog), and Lerch transcendent (lerchPhi)
 * (GitHub issue #1627, rows 15, 20, 38, 39, 40, 43).
 *
 * Oracle: mpmath 1.3.0 (dps=40), pinned in `oracle-1627-ref.json`.
 */
import { describe, it, expect } from 'vitest';
import { Complex } from '@danielsimonjr/mathts-core';
import { hyp0f1, hyp1f1, hyp2f1, pFq, polylog, lerchPhi } from '../../../src/index.js';
import oracle from './oracle-1627-ref.json';
import { assertCxClose, expectCx } from './helpers.js';

function mkArg(pair: readonly number[]): number | Complex {
  return pair[1] === 0 ? pair[0] : new Complex(pair[0], pair[1]);
}

describe('#1627 Hypergeometric 0F1, 1F1, 2F1, pFq complex & analytic continuation (mpmath 1.3.0)', () => {
  it('hyp0f1 matches mpmath on complex b and z', () => {
    for (const row of oracle.hyp0f1) {
      const actual = hyp0f1(mkArg(row.b), mkArg(row.z));
      assertCxClose(actual, row.val, 1e-11, `hyp0f1(${row.b}, ${row.z})`);
    }
    expect(Number.isNaN(expectCx(hyp0f1(2, new Complex(NaN, 1))).re)).toBe(true);
  });

  it('hyp1f1 fixes complex modulus coercion bug and matches mpmath across C', () => {
    // Audited bug repro: hyp1f1(1, 2, 1 + i) = (e^(1+i) - 1)/(1+i) = 1.3780246135473637 + 0.9093306736314786i
    const repro = hyp1f1(1, 2, new Complex(1, 1));
    expect(repro).toBeInstanceOf(Complex);
    assertCxClose(repro, [1.3780246135473637, 0.9093306736314786], 1e-13, 'hyp1f1(1,2,1+i)');

    for (const row of oracle.hyp1f1) {
      const actual = hyp1f1(mkArg(row.a), mkArg(row.b), mkArg(row.z));
      assertCxClose(actual, row.val, 1e-10, `hyp1f1(${row.a}, ${row.b}, ${row.z})`);
    }
  });

  it('hyp2f1 analytically continues across all Kummer regions, corners, branch cut, and C', () => {
    for (const row of oracle.hyp2f1) {
      const actual = hyp2f1(mkArg(row.a), mkArg(row.b), mkArg(row.c), mkArg(row.z));
      assertCxClose(actual, row.val, 1e-9, `hyp2f1(${row.a}, ${row.b}, ${row.c}, ${row.z})`);
    }
    expect(Number.isNaN(expectCx(hyp2f1(1, 2, 3, NaN)).re)).toBe(true);
  });

  it('pFq supports complex parameter vectors and arguments', () => {
    for (const row of oracle.pFq) {
      const a = row.a.map(mkArg);
      const b = row.b.map(mkArg);
      const z = mkArg(row.z);
      assertCxClose(
        pFq(a, b, z),
        row.val,
        1e-10,
        `pFq(${JSON.stringify(row.a)}, ${JSON.stringify(row.b)}, ${row.z})`
      );
    }
  });
});

describe('#1627 Polylog and LerchPhi analytic continuation & complex inputs (mpmath 1.3.0)', () => {
  it('polylog(s, z) matches mpmath for |z| >= 1, branch cut (1, +inf), negative integers, and complex s, z', () => {
    for (const row of oracle.polylog) {
      const actual = polylog(mkArg(row.s), mkArg(row.z));
      assertCxClose(actual, row.val, 1e-10, `polylog(${row.s}, ${row.z})`);
    }
    // Branch cut continuity from below: Li_2(2) = pi^2/4 - i*pi*ln(2)
    assertCxClose(
      polylog(2, 2),
      [(Math.PI * Math.PI) / 4, -Math.PI * Math.LN2],
      1e-12,
      'polylog(2, 2) branch cut'
    );
    expect(Number.isNaN(expectCx(polylog(2, NaN)).re)).toBe(true);
  });

  it('lerchPhi(z, s, a) matches mpmath for |z| >= 1, branch cut, and complex z, s, a', () => {
    for (const row of oracle.lerchPhi) {
      const actual = lerchPhi(mkArg(row.z), mkArg(row.s), mkArg(row.a));
      assertCxClose(actual, row.val, 1e-9, `lerchPhi(${row.z}, ${row.s}, ${row.a})`);
    }
    // Pole at non-positive integer a throws DomainError
    expect(() => lerchPhi(0.5, 2, 0)).toThrow(/non-positive integer/);
    expect(() => lerchPhi(0.5, 2, -2)).toThrow(/non-positive integer/);
    expect(Number.isNaN(expectCx(lerchPhi(NaN, 2, 1)).re)).toBe(true);
  });
});

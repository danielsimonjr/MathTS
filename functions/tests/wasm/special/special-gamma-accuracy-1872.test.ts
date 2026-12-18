/**
 * #1872: `lgamma` on numbers is within one ulp, and so is the Γ kernel `gammaNonIntegerScalar`.
 *
 * Before, `lgamma` used the Lanczos approximation g = 7, n = 9 (`lgamma(0.5)` about 5 ulps off,
 * and 4e16 ulps of the small result next to 1). Now ln|Γ| is evaluated in double-double arithmetic
 * and rounded once (`lgammaScalar` and `gammaLogAbsDD` in `src/wasm/special/log-gamma-dd.ts`). The public `gamma` is
 * not switched to the new kernel (compat pins its mathjs values; see the describe below).
 *
 * Reference: `helpers/gamma-reference.ts`, decimal.js at 110 digits, Stirling's series with 40
 * terms after an exact shift to z ≥ 60, the reflection formula for x < 0 — independent of the code
 * under test. Errors are in ulps of the double nearest to the reference.
 *
 * Bound: 1 ulp. Measured maxima (asserted below): gamma 0.499 ulp (positive), 0.500 (negative);
 * lgamma 0.509 (positive, at 1.7159), 0.503 (negative, at −2.6075, next to a zero of ln|Γ|). On the negative axis ln|Γ| has zeros (between
 * −2 and −3, …); the sweep below measures their neighbourhood too.
 */
import { describe, expect, it } from 'vitest';
import { gamma, lgamma, struveH, struveL } from '../../../src/index.js';
import { gammaNonIntegerScalar } from '../../../src/wasm/special/scalars.js';
import {
  RefDecimal,
  refGamma,
  refLogGamma,
  toExact,
  ulpsOff,
} from '../../helpers/gamma-reference.js';

const BOUND = 1;
/** The decimal.js reference takes a few seconds per sweep; under a loaded suite allow more. */
const SWEEP_TIMEOUT = 120_000;

function lcg(seed: number): () => number {
  let s = seed;
  return () => (s = (s * 1103515245 + 12345) % 2147483648) / 2147483648;
}

/** Positive non-integers: 1e-300 … 171.6, half-integers, and neighbours of 1 and 2. */
function positivePoints(): number[] {
  const r = lcg(1872);
  const p: number[] = [];
  for (let e = -300; e <= 2; e += 1.5) p.push(10 ** e * (1 + r()));
  for (let i = 0; i < 80; i++) p.push(r() * 171.6);
  for (let i = 0; i < 80; i++) p.push(r() * 14);
  for (let k = 0; k <= 170; k += 3) p.push(k + 0.5);
  for (const c of [1, 2]) {
    for (let e = -16; e <= -1; e += 0.5) {
      p.push(c + 10 ** e);
      p.push(c - 10 ** e);
    }
  }
  return p.filter((x) => !Number.isInteger(x) && x < 171.6);
}

/** Negative non-integers: the shift region (−12, 0), the reflection region, next to the poles. */
function negativePoints(): number[] {
  const r = lcg(18720);
  const p: number[] = [];
  for (let i = 0; i < 80; i++) p.push(-r() * 30);
  for (let i = 0; i < 30; i++) p.push(-r() * 185);
  for (let k = 1; k <= 30; k += 1) {
    for (const d of [1e-14, 1e-8, 1e-3, 0.5]) {
      p.push(-k + d);
      p.push(-k - d);
    }
  }
  // Next to the zeros of ln|Γ| between −2 and −3 (|Γ| = 1 at −2.4570… and −2.7476…).
  for (let i = 0; i <= 40; i++) p.push(-2.45 - i * 0.0075);
  return p.filter((x) => !Number.isInteger(x));
}

interface Worst {
  ulps: number;
  at: number;
}

function worstOf(
  points: number[],
  f: (x: number) => number,
  ref: (x: number) => InstanceType<typeof RefDecimal>
): Worst {
  const w: Worst = { ulps: 0, at: NaN };
  for (const x of points) {
    const e = ulpsOff(f(x), ref(x));
    if (e > w.ulps) {
      w.ulps = e;
      w.at = x;
    }
  }
  return w;
}

describe('gammaNonIntegerScalar, the double-double Γ kernel (#1872)', () => {
  // The public `gamma` keeps its Lanczos path: compat serves `gamma`, `factorial` and `zeta` from
  // it, and compat's oracle tests pin the mathjs 15.3.0 values (`0.5!` = 0.8862269254527576,
  // zeta(−3)). This kernel is the accurate Γ for a non-integer, ready for that decision.
  it(
    'is within 1 ulp on positive non-integers from 1e-300 to 171.6 (measured 0.499)',
    () => {
      const w = worstOf(positivePoints(), gammaNonIntegerScalar, refGamma);
      expect(w.ulps, `at ${w.at}`).toBeLessThanOrEqual(0.499);
      expect(w.ulps).toBeLessThanOrEqual(BOUND);
    },
    SWEEP_TIMEOUT
  );

  it(
    'is within 1 ulp on negative non-integers (measured 0.500)',
    () => {
      const w = worstOf(negativePoints(), gammaNonIntegerScalar, refGamma);
      expect(w.ulps, `at ${w.at}`).toBeLessThanOrEqual(0.5);
    },
    SWEEP_TIMEOUT
  );

  it('Γ(3.5) = 15√π/8 = 3.3233509704478426 (the Lanczos gamma(3.5): 3.3233509704478403)', () => {
    // 15√π/8 in decimal.js at 110 digits, rounded once to double.
    const ref = RefDecimal.acos(-1).sqrt().times(15).div(8);
    expect(ref.toNumber()).toBe(3.3233509704478426);
    expect(gammaNonIntegerScalar(3.5)).toBe(ref.toNumber());
    expect(gamma(3.5)).toBe(3.3233509704478403);
  });

  it('overflows and underflows where Γ does', () => {
    expect(gammaNonIntegerScalar(171.62)).toBeLessThan(Number.MAX_VALUE);
    expect(gammaNonIntegerScalar(171.63)).toBe(Infinity);
    expect(gammaNonIntegerScalar(1e-309)).toBe(Infinity);
    // Γ has the sign (−1)^k on (−k, −k + 1), and underflows to a signed zero below about −190.
    expect(Object.is(gammaNonIntegerScalar(-200.5), -0)).toBe(true);
    expect(Object.is(gammaNonIntegerScalar(-201.5), 0)).toBe(true);
  });
});

describe('lgamma on numbers (#1872)', () => {
  it(
    'is within 1 ulp on positive non-integers, near 1 and 2, and up to 1e305 (measured 0.509)',
    () => {
      const big = [1e10, 1e20, 7e18, 2 ** 52 + 1, 2 ** 53, 1e100, 1e200, 1e305, 2.5e305];
      const w = worstOf(
        [...positivePoints(), ...big],
        (x) => lgamma(x) as number,
        (x) => refLogGamma(x).log
      );
      expect(w.ulps, `at ${w.at}`).toBeLessThanOrEqual(0.509);
      expect(w.ulps).toBeLessThanOrEqual(BOUND);
    },
    SWEEP_TIMEOUT
  );

  it(
    'is within 1 ulp on negative non-integers (measured 0.503)',
    () => {
      const w = worstOf(
        negativePoints(),
        (x) => lgamma(x) as number,
        (x) => refLogGamma(x).log
      );
      expect(w.ulps, `at ${w.at}`).toBeLessThanOrEqual(0.503);
      expect(w.ulps).toBeLessThanOrEqual(BOUND);
    },
    SWEEP_TIMEOUT
  );

  it('lgamma(0.5) = ln(π)/2 = 0.5723649429247001 (before: 0.5723649429246995)', () => {
    const ref = RefDecimal.acos(-1).ln().div(2);
    expect(ref.toNumber()).toBe(0.5723649429247001);
    expect(lgamma(0.5)).toBe(ref.toNumber());
  });

  it('is exactly 0 at 1 and 2, +Infinity at the poles and above 2.56e305', () => {
    expect(lgamma(1)).toBe(0);
    expect(lgamma(2)).toBe(0);
    expect(lgamma(0)).toBe(Infinity);
    expect(lgamma(-3)).toBe(Infinity);
    expect(lgamma(Infinity)).toBe(Infinity);
    expect(lgamma(2.6e305)).toBe(Infinity);
  });

  it('lgamma(2n ** 60n) is about 4.6e19 within 1 ulp (before: a safe-integer error)', () => {
    const n = 2n ** 60n;
    const got = lgamma(n) as number;
    // ln Γ(2^60) by Stirling's series at the exact integer (decimal.js; the series terms beyond
    // 1/(12z) are below 1e-36 there).
    const z = toExact(2 ** 60);
    const ref = z
      .minus(0.5)
      .times(z.ln())
      .minus(z)
      .plus(RefDecimal.acos(-1).times(2).ln().div(2))
      .plus(new RefDecimal(1).div(z.times(12)));
    expect(ulpsOff(got, ref)).toBeLessThanOrEqual(BOUND);
    expect(got).toBeGreaterThan(4.5e19);
    // A bigint that is not a double (2^60 + 1): ln Γ(z + 1) = ln Γ(z) + ln z.
    const odd = 2n ** 60n + 1n;
    const refOdd = ref.plus(z.ln());
    expect(ulpsOff(lgamma(odd) as number, refOdd)).toBeLessThanOrEqual(BOUND);
  });
});

describe('Struve H0 and L0 take ln Γ from lgammaScalar (#1872)', () => {
  /** H0(1) (sign −1) or L0(1) (sign +1) by the defining series Σ (±1)^k (1/2)^(2k+1)/Γ(k + 3/2)². */
  function struveRef(sign: 1 | -1): InstanceType<typeof RefDecimal> {
    const pi = RefDecimal.acos(-1);
    let sum = new RefDecimal(0);
    for (let k = 0; k < 60; k++) {
      let g = pi.sqrt();
      for (let j = 0; j <= k; j++) g = g.times(j + 0.5);
      const t = new RefDecimal(0.5).pow(2 * k + 1).div(g.times(g));
      sum = sign < 0 && k % 2 === 1 ? sum.minus(t) : sum.plus(t);
    }
    return sum;
  }

  it('struveH(0, 1) and struveL(0, 1) are closer to the series than with the Lanczos ln Γ', () => {
    const h = struveRef(-1);
    const l = struveRef(1);
    // The values before #1872: 0.5686566270482877 and 0.7102431859378905.
    expect(ulpsOff(struveH(0, 1) as number, h)).toBeLessThan(ulpsOff(0.5686566270482877, h));
    expect(ulpsOff(struveL(0, 1) as number, l)).toBeLessThan(ulpsOff(0.7102431859378905, l));
    // The rest is the rounding of the double series itself (measured 0.3 and 1.62 ulps).
    expect(ulpsOff(struveH(0, 1) as number, h)).toBeLessThanOrEqual(2);
    expect(ulpsOff(struveL(0, 1) as number, l)).toBeLessThanOrEqual(2);
  });
});

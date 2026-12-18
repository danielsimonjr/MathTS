/**
 * Dispatch-correctness tests for the polynomial WASM bridge (Slice 3.7).
 *
 * Strategy:
 *   1. Below-threshold paths — pure-JS fallback must be numerically
 *      correct for small inputs (no WASM module needed).
 *   2. Above-threshold paths — with the AS binary loaded (`AS_WASM_PATH`
 *      from ./helpers/wasm-spy), prove the typed function actually executed
 *      its AS kernel (`countExportCalls` > 0 — a silent JS fallback would
 *      produce the same answer) and matches the JS path. The WASM groups are
 *      gated on `AS_WASM_PATH` like the other AS suites, but the build
 *      guarantees the binary, so a non-skipping presence test turns its
 *      absence into a failure instead of a silent skip.
 *   3. Round-trip invariant: for any num and den with deg(den) > 0,
 *      `num = den · quotient + remainder` and `deg(remainder) < deg(den)`.
 *   4. Edge cases: empty / zero / length-1 polynomials.
 */

import { describe, it, expect, beforeAll, afterAll } from 'vitest';

import {
  polymul,
  polynomialGCD,
  polynomialLCM,
  polynomialQuotient,
  polynomialRemainder,
  polyadd,
  discriminant,
  resultant,
} from '../../src/typed/algebra.js';
import {
  WASM_POLY_THRESHOLD,
  resetPolyWasm,
  discriminantDispatch,
  resultantDispatch,
} from '../../src/wasm/poly/wasm-bridge.js';
import { wasmLoader } from '../../src/wasm/WasmLoader.js';
import { AS_WASM_PATH, AS_WASM_MISSING_MESSAGE, countExportCalls } from '../helpers/wasm-spy.js';
import { overrideWasmPolicy } from '../../src/wasm/policy.js';

// These tests prove the AS kernels themselves (they run, and they match JS), so they let
// every bridge reach its kernel. In production the measured dispatch policy
// (src/wasm/policy.ts) keeps most kernels on their JS path even after `loadWasm()`.
let restoreWasmPolicy = (): void => {};
beforeAll(() => {
  restoreWasmPolicy = overrideWasmPolicy({ '*': { min: 0 } });
});
afterAll(() => {
  restoreWasmPolicy();
});

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

/** JS-oracle poly mul (no WASM). */
function jsMul(a: number[], b: number[]): number[] {
  if (a.length === 0 || b.length === 0) return [0];
  const out = new Array(a.length + b.length - 1).fill(0);
  for (let i = 0; i < a.length; i++) {
    for (let j = 0; j < b.length; j++) {
      out[i + j] += a[i] * b[j];
    }
  }
  return out;
}

/** JS-oracle poly div-mod (no WASM). */
function jsDivMod(a: number[], b: number[]): [number[], number[]] {
  if (b.length === 0) throw new Error('division by zero');
  if (a.length < b.length) return [[], [...a]];
  const rem = [...a];
  const qLen = a.length - b.length + 1;
  const quot = new Array(qLen).fill(0);
  const bn = b[b.length - 1];
  for (let i = qLen - 1; i >= 0; i--) {
    quot[i] = rem[i + b.length - 1] / bn;
    for (let j = 0; j < b.length; j++) rem[i + j] -= quot[i] * b[j];
  }
  return [quot, rem.slice(0, b.length - 1)];
}

/** Poly eval at x (for verification). */
function polyEval(coeffs: number[], x: number): number {
  let r = 0;
  for (let i = coeffs.length - 1; i >= 0; i--) r = r * x + coeffs[i];
  return r;
}

/** Absolute max difference between two arrays (same length). */
function maxDiff(a: number[], b: number[]): number {
  let d = 0;
  for (let i = 0; i < a.length; i++) d = Math.max(d, Math.abs(a[i] - b[i]));
  return d;
}

// ---------------------------------------------------------------------------
// Round-trip verifier: num ≡ den · quot + rem  and  deg(rem) < deg(den)
// ---------------------------------------------------------------------------
function verifyRoundTrip(num: number[], den: number[], tol: number = 1e-9): void {
  const quot = polynomialQuotient(num, den);
  const rem = polynomialRemainder(num, den);

  // deg(rem) < deg(den)
  const effDenDeg = den.length - 1;
  const remDeg = (() => {
    let d = rem.length - 1;
    while (d > 0 && rem[d] === 0) d--;
    return d;
  })();
  expect(remDeg).toBeLessThan(effDenDeg);

  // num(x) ≈ den(x)·quot(x) + rem(x)  for a handful of test points
  const xs = [-2, -1, 0, 0.5, 1, 2, Math.PI];
  for (const x of xs) {
    const lhs = polyEval(num, x);
    const denQ = jsMul(den, quot);
    const rhs = polyEval(polyadd(denQ, rem), x);
    expect(Math.abs(lhs - rhs)).toBeLessThan(tol);
  }
}

// ===========================================================================
// Suite 1: Pure-JS / below-threshold correctness (no WASM artifact needed)
// ===========================================================================

describe('polynomial algebra — below-threshold correctness (pure JS)', () => {
  it('polymul: (1+x)^2 = 1 + 2x + x^2', () => {
    expect(polymul([1, 1], [1, 1])).toEqual([1, 2, 1]);
  });

  it('polymul: [1] × [1,2,3] = [1,2,3]', () => {
    expect(polymul([1], [1, 2, 3])).toEqual([1, 2, 3]);
  });

  it('polymul: empty polynomial gives [0]', () => {
    expect(polymul([], [1, 2])).toEqual([0]);
    expect(polymul([1, 2], [])).toEqual([0]);
  });

  it('polymul: zero polynomial × anything = [0]', () => {
    expect(polymul([0], [3, 4, 5])).toEqual([0]);
  });

  it('polymul matches JS oracle for degree-5 × degree-4 product', () => {
    const a = [1, -2, 3, -4, 5, -6];
    const b = [2, 0, -1, 3, 7];
    const oracle = jsMul(a, b);
    const result = polymul(a, b);
    expect(result.length).toBe(oracle.length);
    expect(maxDiff(result, oracle)).toBeLessThan(1e-12);
  });

  it('polynomialQuotient: (x^2-1) / (x-1) = x+1', () => {
    expect(polynomialQuotient([-1, 0, 1], [-1, 1])).toEqual([1, 1]);
  });

  it('polynomialRemainder: (x^2-1) % (x-1) = 0', () => {
    const rem = polynomialRemainder([-1, 0, 1], [-1, 1]);
    // Remainder should be effectively zero
    for (const c of rem) expect(Math.abs(c)).toBeLessThan(1e-12);
  });

  it('polynomialQuotient: degree(num) < degree(den) → [0]', () => {
    const q = polynomialQuotient([1, 2], [1, 0, 1]);
    expect(q).toEqual([0]);
  });

  it('polynomialRemainder: degree(num) < degree(den) → num', () => {
    const rem = polynomialRemainder([1, 2], [1, 0, 1]);
    expect(rem).toEqual([1, 2]);
  });

  it('polynomialGCD([x^2-1], [x-1]) = monic GCD x-1', () => {
    const g = polynomialGCD([-1, 0, 1], [-1, 1]);
    // Should be [-1, 1] or scaled to monic [−1, 1]
    const deg = g.length - 1;
    expect(deg).toBe(1);
    // Eval at x=1 should be 0
    expect(Math.abs(polyEval(g, 1))).toBeLessThan(1e-12);
  });

  it('polynomialLCM([x-1],[x+1]) has degree 2 and roots at ±1', () => {
    const lcm = polynomialLCM([-1, 1], [1, 1]);
    expect(lcm.length).toBe(3); // degree 2
    expect(Math.abs(polyEval(lcm, 1))).toBeLessThan(1e-10);
    expect(Math.abs(polyEval(lcm, -1))).toBeLessThan(1e-10);
  });

  it('round-trip: (x^3-6x^2+11x-6) / (x-1)', () => {
    // (x-1)(x-2)(x-3) = x^3 - 6x^2 + 11x - 6
    verifyRoundTrip([-6, 11, -6, 1], [-1, 1]);
  });

  it('round-trip: (x^4+x^2+1) / (x^2+x+1)', () => {
    verifyRoundTrip([1, 0, 1, 0, 1], [1, 1, 1]);
  });

  it('single-coefficient polynomials: [3] * [4] = [12]', () => {
    expect(polymul([3], [4])).toEqual([12]);
  });

  it('polynomialGCD(p, p) = monic p (for monic p)', () => {
    const p = [-2, 1]; // x - 2
    const g = polynomialGCD(p, p);
    // leading coeff should be 1
    expect(g[g.length - 1]).toBeCloseTo(1, 10);
  });
});

// ===========================================================================
// Suite 2: Above-threshold WASM dispatch (requires WASM artifact)
// ===========================================================================

const describeIfAS = AS_WASM_PATH ? describe : describe.skip;

it('the AS wasm binary is present (a missing binary fails here, not as a silent skip)', () => {
  expect(AS_WASM_PATH, AS_WASM_MISSING_MESSAGE).not.toBeNull();
});

/** AS poly kernels the typed algebra functions dispatch to above threshold. */
const POLY_KERNELS = [
  'poly_mul_f64',
  'poly_div_mod_f64',
  'poly_resultant_f64',
  'poly_discriminant_f64',
];

describeIfAS('polynomial algebra — above-threshold AS WASM dispatch', () => {
  beforeAll(async () => {
    wasmLoader.reset();
    await wasmLoader.load(AS_WASM_PATH!);
  }, 30_000);

  afterAll(() => {
    wasmLoader.reset();
  });

  /**
   * Build a random polynomial of given degree with integer coefficients
   * so that exact multiplication is representable in IEEE-754 double.
   */
  function randPoly(degree: number, scale: number = 10): number[] {
    const coeffs = [];
    for (let i = 0; i <= degree; i++) {
      coeffs.push(Math.round((Math.random() - 0.5) * 2 * scale));
    }
    // Ensure leading coefficient is non-zero.
    coeffs[degree] = coeffs[degree] === 0 ? 1 : coeffs[degree];
    return coeffs;
  }

  const N = WASM_POLY_THRESHOLD + 10; // just above threshold

  it('polymul executes poly_mul_f64 and matches JS oracle for n >= threshold', () => {
    const a = randPoly(N);
    const b = randPoly(N);
    const oracle = jsMul(a, b);
    const { result, counts } = countExportCalls(['poly_mul_f64'], () => polymul(a, b));
    expect(counts.poly_mul_f64).toBeGreaterThan(0);
    expect(result.length).toBe(oracle.length);
    // For integer coefficients, result should be exact.
    expect(maxDiff(result, oracle)).toBeLessThan(1e-6);
  });

  it('polyDivMod executes poly_div_mod_f64 and round-trips for large num', () => {
    // num = den * (x^N + 1), so quotient should be [1,0,...,0,1] and rem = 0
    const den = randPoly(5);
    const scale = randPoly(N);
    const num = polymul(den, scale); // guaranteed exact divisible
    const { counts } = countExportCalls(['poly_div_mod_f64'], () =>
      verifyRoundTrip(num, den, 1e-6)
    );
    expect(counts.poly_div_mod_f64).toBeGreaterThan(0);
  });

  it('polynomialQuotient executes poly_div_mod_f64 and matches JS oracle', () => {
    const den = [1, 1]; // x + 1
    // Make a polynomial divisible by (x+1): use (x+1)*(x^N + random lower)
    const mult = randPoly(N);
    const num = polymul(den, mult);
    const [jsQuot] = jsDivMod(num, den);
    const { result: wasmQuot, counts } = countExportCalls(['poly_div_mod_f64'], () =>
      polynomialQuotient(num, den)
    );
    expect(counts.poly_div_mod_f64).toBeGreaterThan(0);
    expect(wasmQuot.length).toBe(jsQuot.length);
    expect(maxDiff(wasmQuot, jsQuot)).toBeLessThan(1e-6);
  });

  it('polynomialGCD of integer inputs is exact and never reaches the AS kernel', () => {
    // GCD([x-1]*[x+1]*R, [x-1]) = x-1 for an above-threshold (length 266) bigPoly.
    // Integer coefficients take the exact bigint path (primitive PRS over Z[x]),
    // so floating-point Euclid, and its kernel, are not involved at all.
    const xm1 = [-1, 1];
    const xp1 = [1, 1];
    const bigPoly = polymul(polymul(xm1, xp1), randPoly(N - 3));
    const { result: g, counts } = countExportCalls(['poly_div_mod_f64'], () =>
      polynomialGCD(bigPoly, xm1)
    );
    expect(g).toEqual([-1, 1]);
    expect(counts.poly_div_mod_f64).toBe(0);
    // GCD should divide bigPoly
    const rem = polynomialRemainder(bigPoly, g);
    expect(Math.max(...rem.map(Math.abs))).toBeLessThan(1e-6);
  });

  it('polynomialGCD of inputs no integer scaling can represent runs float Euclid on poly_div_mod_f64', () => {
    // Scaling every coefficient by 2^60 is exact in binary and puts them beyond
    // 2^53 (not safe integers, and no small common denominator can fix that), so
    // they take the floating-point path; the first Euclid step divides the
    // above-threshold polynomial on the AS kernel. (Rational input such as
    // halved coefficients is scaled to integers and solved exactly instead.)
    const xm1 = [-1, 1];
    const bigPoly = polymul(polymul(xm1, [1, 1]), randPoly(N - 3)).map((c) => c * 2 ** 60);
    const { result: g, counts } = countExportCalls(['poly_div_mod_f64'], () =>
      polynomialGCD(bigPoly, [-(2 ** 60), 2 ** 60])
    );
    expect(g).toEqual([-1, 1]);
    expect(counts.poly_div_mod_f64).toBeGreaterThan(0);
  });

  it('below-threshold path still works after WASM load and stays on JS (no regression)', () => {
    // Small inputs must still produce correct results when WASM is loaded —
    // and must not reach an AS kernel (the threshold gate still applies).
    const { counts } = countExportCalls(POLY_KERNELS, () => {
      expect(polymul([1, 1], [1, 1])).toEqual([1, 2, 1]);
      expect(polynomialQuotient([-1, 0, 1], [-1, 1])).toEqual([1, 1]);
    });
    for (const k of POLY_KERNELS) expect(counts[k], `${k} not invoked below threshold`).toBe(0);
  });
});

// ===========================================================================
// Suite 3: Fallback when WASM module not loaded
// ===========================================================================

describe('polynomial algebra — WASM fallback (module not loaded)', () => {
  beforeAll(() => {
    resetPolyWasm(); // ensure no module is loaded
  });

  afterAll(() => {
    resetPolyWasm();
  });

  it('polymul above threshold falls back to JS when WASM not loaded', () => {
    const N = WASM_POLY_THRESHOLD + 1;
    const a = new Array(N).fill(0).map((_, i) => (i % 3) - 1);
    const b = new Array(N).fill(0).map((_, i) => (i % 5) - 2);
    a[a.length - 1] = a[a.length - 1] === 0 ? 1 : a[a.length - 1];
    b[b.length - 1] = b[b.length - 1] === 0 ? 1 : b[b.length - 1];
    const oracle = jsMul(a, b);
    const result = polymul(a, b);
    expect(result.length).toBe(oracle.length);
    expect(maxDiff(result, oracle)).toBeLessThan(1e-10);
  });

  it('polynomialQuotient above threshold falls back correctly', () => {
    const den = [1, 2, 1]; // (1+x)^2
    const mult = new Array(WASM_POLY_THRESHOLD + 5).fill(1);
    const num = polymul(den, mult);
    const q = polynomialQuotient(num, den);
    // Quotient should be mult (≈ all 1s, trimmed)
    const multTrimmed = mult.slice(); // already no leading zeros
    expect(q.length).toBe(multTrimmed.length);
    expect(maxDiff(q, multTrimmed)).toBeLessThan(1e-9);
  });
});

// ===========================================================================
// Suite 4: discriminant — below-threshold correctness (pure JS, Slice 4.5)
// ===========================================================================

describe('discriminant — below-threshold correctness (pure JS)', () => {
  it('discriminant([1, -3, 2]) === 1  (roots 1 and 2; disc = (1-2)² = 1)', () => {
    // p = 1 - 3x + 2x², roots x=1, x=1/2... wait, let's verify:
    // p(x) = 2x²-3x+1, disc = 9-8 = 1
    expect(discriminant([1, -3, 2])).toBeCloseTo(1, 10);
  });

  it('discriminant([1, 0, -1]) === 4  (roots ±1; disc = 4)', () => {
    // p(x) = -x²+1, a=-1, b=0, c=1; disc = 0 - 4*(-1)*1 = 4
    expect(discriminant([1, 0, -1])).toBeCloseTo(4, 10);
  });

  it('discriminant of linear polynomial is 1', () => {
    expect(discriminant([3, 5])).toBe(1);
  });

  it('discriminant of perfect-square quadratic is 0 (repeated root)', () => {
    // (x-1)² = x²-2x+1 = [1, -2, 1]; disc = (-2)²-4*1*1 = 0
    expect(discriminant([1, -2, 1])).toBeCloseTo(0, 10);
  });

  it('discriminant of cubic x³-1 is -27', () => {
    // disc = 18*1*0*0*(-1) - 4*0³*(-1) + 0²*0² - 4*1*0³ - 27*1²*(-1)² = -27
    expect(discriminant([-1, 0, 0, 1])).toBeCloseTo(-27, 8);
  });

  it('discriminant matches Sylvester-det formula for degree-4 polynomial', () => {
    // x⁴ - 5x² + 4 = (x-1)(x+1)(x-2)(x+2), disc should be large and positive
    const d = discriminant([4, 0, -5, 0, 1]);
    // Compute reference via JS resultant
    function polyder(p: number[]): number[] {
      if (p.length <= 1) return [0];
      return p.slice(1).map((c, i) => c * (i + 1));
    }
    const t = [4, 0, -5, 0, 1];
    const fp = polyder(t);
    const an = t[t.length - 1];
    const deg = t.length - 1;
    const sign = ((deg * (deg - 1)) / 2) % 2 === 0 ? 1 : -1;
    // resultant via JS (small poly, JS path):
    const r = resultant(t, fp);
    const ref = (sign * r) / an;
    expect(Math.abs(d - ref)).toBeLessThan(1e-6);
  });
});

// ===========================================================================
// Suite 5: resultant — below-threshold correctness (pure JS, Slice 4.5)
// ===========================================================================

describe('resultant — below-threshold correctness (pure JS)', () => {
  it('resultant([1, 1], [1, -1]) — Res(x+1, x-1) with existing sign convention', () => {
    // p = 1+x, q = 1-x  (coefficient at index=power, constant term first)
    // Standard Sylvester: [[1,1],[-1,1]] (n=1 rows of p, m=1 rows of q),
    // det = 1*1 - 1*(-1) = 2
    expect(resultant([1, 1], [1, -1])).toBeCloseTo(2, 10);
  });

  it('resultant([1, 0, 1], [1, 1]) === 2  (Res(x²+1, x+1) = p(-1) = 2)', () => {
    // p = 1+x², q = 1+x; root of q: x=-1; Res = p(-1) = 1+1 = 2
    expect(resultant([1, 0, 1], [1, 1])).toBeCloseTo(2, 10);
  });

  it('resultant of polynomials sharing a root is 0', () => {
    // p = x²-1 = [-1,0,1], q = x-1 = [-1,1] share root x=1
    expect(Math.abs(resultant([-1, 0, 1], [-1, 1]))).toBeLessThan(1e-10);
  });

  it('resultant([−2, 1], [−3, 1]) — Res(x-2, x-3) = -1', () => {
    // p = x-2, q = x-3; Sylvester [[1,-2],[1,-3]]... wait constant-term-first:
    // p=[-2,1], q=[-3,1]; m=1, n=1; Sylvester [[1,-2],[1,-3]]
    // row 0 (n=1 rows of p): p[1-0]=1, p[1-1]=-2  => [1,-2]
    // row 1 (m=1 rows of q): q[1-0]=1, q[1-1]=-3  => [1,-3]...
    // Hmm, our code puts -q[n-j] at position: mat[(n+i)*size + (i+j)] = qt[n-j]
    // n=1,m=1: row 1: mat[1][0]=qt[1]=1, mat[1][1]=qt[0]=-3 => [-3, 1]...
    // Let me just verify vs the JS reference
    const r = resultant([-2, 1], [-3, 1]);
    // algebraically: Res(x-2,x-3) = product of (root_of_q - 2) = (3-2) = 1 [times leading coeff]
    // = 1^1 * p(3) = (3-2) = 1? or using other formula: q(2) = 2-3 = -1
    // Res(p,q) = a_m^deg(q) * prod(q(root_p)) = 1^1 * q(2) = 1*(-1) = -1
    expect(r).toBeCloseTo(-1, 10);
  });

  it('resultant is consistent with discriminant for quadratics', () => {
    // For p = ax²+bx+c, disc(p) = (-1)^(1) / a * Res(p, p') = -1/a * Res(p,p')
    // p = [1, -3, 2] = 1-3x+2x², disc = 1
    const p = [1, -3, 2];
    const dp = [p[1], 2 * p[2]]; // derivative: -3 + 4x
    // disc = (-1)^(2*(2-1)/2) / a_2 * Res(p, dp) = (-1)^1 / 2 * Res(p,dp)
    const res = resultant(p, dp);
    // sign = ((deg*(deg-1))/2)%2===0 ? 1 : -1; deg=2: (2*1/2)%2=1 => sign=-1
    const disc_computed = (-1 * res) / p[p.length - 1];
    expect(Math.abs(disc_computed - 1)).toBeLessThan(1e-10);
  });

  it('discriminant via dispatch fallback matches JS reference within 1e-8', () => {
    // Above-threshold input — JS fallback since no WASM loaded in this suite
    // Build a polynomial with known discriminant by making all roots equal (disc=0)
    // (x-1)^N — the discriminant should be 0 since all roots coincide
    // We use a small degree for simplicity:
    const smallPoly = new Float64Array([1, -2, 1]); // x²-2x+1 = (x-1)²
    const jsRef = discriminant(Array.from(smallPoly));
    const dispatchResult = discriminantDispatch(smallPoly);
    expect(Math.abs(dispatchResult - jsRef)).toBeLessThan(1e-8);
  });

  it('resultant via dispatch fallback matches JS reference within 1e-8', () => {
    // Above-threshold test — JS fallback since no WASM loaded in this suite
    const p = new Float64Array([1, 1]); // 1+x
    const q = new Float64Array([1, 0, 1]); // 1+x²
    const jsRef = resultant(Array.from(p), Array.from(q));
    const dispatchResult = resultantDispatch(p, q);
    expect(Math.abs(dispatchResult - jsRef)).toBeLessThan(1e-8);
  });
});

// ===========================================================================
// Suite 6: discriminant + resultant — WASM dispatch (requires WASM artifact)
// ===========================================================================

describeIfAS('discriminant + resultant — above-threshold AS WASM dispatch', () => {
  beforeAll(async () => {
    wasmLoader.reset();
    await wasmLoader.load(AS_WASM_PATH!);
  }, 30_000);

  afterAll(() => {
    wasmLoader.reset();
  });

  // NOTE: this and 'below-threshold discriminant still works after WASM load'
  // (below) assert the same thing — small inputs are below threshold, so this is
  // the JS closed form, not a WASM path.
  it('discriminant small known values use the JS closed form after WASM load', () => {
    // disc([1,-3,2]) = 1
    const { counts } = countExportCalls(['poly_discriminant_f64'], () => {
      expect(discriminant([1, -3, 2])).toBeCloseTo(1, 10);
      expect(discriminant([1, 0, -1])).toBeCloseTo(4, 10);
    });
    expect(counts.poly_discriminant_f64).toBe(0);
  });

  it('typed discriminant trims zero-padding, so a padded quadratic stays on the JS closed form', () => {
    // Padding a quadratic with trailing (high-order) zeros does NOT make it an
    // above-threshold input: `discriminant()` trims them first (t.length = 3), so
    // this is the JS closed form — the AS kernel is reached via the dispatch below.
    const base = [1, -3, 2]; // disc = 1
    const padded = [...base, ...new Array(WASM_POLY_THRESHOLD).fill(0)];
    const { result: typedResult, counts } = countExportCalls(['poly_discriminant_f64'], () =>
      discriminant(padded)
    );
    expect(counts.poly_discriminant_f64).toBe(0);
    const jsRef = discriminant(base);
    expect(Math.abs(typedResult - jsRef)).toBeLessThan(1e-8);
  });

  it('discriminantDispatch on the padded array executes poly_discriminant_f64 and matches JS within 1e-8', () => {
    // The bridge does not trim, so the length-(WASM_POLY_THRESHOLD+3) padded
    // array reaches the AS kernel, which must still see the quadratic.
    const base = [1, -3, 2]; // disc = 1
    const padded = new Float64Array([...base, ...new Array(WASM_POLY_THRESHOLD).fill(0)]);
    const { result: wasmResult, counts } = countExportCalls(['poly_discriminant_f64'], () =>
      discriminantDispatch(padded)
    );
    expect(counts.poly_discriminant_f64).toBeGreaterThan(0);
    const jsRef = discriminant(base);
    expect(Math.abs(wasmResult - jsRef)).toBeLessThan(1e-8);
  });

  it('resultantDispatch executes poly_resultant_f64 and matches JS reference above threshold within 1e-8', () => {
    // Pad p and q to exceed threshold
    const p = new Float64Array(WASM_POLY_THRESHOLD + 2);
    const q = new Float64Array(WASM_POLY_THRESHOLD + 2);
    p[0] = 1;
    p[1] = 1; // 1+x (remaining zeros)
    q[0] = 1;
    q[1] = -1; // 1-x (remaining zeros)
    const jsP = Array.from(p).slice(0, 2);
    const jsQ = Array.from(q).slice(0, 2);
    const jsRef = resultant(jsP, jsQ);
    // The dispatch uses WASM for large arrays but the result should match.
    const { result: wasmResult, counts } = countExportCalls(['poly_resultant_f64'], () =>
      resultantDispatch(p, q)
    );
    expect(counts.poly_resultant_f64).toBeGreaterThan(0);
    expect(Math.abs(wasmResult - jsRef)).toBeLessThan(1e-8);
  });

  it('below-threshold discriminant still works after WASM load (JS, no AS call)', () => {
    const { counts } = countExportCalls(['poly_discriminant_f64'], () => {
      expect(discriminant([1, -3, 2])).toBeCloseTo(1, 10);
      expect(discriminant([1, 0, -1])).toBeCloseTo(4, 10);
    });
    expect(counts.poly_discriminant_f64).toBe(0);
  });

  it('below-threshold resultant still works after WASM load (JS, no AS call)', () => {
    const { counts } = countExportCalls(['poly_resultant_f64'], () => {
      expect(resultant([1, 1], [1, -1])).toBeCloseTo(2, 10);
      expect(resultant([1, 0, 1], [1, 1])).toBeCloseTo(2, 10);
    });
    expect(counts.poly_resultant_f64).toBe(0);
  });
});

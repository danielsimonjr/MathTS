/**
 * High-precision reference values of ln|Γ(x)| and Γ(x) at a double x (#1872), with decimal.js at
 * 110 significant digits, from formulas independent of the code under test:
 *
 * - x ≥ 60: Stirling's series ln Γ(z) = (z − ½) ln z − z + ½ ln 2π + Σ_{k=1}^{40} B_2k/(2k(2k − 1)
 *   z^(2k−1)), the Bernoulli numbers exact rationals (Akiyama–Tanigawa, BigInt); the first omitted
 *   term at z = 60 is below 1e-70.
 * - 0 < x < 60: ln Γ(x) = ln Γ(x + n) − ln(x(x + 1)…(x + n − 1)) with x + n ≥ 60; the product of
 *   the exact binary values at 110 digits.
 * - x < 0: the reflection ln|Γ(x)| = ln π − ln|sin πx| − ln Γ(1 − x) (decimal.js `sin`, π from
 *   `acos(−1)`), with the sign of sin πx for Γ.
 *
 * The input double is converted exactly (`toExact`), so the reference is the function at that
 * binary value, not at its decimal shortest form.
 */
import DecimalJs from 'decimal.js';

const D = DecimalJs.clone({ precision: 110, rounding: DecimalJs.ROUND_HALF_EVEN });
type Dec = InstanceType<typeof D>;

/** The exact value of a finite double. */
export function toExact(x: number): Dec {
  if (x === 0) return new D(0);
  // A double is m·2^e with an integer m below 2^53; both are exact in decimal.js at 110 digits
  // for |e| ≤ 1074 (2^-1074 has 751 significant digits, so build it as a power and keep the
  // 110-digit rounding: the relative error 1e-110 is far below what the tests measure).
  let e = 0;
  let m = Math.abs(x);
  while (m !== Math.floor(m)) {
    m *= 2;
    e -= 1;
  }
  while (m >= 2 ** 53) {
    m /= 2;
    e += 1;
  }
  const v = new D(m).times(new D(2).pow(e));
  return x < 0 ? v.neg() : v;
}

/** B_0 … B_n as exact fractions [numerator, denominator] (Akiyama–Tanigawa). */
function bernoulli(n: number): [bigint, bigint][] {
  const gcd = (a: bigint, b: bigint): bigint => {
    let x = a < 0n ? -a : a;
    let y = b < 0n ? -b : b;
    while (y !== 0n) [x, y] = [y, x % y];
    return x;
  };
  const norm = ([p, q]: [bigint, bigint]): [bigint, bigint] => {
    const g = gcd(p, q) || 1n;
    return q < 0n ? [-p / g, -q / g] : [p / g, q / g];
  };
  const a: [bigint, bigint][] = [];
  const out: [bigint, bigint][] = [];
  for (let m = 0; m <= n; m++) {
    a[m] = [1n, BigInt(m + 1)];
    for (let j = m; j >= 1; j--) {
      const [p1, q1] = a[j - 1];
      const [p2, q2] = a[j];
      a[j - 1] = norm([BigInt(j) * (p1 * q2 - p2 * q1), q1 * q2]);
    }
    out.push(a[0]);
  }
  return out;
}

const B = bernoulli(80);
const PI = D.acos(-1);
const HALF_LN_2PI = PI.times(2).ln().div(2);

function stirling(z: Dec): Dec {
  let s = z.minus(0.5).times(z.ln()).minus(z).plus(HALF_LN_2PI);
  const z2 = z.times(z);
  let zp = z;
  for (let k = 1; k <= 40; k++) {
    const [p, q] = B[2 * k];
    s = s.plus(new D(p.toString()).div(new D(q.toString()).times(2 * k * (2 * k - 1)).times(zp)));
    zp = zp.times(z2);
  }
  return s;
}

/** ln Γ(z) for z > 0 (decimal). */
function lnGammaPositive(z: Dec): Dec {
  if (z.gte(60)) return stirling(z);
  const n = Math.ceil(60 - z.toNumber());
  let p = new D(1);
  for (let i = 0; i < n; i++) p = p.times(z.plus(i));
  return stirling(z.plus(n)).minus(p.ln());
}

/** ln|Γ(x)| and the sign of Γ(x) at the double x (not a pole), as decimals. */
export function refLogGamma(x: number): { log: Dec; sign: 1 | -1 } {
  const z = toExact(x);
  if (x > 0) return { log: lnGammaPositive(z), sign: 1 };
  const s = PI.times(z).sin();
  return {
    log: PI.ln()
      .minus(s.abs().ln())
      .minus(lnGammaPositive(new D(1).minus(z))),
    sign: s.isNegative() ? -1 : 1,
  };
}

/** Γ(x) at the double x, as a decimal. */
export function refGamma(x: number): Dec {
  const { log, sign } = refLogGamma(x);
  const v = log.exp();
  return sign < 0 ? v.neg() : v;
}

/**
 * The error of a double `got` against a decimal reference, in ulps of the double nearest to the
 * reference (2^-1074 below the normal range).
 */
export function ulpsOff(got: number, ref: Dec): number {
  const r = ref.toNumber();
  if (!Number.isFinite(r)) return got === r ? 0 : Infinity;
  if (!Number.isFinite(got)) return Infinity;
  const a = Math.abs(r);
  const exp = a === 0 ? -1074 : Math.max(Math.floor(Math.log2(a)), -1022);
  // ulp = 2^(exp − 52); correct the exponent of a value next to a power of two.
  let ulpExp = exp - 52;
  if (a !== 0 && a >= 2 ** (exp + 1)) ulpExp += 1;
  if (a !== 0 && a < 2 ** exp) ulpExp -= 1;
  return toExact(got)
    .minus(ref)
    .abs()
    .div(new D(2).pow(Math.max(ulpExp, -1074)))
    .toNumber();
}

export { D as RefDecimal };

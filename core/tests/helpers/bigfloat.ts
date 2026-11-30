/**
 * A small binary arbitrary-precision float for test reference values.
 *
 * A value is `m · 2^e` with a BigInt mantissa `m`. Every IEEE double converts to it exactly, so a
 * reference computed here starts from the exact input, not from its decimal print. The operations
 * are exact (`add`, `sub`, `mul`) or carry a relative error of about 2^-p (`div`, `sqrt`) or an
 * absolute error of about 2^-p (`ln`, `atan2`, `exp`, `sin`, `cos`) at the working precision `p`
 * that the caller passes. The code is independent of the `Complex` class under test: it shares no
 * source with it, and uses only BigInt integer arithmetic (no double-precision math at all except
 * in `toNumber`, which rounds the exact binary value to the nearest double).
 *
 * Elementary functions use the textbook series with argument reduction:
 * - `ln`: `x = f · 2^k`, `f ∈ [1, 2)`, eight square roots bring `f` to within 2^-8 of 1, then
 *   `ln f = 2^9 · atanh((f − 1)/(f + 1))` by its odd power series; `ln 2 = 2 · atanh(1/3)`.
 * - `atan`: eight half-angle steps `t → t / (1 + √(1 + t²))`, then the odd power series;
 *   `π = 16 atan(1/5) − 4 atan(1/239)` (Machin).
 * - `exp`, `sin`, `cos`: reduction by `ln 2` (exp) or `π/2` (sin, cos) then the Taylor series.
 *
 * @packageDocumentation
 */

/** A binary float: the value is `m · 2^e`. */
export interface BigFloat {
  readonly m: bigint;
  readonly e: number;
}

export const ZERO: BigFloat = { m: 0n, e: 0 };

function abs(n: bigint): bigint {
  return n < 0n ? -n : n;
}

/** Number of bits of `|n|` (0 for 0). */
export function bitLength(n: bigint): number {
  const a = abs(n);
  if (a === 0n) return 0;
  const hex = a.toString(16);
  return (hex.length - 1) * 4 + (32 - Math.clz32(parseInt(hex[0], 16)));
}

/** Keep at most `p` significant bits (truncation toward zero). */
function norm(m: bigint, e: number, p: number): BigFloat {
  if (m === 0n) return ZERO;
  const n = bitLength(m);
  if (n <= p) return { m, e };
  const s = n - p;
  const neg = m < 0n;
  const q = abs(m) >> BigInt(s);
  return { m: neg ? -q : q, e: e + s };
}

const view = new DataView(new ArrayBuffer(8));

/** The exact value of a finite double. */
export function fromNumber(x: number): BigFloat {
  if (!Number.isFinite(x)) throw new RangeError(`fromNumber: ${x} is not finite`);
  if (x === 0) return ZERO;
  view.setFloat64(0, x);
  const hi = view.getUint32(0);
  const lo = view.getUint32(4);
  const exp = (hi >>> 20) & 0x7ff;
  let mant = (BigInt(hi & 0xfffff) << 32n) | BigInt(lo);
  let e: number;
  if (exp === 0) {
    e = -1074;
  } else {
    mant |= 1n << 52n;
    e = exp - 1075;
  }
  return { m: hi >>> 31 ? -mant : mant, e };
}

/** `x · 2^k`, exact. */
export function scale(x: BigFloat, k: number): BigFloat {
  return x.m === 0n ? ZERO : { m: x.m, e: x.e + k };
}

/** The exponent of the leading bit: `2^top ≤ |x| < 2^(top+1)`. */
export function top(x: BigFloat): number {
  return bitLength(x.m) - 1 + x.e;
}

export function neg(x: BigFloat): BigFloat {
  return { m: -x.m, e: x.e };
}

export function sign(x: BigFloat): number {
  return x.m > 0n ? 1 : x.m < 0n ? -1 : 0;
}

export function add(a: BigFloat, b: BigFloat, p: number): BigFloat {
  if (a.m === 0n) return norm(b.m, b.e, p);
  if (b.m === 0n) return norm(a.m, a.e, p);
  // An operand more than p + 8 binades below the other changes no kept bit.
  const ta = top(a);
  const tb = top(b);
  if (ta - tb > p + 8) return norm(a.m, a.e, p);
  if (tb - ta > p + 8) return norm(b.m, b.e, p);
  const e = Math.min(a.e, b.e);
  return norm((a.m << BigInt(a.e - e)) + (b.m << BigInt(b.e - e)), e, p);
}

export function sub(a: BigFloat, b: BigFloat, p: number): BigFloat {
  return add(a, neg(b), p);
}

export function mul(a: BigFloat, b: BigFloat, p: number): BigFloat {
  return norm(a.m * b.m, a.e + b.e, p);
}

export function div(a: BigFloat, b: BigFloat, p: number): BigFloat {
  if (b.m === 0n) throw new RangeError('div: division by zero');
  if (a.m === 0n) return ZERO;
  const s = Math.max(0, p + 2 + bitLength(b.m) - bitLength(a.m));
  return norm((a.m << BigInt(s)) / b.m, a.e - b.e - s, p);
}

/** Integer square root: the largest r with r² ≤ n. */
function isqrt(n: bigint): bigint {
  if (n < 2n) return n;
  let x = 1n << BigInt(Math.ceil(bitLength(n) / 2));
  for (;;) {
    const y = (x + n / x) >> 1n;
    if (y >= x) return x;
    x = y;
  }
}

export function sqrt(a: BigFloat, p: number): BigFloat {
  if (a.m < 0n) throw new RangeError('sqrt: negative argument');
  if (a.m === 0n) return ZERO;
  let s = Math.max(0, 2 * p + 4 - bitLength(a.m));
  if ((a.e - s) % 2 !== 0) s++;
  return norm(isqrt(a.m << BigInt(s)), (a.e - s) / 2, p);
}

export function cmp(a: BigFloat, b: BigFloat): number {
  return sign(sub(a, b, Math.max(bitLength(a.m), bitLength(b.m)) + 4 + Math.abs(a.e - b.e)));
}

// ---------------------------------------------------------------------------------------------
// Fixed-point kernels. A fixed-point number at scale S is a BigInt F meaning F / 2^S.
// ---------------------------------------------------------------------------------------------

/** atanh(u) for a fixed-point |u| < 1 by its odd power series. */
function atanhSeries(u: bigint, S: number): bigint {
  const u2 = (u * u) >> BigInt(S);
  let power = u;
  let sum = 0n;
  for (let k = 1n; power !== 0n; k += 2n) {
    sum += power / k;
    power = (power * u2) >> BigInt(S);
  }
  return sum;
}

/** atan(u) for a fixed-point |u| ≤ 1 by its alternating odd power series. */
function atanSeries(u: bigint, S: number): bigint {
  const u2 = (u * u) >> BigInt(S);
  let power = u;
  let sum = 0n;
  let plus = true;
  for (let k = 1n; power !== 0n; k += 2n) {
    sum += plus ? power / k : -(power / k);
    plus = !plus;
    power = (power * u2) >> BigInt(S);
  }
  return sum;
}

/** atan(1/n) for a small integer n, fixed point. */
function atanInverse(n: bigint, S: number): bigint {
  const n2 = n * n;
  let power = (1n << BigInt(S)) / n;
  let sum = 0n;
  let plus = true;
  for (let k = 1n; power !== 0n; k += 2n) {
    sum += plus ? power / k : -(power / k);
    plus = !plus;
    power /= n2;
  }
  return sum;
}

const ln2Cache = new Map<number, bigint>();
const piCache = new Map<number, bigint>();

function ln2Fixed(S: number): bigint {
  let v = ln2Cache.get(S);
  if (v === undefined) {
    // ln 2 = 2 atanh(1/3) = 2 Σ 1 / ((2k+1) · 3^(2k+1)).
    let power = (1n << BigInt(S)) / 3n;
    let sum = 0n;
    for (let k = 1n; power !== 0n; k += 2n) {
      sum += power / k;
      power /= 9n;
    }
    v = 2n * sum;
    ln2Cache.set(S, v);
  }
  return v;
}

function piFixed(S: number): bigint {
  let v = piCache.get(S);
  if (v === undefined) {
    v = 16n * atanInverse(5n, S) - 4n * atanInverse(239n, S);
    piCache.set(S, v);
  }
  return v;
}

/** Guard bits of the fixed-point kernels. */
const GUARD = 64;

/** A BigFloat as a fixed-point BigInt at scale S (truncated). */
function toFixed(x: BigFloat, S: number): bigint {
  const sh = x.e + S;
  if (sh >= 0) return x.m << BigInt(sh);
  const q = abs(x.m) >> BigInt(-sh);
  return x.m < 0n ? -q : q;
}

function fromFixed(F: bigint, S: number, p: number): BigFloat {
  return norm(F, -S, p);
}

/** Fixed-point sqrt at scale S. */
function sqrtFixed(F: bigint, S: number): bigint {
  return isqrt(F << BigInt(S));
}

/** π at precision p (absolute error about 2^-p · 4). */
export function pi(p: number): BigFloat {
  const S = p + GUARD;
  return fromFixed(piFixed(S), S, p);
}

/** Natural logarithm of x > 0 with an absolute error of about 2^-p. */
export function ln(x: BigFloat, p: number): BigFloat {
  if (x.m <= 0n) throw new RangeError('ln: non-positive argument');
  const S = p + GUARD;
  const k = top(x);
  // f = x / 2^k in [1, 2), fixed point.
  let F = toFixed(scale(x, -k), S);
  const R = 8;
  for (let i = 0; i < R; i++) F = sqrtFixed(F, S);
  const one = 1n << BigInt(S);
  const u = ((F - one) << BigInt(S)) / (F + one);
  const lnF = atanhSeries(u, S) << BigInt(R + 1);
  return fromFixed(lnF + BigInt(k) * ln2Fixed(S), S, p);
}

/** atan(t) for a fixed-point t with |t| ≤ 1, absolute error about 2^-S. */
function atanFixedUnit(T: bigint, S: number): bigint {
  const one = 1n << BigInt(S);
  const R = 8;
  let t = T;
  for (let i = 0; i < R; i++) {
    const t2 = (t * t) >> BigInt(S);
    t = (t << BigInt(S)) / (one + sqrtFixed(one + t2, S));
  }
  return atanSeries(t, S) << BigInt(R);
}

/**
 * atan2(y, x) with an absolute error of about 2^-p. The sign of a zero is the caller's business:
 * `ySign` gives the sign to use when y is exactly zero (+1 or −1) and x is negative.
 */
export function atan2(y: BigFloat, x: BigFloat, p: number, ySign: 1 | -1 = 1): BigFloat {
  const S = p + GUARD;
  const PI = piFixed(S);
  if (y.m === 0n) {
    if (x.m >= 0n) return ZERO;
    return fromFixed(ySign === 1 ? PI : -PI, S, p);
  }
  if (x.m === 0n) return fromFixed(y.m > 0n ? PI / 2n : -PI / 2n, S, p);
  const ay = { m: abs(y.m), e: y.e };
  const ax = { m: abs(x.m), e: x.e };
  // θ = atan(min/max) in [0, π/4], then fold into the quadrant.
  let theta: bigint;
  if (cmp(ay, ax) <= 0) {
    const t = div(ay, ax, S + 8);
    theta = atanFixedUnit(toFixed(t, S), S);
  } else {
    const t = div(ax, ay, S + 8);
    theta = PI / 2n - atanFixedUnit(toFixed(t, S), S);
  }
  if (x.m < 0n) theta = PI - theta;
  if (y.m < 0n) theta = -theta;
  return fromFixed(theta, S, p);
}

/** exp(x) with a relative error of about 2^-p (x must not be astronomically large). */
export function exp(x: BigFloat, p: number): BigFloat {
  const S = p + GUARD + 16;
  const L2 = ln2Fixed(S);
  const X = toFixed(x, S);
  // x = k ln2 + r, |r| ≤ ln2 / 2 (roughly).
  let k = X / L2;
  let r = X - k * L2;
  if (r > L2 / 2n) {
    r -= L2;
    k += 1n;
  } else if (r < -L2 / 2n) {
    r += L2;
    k -= 1n;
  }
  // Halve r eight times, sum the Taylor series, square back.
  const R = 8;
  r >>= BigInt(R);
  const one = 1n << BigInt(S);
  let term = one;
  let sum = one;
  for (let n = 1n; term !== 0n; n++) {
    term = (term * r) / (n << BigInt(S));
    sum += term;
  }
  for (let i = 0; i < R; i++) sum = (sum * sum) >> BigInt(S);
  return scale(fromFixed(sum, S, p), Number(k));
}

/** sin and cos of x with an absolute error of about 2^-p. */
export function sinCos(x: BigFloat, p: number): { sin: BigFloat; cos: BigFloat } {
  // The reduction needs the bits of π down to 2^-(p + top(x)).
  const S = p + GUARD + Math.max(0, top(x)) + 8;
  const PI = piFixed(S);
  const halfPi = PI / 2n;
  const X = toFixed(x, S);
  let q = X / halfPi;
  let r = X - q * halfPi;
  if (r < 0n) {
    r += halfPi;
    q -= 1n;
  }
  // r in [0, π/2): halve 8 times, Taylor, then double-angle back.
  const R = 8;
  r >>= BigInt(R);
  const one = 1n << BigInt(S);
  let s = 0n;
  let c = 0n;
  {
    let term = r;
    let n = 1n;
    let plus = true;
    while (term !== 0n) {
      s += plus ? term : -term;
      plus = !plus;
      term = (term * r * r) / (((n + 1n) * (n + 2n)) << BigInt(2 * S));
      n += 2n;
    }
    term = one;
    n = 0n;
    plus = true;
    while (term !== 0n) {
      c += plus ? term : -term;
      plus = !plus;
      term = (term * r * r) / (((n + 1n) * (n + 2n)) << BigInt(2 * S));
      n += 2n;
    }
  }
  for (let i = 0; i < R; i++) {
    const s2 = (2n * s * c) >> BigInt(S);
    const c2 = (c * c - s * s) >> BigInt(S);
    s = s2;
    c = c2;
  }
  const quadrant = Number(((q % 4n) + 4n) % 4n);
  let sv: bigint;
  let cv: bigint;
  switch (quadrant) {
    case 0:
      sv = s;
      cv = c;
      break;
    case 1:
      sv = c;
      cv = -s;
      break;
    case 2:
      sv = -s;
      cv = -c;
      break;
    default:
      sv = -c;
      cv = s;
  }
  return { sin: fromFixed(sv, S, p), cos: fromFixed(cv, S, p) };
}

/** Round to the nearest double (ties to even), with overflow to ±Infinity and gradual underflow. */
export function toNumber(x: BigFloat): number {
  if (x.m === 0n) return 0;
  const negative = x.m < 0n;
  const a = abs(x.m);
  const t = top(x);
  if (t > 1023) return negative ? -Infinity : Infinity;
  const lsb = Math.max(t - 52, -1074);
  const shift = lsb - x.e;
  let q: bigint;
  if (shift <= 0) {
    q = a << BigInt(-shift);
  } else {
    q = a >> BigInt(shift);
    const rem = a - (q << BigInt(shift));
    const half = 1n << BigInt(shift - 1);
    if (rem > half || (rem === half && (q & 1n) === 1n)) q += 1n;
  }
  // q < 2^54 and 2^lsb is a normal or subnormal double, so the product is exact or overflows.
  const v = Number(q) * 2 ** lsb;
  return negative ? -v : v;
}

/**
 * The error of a double `got` against the reference `ref`, in units in the last place of the
 * double nearest to `ref` (the subnormal spacing 2^-1074 below the normal range).
 */
export function ulpError(got: number, ref: BigFloat): number {
  if (!Number.isFinite(got)) return Infinity;
  const p = 200;
  const d = sub(fromNumber(got), ref, Math.max(p, bitLength(ref.m) + 64));
  if (d.m === 0n) return 0;
  const r = toNumber(ref);
  let ulpExp: number;
  if (r === 0 || !Number.isFinite(r)) {
    ulpExp = -1074;
  } else {
    ulpExp = Math.max(top(fromNumber(r)) - 52, -1074);
  }
  return Math.abs(toNumber(scale(d, -ulpExp)));
}

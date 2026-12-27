/**
 * Evaluation of kernel expressions with `BigNumber` (#1619).
 *
 * @packageDocumentation
 */
import { BigNumber } from '@danielsimonjr/mathts-core';
import { exBernoulliNumbers } from '../calculus-kernel/ex-series.js';
import { exText } from '../calculus-kernel/ex-text.js';
import { exInt, exIs, type Ex } from '../calculus-kernel/ex.js';

/** A function of the values of the variables. */
export type BigFunction = (v: readonly BigNumber[]) => BigNumber;

/** Run `f` with `BigNumber` at `digits` significant digits, and restore the configuration. */
export function withDigits<T>(digits: number, f: () => T): T {
  const before = BigNumber.config();
  try {
    BigNumber.config({ precision: digits });
    return f();
  } finally {
    BigNumber.config(before);
  }
}

const ONE = /* @__PURE__ */ BigNumber.fromNumber(1);

const FUNCTIONS: Record<string, (u: BigNumber) => BigNumber> = {
  exp: (u) => u.exp(),
  log: (u) => u.ln(),
  sin: (u) => u.sin(),
  cos: (u) => u.cos(),
  tan: (u) => u.tan(),
  asin: (u) => u.asin(),
  acos: (u) => u.acos(),
  atan: (u) => u.atan(),
  sinh: (u) => u.sinh(),
  cosh: (u) => u.cosh(),
  tanh: (u) => u.tanh(),
  asinh: (u) => u.asinh(),
  acosh: (u) => u.acosh(),
  atanh: (u) => u.atanh(),
  abs: (u) => u.abs(),
  cbrt: (u) => u.cbrt(),
  floor: (u) => u.floor(),
  ceil: (u) => u.ceil(),
  round: (u) => u.round(),
  sign: (u) => (u.isZero() ? u : u.isNegative() ? ONE.negate() : ONE),
  gamma: bigGamma,
  factorial: (u) => bigGamma(u.add(1)),
  lgamma: (u) => logGamma(u),
  erf: bigErf,
};

/**
 * Compile `e` to a `BigNumber` function of `vars`, for the precision of the caller's
 * {@link withDigits}. An undefined real value is NaN.
 *
 * @throws RangeError for a function without an arbitrary-precision rule and for a free symbol
 */
export function compileBig(e: Ex, vars: readonly string[], caller: string): BigFunction {
  const sub = (a: Ex): BigFunction => compileBig(a, vars, caller);
  switch (e.k) {
    case 'num': {
      const v = BigNumber.fromBigInt(e.n).div(BigNumber.fromBigInt(e.d));
      return () => v;
    }
    case 'sym': {
      const i = vars.indexOf(e.name);
      if (i >= 0) return (v) => v[i];
      if (e.name === 'pi') {
        const pi = BigNumber.piAt(BigNumber.config().precision);
        return () => pi;
      }
      throw new RangeError(`${caller}: the symbol ${e.name} has no value`);
    }
    case 'add': {
      const fs = e.args.map(sub);
      return (v) => fs.slice(1).reduce((s, f) => s.add(f(v)), fs[0](v));
    }
    case 'mul': {
      const fs = e.args.map(sub);
      return (v) => fs.slice(1).reduce((s, f) => s.mul(f(v)), fs[0](v));
    }
    case 'pow': {
      const b = sub(e.base);
      const n = exInt(e.exp);
      if (n !== null && Math.abs(n) <= 1e6) {
        if (n > 0) return (v) => b(v).pow(n);
        return (v) => {
          const u = b(v);
          return u.isZero() ? new BigNumber(NaN) : ONE.div(u.pow(-n));
        };
      }
      if (exIs(e.exp, 1, 2)) return (v) => realOnly(b(v), (u) => u.sqrt());
      if (exIs(e.exp, -1, 2)) {
        return (v) => {
          const u = b(v);
          return u.isZero() ? new BigNumber(NaN) : realOnly(u, (w) => ONE.div(w.sqrt()));
        };
      }
      const p = sub(e.exp);
      return (v) => {
        const [u, q] = [b(v), p(v)];
        if (q.isInt()) return u.isZero() && q.isNegative() ? new BigNumber(NaN) : u.pow(q);
        if (u.isZero()) return q.isNegative() ? new BigNumber(NaN) : u;
        return realOnly(u, (w) => w.ln().mul(q).exp());
      };
    }
    case 'fn': {
      const f = Object.hasOwn(FUNCTIONS, e.name) ? FUNCTIONS[e.name] : undefined;
      if (!f || e.args.length !== 1) {
        throw new RangeError(`${caller}: no arbitrary-precision rule for ${exText(e)}`);
      }
      const u = sub(e.args[0]);
      return (v) => {
        const at = u(v);
        if (e.name === 'log' && (at.isZero() || at.isNegative())) return new BigNumber(NaN);
        return f(at);
      };
    }
  }
}

function realOnly(u: BigNumber, f: (u: BigNumber) => BigNumber): BigNumber {
  return u.isNegative() && !u.isZero() ? new BigNumber(NaN) : f(u);
}

/** `log(gamma(u))` for `u > 0`: Stirling's series after a shift to large arguments. */
function logGamma(u: BigNumber): BigNumber {
  if (u.isNegative() || u.isZero()) return new BigNumber(NaN);
  const digits = BigNumber.config().precision;
  const start = digits * 0.45 + 5;
  let x = u;
  let product = ONE;
  while (x.lessThan(start)) {
    product = product.mul(x);
    x = x.add(1);
  }
  const eps = BigNumber.fromNumber(10).pow(-digits - 2);
  const terms = Math.ceil(digits * 0.7) + 6;
  const B = stirlingNumbers(2 * terms);
  let sum = x.sub(0.5).mul(x.ln()).sub(x).add(BigNumber.piAt(digits).mul(2).ln().div(2));
  const square = x.mul(x);
  let power = x;
  for (let k = 1; k <= terms; k++) {
    const t = B[2 * k].div(power.mul(2 * k * (2 * k - 1)));
    sum = sum.add(t);
    if (t.abs().lessThan(eps)) break;
    power = power.mul(square);
  }
  return sum.sub(product.ln());
}

const STIRLING = new Map<string, BigNumber[]>();

function stirlingNumbers(n: number): BigNumber[] {
  const key = `${n}/${BigNumber.config().precision}`;
  let b = STIRLING.get(key);
  if (!b) {
    b = exBernoulliNumbers(n).map((v) =>
      v.k === 'num' ? BigNumber.fromBigInt(v.n).div(BigNumber.fromBigInt(v.d)) : new BigNumber(0)
    );
    STIRLING.set(key, b);
  }
  return b;
}

function bigGamma(u: BigNumber): BigNumber {
  if (u.isInt()) {
    if (u.isNegative() || u.isZero()) return new BigNumber(NaN);
    const n = u.toNumber();
    if (n <= 1000) {
      let p = 1n;
      for (let k = 2n; k < BigInt(n); k++) p *= k;
      return BigNumber.fromBigInt(p);
    }
  }
  if (u.greaterThan(0)) return logGamma(u).exp();
  // Reflection
  const pi = BigNumber.piAt(BigNumber.config().precision);
  return pi.div(
    pi
      .mul(u)
      .sin()
      .mul(logGamma(ONE.sub(u)).exp())
  );
}

function bigErf(u: BigNumber): BigNumber {
  const digits = BigNumber.config().precision;
  const x = u.abs();
  const size = x.toNumber();
  if (size * size > (digits + 2) * Math.LN10) return u.isNegative() ? ONE.negate() : ONE;
  // The Maclaurin series of exp(x^2) erf(x) has positive terms only.
  return withDigits(digits + 5, () => {
    const square = x.mul(x).mul(2);
    let term = x;
    let sum = x;
    const eps = BigNumber.fromNumber(10).pow(-digits - 5);
    for (let k = 1; k < 100000 && term.greaterThan(sum.mul(eps)); k++) {
      term = term.mul(square).div(2 * k + 1);
      sum = sum.add(term);
    }
    const value = sum
      .mul(2)
      .div(BigNumber.piAt(digits + 5).sqrt())
      .mul(x.mul(x).negate().exp());
    return u.isNegative() ? value.negate() : value;
  });
}

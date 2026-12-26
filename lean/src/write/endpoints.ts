import { Fraction } from '@danielsimonjr/mathts-core';

type Poly = Fraction[];
const zero = new Fraction(0n),
  one = new Fraction(1n);

// Decode exactly the binary64 values seen by the numeric root finder.
function exact(x: number) {
  if (!Number.isFinite(x)) throw new TypeError('Expected a finite endpoint or coefficient');
  const view = new DataView(new ArrayBuffer(8));
  view.setFloat64(0, Math.abs(x));
  const bits = view.getBigUint64(0);
  const e = bits >> 52n;
  const m = bits & ((1n << 52n) - 1n);
  const n = e === 0n ? m : m + (1n << 52n);
  const shift = e === 0n ? -1074n : e - 1075n;
  return new Fraction(
    (x < 0 ? -n : n) << (shift > 0n ? shift : 0n),
    1n << (shift < 0n ? -shift : 0n)
  );
}
function trim(p: Poly): Poly {
  while (p.length && p[p.length - 1].isZero()) p.pop();
  for (const x of p)
    if (x.numerator.toString(2).length > 2048 || x.denominator.toString(2).length > 2048)
      throw new RangeError('Polynomial evidence size limit');
  return p;
}
function minusProduct(p: Poly, q: Poly, r: Poly): Poly {
  const out = p.slice();
  q.forEach((x, i) =>
    r.forEach((y, j) => {
      out[i + j] = (out[i + j] ?? zero).sub(x.mul(y));
    })
  );
  return trim(out);
}
function divide(p: Poly, q: Poly): [Poly, Poly] {
  const quotient: Poly = Array(Math.max(0, p.length - q.length + 1)).fill(zero);
  while (p.length >= q.length) {
    const shift = p.length - q.length;
    const c = p[p.length - 1].div(q[q.length - 1]);
    quotient[shift] = c;
    p = minusProduct(p, [...Array(shift).fill(zero), c], q);
  }
  return [trim(quotient), p];
}

function text(x: Fraction) {
  return '((' + x.numerator + ' : Rat) / ' + x.denominator + ')';
}

/** Exact square-free endpoint evidence for one interval (a,b]. No existence or uniqueness claim. */
export function toLeanEndpointEvidence(
  coefficients: readonly number[],
  interval: readonly number[]
) {
  if (coefficients.length > 7 || interval.length !== 2)
    throw new RangeError('Expected degree at most six and two endpoints');
  const p = trim(Array.from(coefficients, exact));
  if (p.length < 2) return null;
  const dp = trim(p.slice(1).map((c, i) => c.mul(new Fraction(BigInt(i + 1)))));
  let g = p,
    h = dp,
    u = [one],
    v: Poly = [],
    s: Poly = [],
    t = [one];
  while (h.length) {
    const [q, r] = divide(g, h);
    [g, h] = [h, r];
    [u, s] = [s, minusProduct(u, q, s)];
    [v, t] = [t, minusProduct(v, q, t)];
  }
  const [q] = divide(p, g),
    [d] = divide(dp, g);
  const [a, b] = Array.from(interval, exact);
  const value = (x: Fraction) => q.reduceRight((z, c) => z.mul(x).add(c), zero);
  const y = value(b);
  if (b.sub(a).numerator <= 0n || (!y.isZero() && value(a).mul(y).numerator >= 0n)) return null;
  const polys = [p, g, q, d, u, v].map((row) => '[' + row.map(text).join(',') + ']');
  return {
    statement:
      ': MathTS.Cert.Endpoint.evidence ' + [...polys, text(a), text(b)].join(' ') + ' = true',
    solution: 'by decide +kernel',
  };
}

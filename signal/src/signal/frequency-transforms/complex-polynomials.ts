/**
 * Polynomials with complex coefficients for the frequency transformations and the coupled allpass
 * structures. A polynomial is a list of coefficients, highest power of `z` first, which is the same
 * list as the powers `z^0, z^-1, ...` of a digital filter.
 *
 * @packageDocumentation
 */
import { Complex } from '@danielsimonjr/mathts-core';
import { numberVector, type VectorMatrix } from '@danielsimonjr/mathts-matrix/internal';
import {
  toComplexRoot,
  type ComplexRootInput,
  type RealVec,
} from '../filters/filter-transforms.js';

/** Real or complex filter coefficients. */
export type CoefficientInput = RealVec | VectorMatrix | readonly ComplexRootInput[];

const ONE = /* @__PURE__ */ new Complex(1, 0);

/** Read real or complex coefficients; all of them must be finite. */
export function readCoefficients(fn: string, name: string, value: unknown): Complex[] {
  const list: readonly unknown[] = Array.isArray(value) ? value : numberVector(fn, value);
  if (list.length === 0) throw new RangeError(`${fn}: ${name} must not be empty`);
  return list.map((v) => {
    const c = toComplexRoot(v, fn);
    if (!Number.isFinite(c.re) || !Number.isFinite(c.im)) {
      throw new RangeError(`${fn}: ${name} must be finite`);
    }
    return c;
  });
}

/** Whether every coefficient is real. */
export function allReal(p: readonly Complex[]): boolean {
  return p.every((c) => c.im === 0);
}

/** Real parts of the coefficients. */
export function realParts(p: readonly Complex[]): number[] {
  return p.map((c) => c.re);
}

/** Real coefficients as complex ones. */
export function complexCoefficients(p: readonly number[]): Complex[] {
  return p.map((v) => new Complex(v, 0));
}

/** Product of two polynomials. */
export function multiplyPolynomials(p: readonly Complex[], q: readonly Complex[]): Complex[] {
  const re = new Float64Array(p.length + q.length - 1);
  const im = new Float64Array(re.length);
  p.forEach((a, i) =>
    q.forEach((b, j) => {
      re[i + j] += a.re * b.re - a.im * b.im;
      im[i + j] += a.re * b.im + a.im * b.re;
    })
  );
  return Array.from(re, (v, i) => new Complex(v, im[i]));
}

/** `s p + t q` for two polynomials of the same length. */
export function combinePolynomials(
  p: readonly Complex[],
  q: readonly Complex[],
  s: Complex,
  t: Complex
): Complex[] {
  return p.map((v, i) => v.multiply(s).add(q[i].multiply(t)));
}

/** Every coefficient times `s`. */
export function scalePolynomial(p: readonly Complex[], s: Complex): Complex[] {
  return p.map((v) => v.multiply(s));
}

/** Coefficients in reverse order and conjugated: `z^n conj(P(1 / conj(z)))`. */
export function conjugateReverse(p: readonly Complex[]): Complex[] {
  return p.map((v) => new Complex(v.re, v.im === 0 ? 0 : -v.im)).reverse();
}

/** Monic polynomial with the given roots. */
export function polynomialFromRoots(roots: readonly Complex[]): Complex[] {
  let p: Complex[] = [ONE];
  for (const r of roots) p = multiplyPolynomials(p, [ONE, new Complex(-r.re, -r.im)]);
  return p;
}

/** Value and derivative at `z` (Horner). */
function evaluate(p: readonly Complex[], z: Complex): { value: Complex; slope: Complex } {
  let value = p[0];
  let slope = new Complex(0, 0);
  for (let i = 1; i < p.length; i++) {
    slope = slope.multiply(z).add(value);
    value = value.multiply(z).add(p[i]);
  }
  return { value, slope };
}

/** Value of the polynomial at `z`. */
export function polynomialValue(p: readonly Complex[], z: Complex): Complex {
  return evaluate(p, z).value;
}

/** The two roots of `a z^2 + b z + c`, without cancellation. */
function quadraticRoots(a: Complex, b: Complex, c: Complex): Complex[] {
  const disc = b
    .multiply(b)
    .sub(a.multiply(c).multiply(new Complex(4, 0)))
    .sqrt();
  const sum = b.add(disc);
  const diff = b.sub(disc);
  const q = (sum.abs() >= diff.abs() ? sum : diff).multiply(new Complex(-0.5, 0));
  if (q.abs() === 0) return [new Complex(0, 0), new Complex(0, 0)];
  return [q.divide(a), c.divide(q)];
}

const MAX_ABERTH = 200;

/**
 * Roots of a polynomial with complex coefficients: closed forms up to degree 2 and the
 * Aberth-Ehrlich iteration above. Leading zero coefficients are roots at infinity and are left out.
 */
export function complexPolynomialRoots(coefficients: readonly Complex[]): Complex[] {
  const first = coefficients.findIndex((c) => c.re !== 0 || c.im !== 0);
  if (first < 0) return [];
  let p = coefficients.slice(first);
  const roots: Complex[] = [];
  while (p.length > 1 && p[p.length - 1].re === 0 && p[p.length - 1].im === 0) {
    roots.push(new Complex(0, 0));
    p = p.slice(0, -1);
  }
  const degree = p.length - 1;
  if (degree === 0) return roots;
  if (degree === 1) return [...roots, p[1].divide(p[0]).multiply(new Complex(-1, 0))];
  if (degree === 2) return [...roots, ...quadraticRoots(p[0], p[1], p[2])];

  const radius = Math.pow(p[degree].abs() / p[0].abs(), 1 / degree);
  const z = Array.from({ length: degree }, (_, k) =>
    Complex.fromPolar(radius, (2 * Math.PI * k) / degree + 0.4)
  );
  for (let iteration = 0; iteration < MAX_ABERTH; iteration++) {
    let largest = 0;
    for (let k = 0; k < degree; k++) {
      const { value, slope } = evaluate(p, z[k]);
      if (value.abs() === 0) continue;
      let repulsion = new Complex(0, 0);
      for (let j = 0; j < degree; j++) {
        if (j === k) continue;
        const gap = z[k].sub(z[j]);
        if (gap.abs() > 0) repulsion = repulsion.add(ONE.divide(gap));
      }
      const denominator = slope.divide(value).sub(repulsion);
      if (denominator.abs() === 0) continue;
      const step = ONE.divide(denominator);
      z[k] = z[k].sub(step);
      largest = Math.max(largest, step.abs() / Math.max(z[k].abs(), 1e-300));
    }
    if (largest < 4 * Number.EPSILON) break;
  }
  return [...roots, ...z];
}

/**
 * The projection phase of a cylindrical decomposition: for each variable, the polynomials whose signs
 * must not change below a cell.
 *
 * The first choice is McCallum's operator (coefficients, discriminants and resultants of an
 * irreducible basis; S. McCallum, "An improved projection operation for cylindrical algebraic
 * decomposition", 1998). It is not valid when a polynomial vanishes identically above a cell. Hong's
 * operator (H. Hong, "An improvement of the projection operator in cylindrical algebraic
 * decomposition", 1990) with all principal subresultant coefficients has no such condition.
 *
 * @packageDocumentation
 */

import { subresultantCoefficient } from '../polynomial-algebra/subresultants.js';
import {
  makeRat,
  type MPoly,
  mpolyIsConst,
  mpolyIsZero,
  mpolyScale,
} from '../symbolic-polynomial/exact-mpoly.js';
import type { BasisPolynomial, PolynomialBasis } from './polynomial-formula.js';

/** The short projection is not valid for a system: use Hong's operator. */
export class ShortProjectionError extends Error {}

/** The projection operator. */
export type ProjectionKind = 'mccallum' | 'hong';

const derivative = (c: readonly MPoly[]): MPoly[] =>
  c.slice(1).map((v, k) => mpolyScale(v, makeRat(BigInt(k + 1))));

/** `c` and its reducta down to the first constant leading coefficient. */
function reducta(c: readonly MPoly[]): MPoly[][] {
  const out: MPoly[][] = [];
  for (let n = c.length; n > 0; n--) {
    if (mpolyIsZero(c[n - 1])) continue;
    out.push(c.slice(0, n));
    if (mpolyIsConst(c[n - 1])) break;
  }
  return out;
}

/** The principal subresultant coefficients up to the first one that is a nonzero constant. */
function principal(
  p: readonly MPoly[],
  q: readonly MPoly[],
  vars: readonly string[],
  all: boolean
): MPoly[] {
  const out: MPoly[] = [];
  const pair = { p, q, params: vars };
  for (let j = 0; j < Math.min(p.length, q.length); j++) {
    const v = subresultantCoefficient(pair, j, j);
    if (!mpolyIsZero(v)) out.push(v);
    // Two polynomials with a common factor, which happens when a factorization is not complete.
    else if (!all) throw new ShortProjectionError();
    if (!all || (mpolyIsConst(v) && !mpolyIsZero(v))) break;
  }
  return out;
}

function projectLevel(
  own: readonly BasisPolynomial[],
  vars: readonly string[],
  kind: ProjectionKind
): MPoly[] {
  const all = kind === 'hong';
  const out: MPoly[] = [];
  const families = own.map((p) => reducta(p.coefficients));
  families.forEach((red, i) => {
    for (const r of red) out.push(r[r.length - 1]);
    for (const r of all ? red : red.slice(0, 1)) {
      if (r.length > 2) out.push(...principal(r, derivative(r), vars, all));
    }
    for (let j = i + 1; j < families.length; j++) {
      const other = families[j][0];
      for (const r of all ? red : red.slice(0, 1)) {
        if (r.length > 1) out.push(...principal(r, other, vars, all));
      }
    }
  });
  return out;
}

/** The polynomials of each level, after the projection of the levels above it. */
export function projectBasis(basis: PolynomialBasis, kind: ProjectionKind): BasisPolynomial[][] {
  const n = basis.vars.length;
  for (let level = n - 1; level > 0; level--) {
    const own = basis.polynomials.filter((p) => p.level === level);
    for (const p of projectLevel(own, basis.vars, kind)) basis.add(p);
  }
  return Array.from({ length: n }, (_, level) =>
    basis.polynomials.filter((p) => p.level === level)
  );
}

/**
 * Factorization, greatest common divisors and irreducibility of univariate polynomials over
 * `Q(a1, a2, ...)`, where the `ai` are any algebraic numbers. The coefficients of the results are
 * written in the products of powers of the `ai`.
 *
 * @packageDocumentation
 */

import { Fraction, FRACTION_ONE, FRACTION_ZERO } from '@danielsimonjr/mathts-core';
import {
  type Sx,
  SX_ONE,
  sxAdd,
  sxExpand,
  sxMul,
  sxNum,
  sxPow,
  sxSplitCoefficient,
  sxSym,
} from '../exact-expression/sx.js';
import { sxCoefficients } from '../exact-expression/sx-rational.js';
import { parseSx, printSx } from '../exact-expression/sx-text.js';
import type { AlgebraicRoot } from '../../../../functions/src/special/wave-and-other/holonomic-roots.js';
import { AlgebraicTower, nameRoots } from './algebraic-tower.js';
import {
  type EmbeddedField,
  factorOverField,
  type FieldElement,
  type FieldPoly,
  fieldPolyGcd,
  fieldPolyMonic,
} from './embedded-field.js';

/** The generators of an extension: one or several constants, or `'auto'` for those in the input. */
export type ExtensionSpec = string | readonly string[];

/** The irrational parts of the terms of a constant: they generate a field that holds it. */
function collectGenerators(e: Sx, out: Map<string, Sx>): void {
  const sum = sxExpand(e);
  for (const t of sum.kind === 'add' ? sum.terms : [sum]) {
    const { rest } = sxSplitCoefficient(t);
    if (rest !== null) out.set(rest.key, rest);
  }
}

/** A polynomial ring over an extension of the rationals with a readable basis. */
class ExtensionRing {
  readonly field: EmbeddedField;
  readonly polys: Fraction[][][];
  private readonly basis: Array<{ text: Sx; element: Fraction[] }>;
  private readonly inverse: Fraction[][];

  private readonly roots: Map<string, AlgebraicRoot>;

  constructor(texts: readonly string[], x: string, spec: ExtensionSpec, caller: string) {
    const tower = new AlgebraicTower(caller);
    const roots = new Map<string, AlgebraicRoot>();
    this.roots = roots;
    const polys = texts.map((text) => {
      const c = sxCoefficients(parseSx(nameRoots(text, roots).text), x);
      if (c === null) throw new RangeError(`${caller}: ${text} is not a polynomial in ${x}`);
      return c;
    });
    const wanted = new Map<string, Sx>();
    if (spec !== 'auto') {
      for (const text of typeof spec === 'string' ? [spec] : spec) {
        if (typeof text !== 'string' || text.trim() === '') {
          throw new TypeError(`${caller}: an extension must be the text of an algebraic number`);
        }
        const e = parseSx(nameRoots(text, roots).text);
        wanted.set(e.key, e);
      }
    }
    for (const p of polys) for (const c of p) collectGenerators(c, wanted);
    const generators: Array<{ text: Sx; entry: { value: Fraction[] }; degree: number }> = [];
    let degree = 1;
    for (const text of wanted.values()) {
      const entry = tower.hold(tower.readCompact(printSx(text), roots));
      const relative = tower.field.degree / degree;
      degree = tower.field.degree;
      if (relative > 1) generators.push({ text, entry, degree: relative });
    }
    const held = polys.map((p) => p.map((c) => tower.hold(tower.readCompact(printSx(c), roots))));
    const K = tower.field;
    this.field = K;
    this.polys = held.map((p) => p.map((h) => h.value));
    let basis: Array<{ text: Sx; element: Fraction[] }> = [
      { text: SX_ONE, element: [FRACTION_ONE] },
    ];
    for (const g of generators) {
      const next: typeof basis = [];
      let power: Fraction[] = [FRACTION_ONE];
      for (let k = 0; k < g.degree; k++) {
        for (const b of basis) {
          next.push({
            text: sxMul(b.text, sxPow(g.text, sxNum(k))),
            element: K.mul(b.element, power),
          });
        }
        power = K.mul(power, g.entry.value);
      }
      basis = next;
    }
    this.basis = basis;
    this.inverse = invertBasis(basis.map((b) => b.element));
  }

  /** An expression as text, with the root objects written out. */
  print(e: Sx): string {
    return printSx(e).replace(/\broot_\d+_/g, (name) => this.roots.get(name)?.toString() ?? name);
  }

  /** An element written in the generators. */
  write(a: FieldElement): Sx {
    return sxAdd(
      ...this.basis.map(({ text }, j) => {
        let c = FRACTION_ZERO;
        a.forEach((v, i) => (c = c.add(v.mul(this.inverse[i][j]))));
        return sxMul(sxNum(c.numerator, c.denominator), text);
      })
    );
  }

  /** A polynomial as expanded text. */
  writePoly(p: FieldPoly, x: string): Sx {
    return sxAdd(...p.map((c, i) => sxExpand(sxMul(this.write(c), sxPow(sxSym(x), sxNum(i))))));
  }
}

/** The matrix that turns coordinates in the powers of the generator into basis coordinates. */
function invertBasis(rows: readonly FieldElement[]): Fraction[][] {
  const n = rows.length;
  const m = rows.map((row, i) => [
    ...Array.from({ length: n }, (_, j) => row[j] ?? FRACTION_ZERO),
    ...Array.from({ length: n }, (_, j) => (i === j ? FRACTION_ONE : FRACTION_ZERO)),
  ]);
  for (let c = 0; c < n; c++) {
    const at = m.findIndex((row, i) => i >= c && !row[c].isZero());
    if (at < 0) throw new RangeError('the generators do not span the extension field');
    [m[c], m[at]] = [m[at], m[c]];
    const inv = m[c][c].inverse();
    m[c] = m[c].map((v) => v.mul(inv));
    for (let i = 0; i < n; i++) {
      if (i === c || m[i][c].isZero()) continue;
      const f = m[i][c];
      m[i] = m[i].map((v, k) => v.sub(f.mul(m[c][k])));
    }
  }
  return m.map((row) => row.slice(n));
}

/**
 * Factor a univariate polynomial over an extension of the rationals.
 *
 * @returns The leading coefficient and the monic irreducible factors with their multiplicities
 */
export function factorWithExtension(
  text: string,
  x: string,
  spec: ExtensionSpec,
  caller: string
): { constant: string; factors: Array<[string, number]> } {
  const ring = new ExtensionRing([text], x, spec, caller);
  const p = ring.polys[0];
  while (p.length > 0 && p[p.length - 1].length === 0) p.pop();
  if (p.length === 0) return { constant: '0', factors: [] };
  const factors = factorOverField(ring.field, p)
    .map((f) => ({ ...f, sx: ring.writePoly(f.poly, x) }))
    .sort((a, b) => a.poly.length - b.poly.length);
  return {
    constant: ring.print(ring.write(p[p.length - 1])),
    factors: factors.map((f) => [ring.print(f.sx), f.mult]),
  };
}

/** The monic greatest common divisor over an extension. */
export function gcdWithExtension(
  a: string,
  b: string,
  x: string,
  spec: ExtensionSpec,
  caller: string
): string {
  const ring = new ExtensionRing([a, b], x, spec, caller);
  const [p, q] = ring.polys.map((v) => fieldPolyMonic(ring.field, trimmed(v)));
  const g = fieldPolyGcd(ring.field, p, q);
  return g.length === 0 ? '0' : ring.print(ring.writePoly(g, x));
}

function trimmed(p: Fraction[][]): Fraction[][] {
  let n = p.length;
  while (n > 0 && p[n - 1].length === 0) n--;
  return p.slice(0, n);
}

/**
 * The lifting phase of a cylindrical decomposition: the tree of cells with exact sample points.
 *
 * @packageDocumentation
 */

import { Fraction } from '@danielsimonjr/mathts-core';
import {
  adjoinRoot,
  compareIsolated,
  EmbeddedField,
  type FieldElement,
  type FieldPoly,
  fieldPolyDivide,
  fieldPolyGcd,
  fieldPolySquareFree,
  fieldPolyValue,
  type IsolatedRoot,
  realRootsOver,
} from '../number-fields/embedded-field.js';
import type { MPoly } from '../symbolic-polynomial/exact-mpoly.js';
import {
  type BasisPolynomial,
  decideFormula,
  type PolynomialBasis,
  type Sign,
  type SignFormula,
} from './polynomial-formula.js';
import { projectBasis, type ProjectionKind, ShortProjectionError } from './projection.js';

/** A point with exact coordinates in one real number field. */
export interface ExactPoint {
  readonly field: EmbeddedField;
  readonly at: readonly FieldElement[];
}

/** Where a section comes from. */
export interface SectionRoot {
  /** The polynomial of the least degree above the base point that has this root. */
  readonly poly: BasisPolynomial;
  /** The number of its coefficients that do not vanish at the top. */
  readonly length: number;
  /** The position among its real roots with multiplicity, from 1. */
  readonly index: number;
  readonly root: IsolatedRoot;
}

/** One cell of a stack over a cell of the variables before. */
export interface StackCell {
  /** The cell is the graph of a root; else it is open between two roots. */
  readonly section: boolean;
  /** The root below (or on) the cell, null for minus infinity. */
  readonly low: SectionRoot | null;
  readonly high: SectionRoot | null;
  /** The coordinate of the sample point as a double. */
  readonly coordinate: number;
  /** The polynomials that are zero on the cell. */
  readonly zeros: ReadonlySet<number>;
  /** The sample point up to this variable, when it was needed. */
  readonly sample: ExactPoint | null;
  readonly child: CellTree;
}

/** The truth of the formula above a cell: constant, or a stack in the next variable. */
export type CellTree =
  | { readonly kind: 'const'; readonly value: boolean }
  | { readonly kind: 'stack'; readonly base: ExactPoint; readonly cells: readonly StackCell[] };

/** Options of {@link buildCells}. */
export interface CellOptions {
  /** Quantifiers of the last variables. The variables before them are free. */
  readonly quantifiers?: ReadonlyArray<'exists' | 'forall'>;
  /** The value of the first variable, a transcendental constant: only its cell is built. */
  readonly constant?: 'pi' | 'e' | undefined;
  /** Build the open cells only. */
  readonly open?: boolean;
  /** Keep a sample point for every cell where the formula holds. */
  readonly samples?: boolean;
}

/** `floor(value * 10^60)` of each constant. */
const CONSTANT_DIGITS = {
  pi: 3141592653589793238462643383279502884197169399375105820974944n,
  e: 2718281828459045235360287471352662497757247093699959574966967n,
} as const;

/** The number of roots below a transcendental constant. */
function rootsBelow(roots: readonly IsolatedRoot[], name: 'pi' | 'e'): number {
  const scale = 10n ** 60n;
  const low = new Fraction(CONSTANT_DIGITS[name], scale);
  const high = new Fraction(CONSTANT_DIGITS[name] + 1n, scale);
  return roots.filter((r) => {
    for (let k = 0; k < 200; k++) {
      if (r.hi.lessThan(low)) return true;
      if (high.lessThan(r.lo)) return false;
      r.bisect();
    }
    throw new RangeError(`a number is too close to ${name}`);
  }).length;
}

const MAX_CELLS = 100_000;

/** The simplest fraction strictly between two fractions `a < b`. */
function simplestBetween(a: Fraction, b: Fraction): Fraction {
  const whole = (n: bigint): Fraction => new Fraction(n, 1n);
  if (a.numerator < 0n && b.numerator > 0n) return whole(0n);
  if (b.numerator <= 0n) return simplestBetween(b.neg(), a.neg()).neg();
  const f = a.numerator / a.denominator;
  if (whole(f + 1n).lessThan(b)) return whole(f + 1n);
  const top = b.sub(whole(f)).inverse();
  if (a.equals(whole(f))) {
    return whole(f).add(new Fraction(1n, top.numerator / top.denominator + 1n));
  }
  return whole(f).add(simplestBetween(top, a.sub(whole(f)).inverse()).inverse());
}

/** The value of a polynomial in the variables of a point. */
export function fieldValueAt(p: MPoly, { field: K, at }: ExactPoint): Fraction[] {
  let sum: Fraction[] = [];
  for (const t of p.terms) {
    let v: Fraction[] = [new Fraction(t.coeff.n, t.coeff.d)];
    t.powers.forEach((e, i) => {
      if (e > 0) v = K.mul(v, K.pow(at[i], e));
    });
    sum = K.add(sum, v);
  }
  return sum;
}

/** One square-free factor of the polynomials above a point with the polynomials that contain it. */
interface FiberFactor {
  readonly poly: Fraction[][];
  readonly ids: number[];
}

/** Coprime square-free factors that give every polynomial. */
function coprimeFactors(
  K: EmbeddedField,
  polys: ReadonlyArray<{ id: number; fiber: FieldPoly }>
): FiberFactor[] {
  let factors: FiberFactor[] = [];
  for (const { id, fiber } of polys) {
    if (fiber.length <= 1) continue;
    let rest: Fraction[][] = fieldPolySquareFree(K, fiber);
    const next: FiberFactor[] = [];
    for (const f of factors) {
      const g = rest.length > 1 ? fieldPolyGcd(K, f.poly, rest) : [];
      if (g.length <= 1) {
        next.push(f);
        continue;
      }
      rest = fieldPolyDivide(K, rest, g).q;
      const other = fieldPolyDivide(K, f.poly, g).q;
      next.push({ poly: g, ids: [...f.ids, id] });
      if (other.length > 1) next.push({ poly: other, ids: f.ids });
    }
    if (rest.length > 1) next.push({ poly: rest, ids: [id] });
    factors = next;
  }
  return factors;
}

/** The number of times that a factor divides a polynomial. */
function multiplicity(K: EmbeddedField, p: FieldPoly, factor: FieldPoly): number {
  let n = 0;
  let rest: FieldPoly = p;
  for (;;) {
    const { q, r } = fieldPolyDivide(K, rest, factor);
    if (r.length > 0) return n;
    n++;
    rest = q;
  }
}

const ceilOf = (r: Fraction): bigint => {
  const q = r.numerator / r.denominator;
  return r.numerator % r.denominator !== 0n && r.numerator > 0n ? q + 1n : q;
};

/** Rational numbers below, between and above the roots. */
function sectorSamples(roots: readonly IsolatedRoot[]): Fraction[] {
  if (roots.length === 0) return [new Fraction(0n, 1n)];
  // Short intervals at both ends keep the outer samples small.
  for (const r of [roots[0], roots[roots.length - 1]]) {
    while (r.hi.sub(r.lo).numerator > r.hi.sub(r.lo).denominator) r.bisect();
  }
  const out = [new Fraction(-ceilOf(roots[0].lo.neg()) - 1n, 1n)];
  for (let i = 1; i < roots.length; i++) {
    const [a, b] = [roots[i - 1], roots[i]];
    for (let k = 0; !a.hi.lessThan(b.lo); k++) {
      if (k > 20_000) throw new RangeError('two real roots could not be separated');
      a.bisect();
      b.bisect();
    }
    out.push(simplestBetween(a.hi, b.lo));
  }
  out.push(new Fraction(ceilOf(roots[roots.length - 1].hi) + 1n, 1n));
  return out;
}

class CellBuilder {
  private readonly basis: PolynomialBasis;
  private readonly levels: readonly BasisPolynomial[][];
  private readonly formula: SignFormula;
  private readonly kind: ProjectionKind;
  private readonly options: CellOptions;
  private readonly free: number;
  private readonly signs: Array<Sign | undefined> = [];
  private count = 0;

  constructor(
    basis: PolynomialBasis,
    formula: SignFormula,
    kind: ProjectionKind,
    options: CellOptions
  ) {
    this.basis = basis;
    this.formula = formula;
    this.kind = kind;
    this.options = options;
    this.levels = projectBasis(basis, kind);
    this.free = basis.vars.length - (options.quantifiers?.length ?? 0);
  }

  build(point: ExactPoint): CellTree {
    const level = point.at.length;
    const known = decideFormula(this.formula, this.signs);
    if (known !== null) return { kind: 'const', value: known };
    if (level === this.basis.vars.length) {
      throw new RangeError('a formula has a variable that is not in the list');
    }
    if (level >= this.free) return { kind: 'const', value: this.quantified(point, level) };
    const cells: StackCell[] = [];
    this.stack(point, level, this.options.open === true ? 'sectors' : 'both', (cell) => {
      cells.push(cell);
      return false;
    });
    return { kind: 'stack', base: point, cells };
  }

  /** The truth of the quantified rest above a point. */
  private quantified(point: ExactPoint, level: number): boolean {
    const goal = this.options.quantifiers?.[level - this.free] === 'exists';
    // Open cells have rational samples, so they come first.
    const found = (part: 'sectors' | 'sections'): boolean =>
      this.stack(
        point,
        level,
        part,
        (cell) => cell.child.kind === 'const' && cell.child.value === goal
      );
    return found('sectors') || found('sections') ? goal : !goal;
  }

  /** Visit the cells above a point in ascending order until `visit` returns true. */
  private stack(
    point: ExactPoint,
    level: number,
    part: 'both' | 'sectors' | 'sections',
    visit: (cell: StackCell) => boolean
  ): boolean {
    const K = point.field;
    const own = this.levels[level].map((poly) => {
      const fiber = poly.coefficients.map((c) => fieldValueAt(c, point));
      while (fiber.length > 0 && fiber[fiber.length - 1].length === 0) fiber.pop();
      return { id: poly.id, poly, fiber };
    });
    const last = level === this.basis.vars.length - 1;
    // The short projection is not valid when a polynomial vanishes above a cell.
    if (!last && this.kind === 'mccallum' && own.some((p) => p.fiber.length === 0)) {
      throw new ShortProjectionError();
    }
    const factors = coprimeFactors(K, own);
    const roots = factors
      .flatMap((f) => realRootsOver(K, f.poly).map((root) => ({ root, f })))
      .sort((a, b) => compareIsolated(a.root, b.root));
    const samples = sectorSamples(roots.map((r) => r.root));
    const always = own.filter((p) => p.fiber.length === 0).map((p) => p.id);

    const describe = ({ root, f }: (typeof roots)[number], at: number): SectionRoot => {
      const best = own
        .filter((p) => f.ids.includes(p.id))
        .reduce((a, b) => (b.fiber.length < a.fiber.length ? b : a));
      let index = 1;
      for (const below of roots.slice(0, at)) {
        if (below.f.ids.includes(best.id)) index += multiplicity(K, best.fiber, below.f.poly);
      }
      return { poly: best.poly, length: best.fiber.length, index, root };
    };
    const sections = level < this.free ? roots.map(describe) : [];

    const setSector = (k: number): FieldElement => {
      const x = samples[k].isZero() ? [] : [samples[k]];
      for (const { id, fiber } of own) this.signs[id] = K.sign(fieldPolyValue(K, fiber, x));
      return x;
    };
    const visitCell = (k: number, section: boolean): boolean => {
      if (++this.count > MAX_CELLS) {
        throw new RangeError('the cylindrical decomposition has too many cells');
      }
      // The sign of a polynomial without a zero here is its sign in the sector below.
      const x = setSector(k);
      const zeros = new Set(always);
      let next: ExactPoint | null = null;
      if (section) {
        const { root, f } = roots[k];
        for (const id of f.ids) {
          this.signs[id] = 0;
          zeros.add(id);
        }
        const needed =
          this.options.samples === true || decideFormula(this.formula, this.signs) === null;
        if (needed) next = extendPoint(point, root);
      } else next = { field: K, at: [...point.at, x] };
      const child: CellTree =
        next === null
          ? { kind: 'const', value: decideFormula(this.formula, this.signs) === true }
          : this.build(next);
      const cell: StackCell = {
        section,
        low: (section ? sections[k] : sections[k - 1]) ?? null,
        high: sections[k] ?? null,
        coordinate: section
          ? level < this.free
            ? roots[k].root.toNumber()
            : 0
          : samples[k].toNumber(),
        zeros,
        sample: next,
        child,
      };
      const stop = visit(cell);
      for (const { id } of own) this.signs[id] = undefined;
      return stop;
    };
    const { constant } = this.options;
    if (level === 0 && constant !== undefined) {
      return visitCell(
        rootsBelow(
          roots.map((r) => r.root),
          constant
        ),
        false
      );
    }
    for (let k = 0; k <= roots.length; k++) {
      if (part !== 'sections' && visitCell(k, false)) return true;
      if (part !== 'sectors' && k < roots.length && visitCell(k, true)) return true;
    }
    return false;
  }
}

/** A point with one more coordinate, the given root. */
export function extendPoint({ field, at }: ExactPoint, root: IsolatedRoot): ExactPoint {
  if (root.exact) return { field, at: [...at, root.lo.isZero() ? [] : [root.lo]] };
  const next = adjoinRoot(field, root.poly, root.fixed(96), 96, true);
  return { field: next.field, at: [...at.map(next.lift), next.root] };
}

/** The point without coordinates. */
const emptyPoint = (): ExactPoint => ({ field: EmbeddedField.rationals(), at: [] });

/**
 * The cells of the decomposition that decide a formula.
 *
 * @throws RangeError when the decomposition is too large
 */
export function buildCells(
  basis: PolynomialBasis,
  formula: SignFormula,
  options: CellOptions = {}
): CellTree {
  try {
    return new CellBuilder(basis, formula, 'mccallum', options).build(emptyPoint());
  } catch (error) {
    if (!(error instanceof ShortProjectionError)) throw error;
    return new CellBuilder(basis, formula, 'hong', options).build(emptyPoint());
  }
}

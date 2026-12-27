/**
 * Polynomial roots in radicals, as numbers and as root objects.
 *
 * @packageDocumentation
 */

import { Complex } from '@danielsimonjr/mathts-core';
import {
  type AlgebraicRoot,
  Root,
} from '../../../../functions/src/special/wave-and-other/holonomic-roots.js';
import {
  type BigRat,
  bigRatAdd,
  bigRatDiv,
  bigRatMul,
  bigRatNeg,
  bigRatSub,
} from '../../../../functions/src/typed/algebra/expr-ast.js';
import { type Sx, sxAdd, sxFreeSymbols, sxHas, sxRational, sxSym } from '../exact-expression/sx.js';
import {
  evaluateSx,
  parseEquationSx,
  parseSx,
  printSx,
  requireVariable,
} from '../exact-expression/sx-text.js';
import {
  factorIntegers,
  sxCoefficients,
  toPrimitiveIntegers,
} from '../exact-expression/sx-rational.js';
import {
  NSolveValues,
  type SymbolicSolveOptions,
} from '../symbolic-solve/parametric-system-solve.js';
import {
  type CubicForm,
  orderConstants,
  polynomialRadicals,
  type RadicalDegrees,
} from './polynomial-radicals.js';

const complexOf = (v: number | Complex): { re: number; im: number } =>
  typeof v === 'number' ? { re: v, im: 0 } : v;

const distance = (a: { re: number; im: number }, b: { re: number; im: number }): number =>
  Math.hypot(a.re - b.re, a.im - b.im);

/** The root object of an integer polynomial that is nearest to a value. */
function nearestRoot(
  poly: readonly bigint[],
  at: { re: number; im: number },
  caller: string
): AlgebraicRoot {
  const c = poly.map(Number);
  if (c.some((v) => !Number.isSafeInteger(v))) {
    throw new RangeError(`${caller}: the minimal polynomial has coefficients above 2^53`);
  }
  let best = Root(c, 1);
  for (let k = 2; k < c.length; k++) {
    const r = Root(c, k);
    if (distance(complexOf(r.value), at) < distance(complexOf(best.value), at)) best = r;
  }
  return best;
}

/** One root as text with its multiplicity. */
interface RootText {
  readonly text: string;
  readonly mult: number;
  readonly at: { re: number; im: number };
}

function rootTexts(e: Sx, x: string, caller: string, style: RootStyle): RootText[] {
  const c = sxCoefficients(e, x);
  if (c === null) throw new RangeError(`${caller}: the equation is not a polynomial in ${x}`);
  if (c.length === 1 && c[0].kind === 'num' && c[0].value.num === 0n) {
    throw new RangeError(`${caller}: every value of ${x} solves the equation`);
  }
  if (c.length === 1) return [];
  const found = polynomialRadicals(c, style.form, style);
  const order = orderConstants(found.roots.map((r) => r.value));
  const out: RootText[] = order.map((value) => {
    const own = found.roots.find((r) => r.value.key === value.key);
    let at = { re: Infinity, im: 0 };
    try {
      const v = evaluateSx(value);
      at = { re: v.re, im: Math.abs(v.im) <= 1e-11 * Math.max(1, v.m) ? 0 : v.im };
    } catch {
      // A root with parameters has no numeric place: it keeps its order.
    }
    return { text: printSx(value), mult: own?.mult ?? 1, at };
  });
  for (const { poly, mult } of found.unresolved) {
    for (let k = 1; k < poly.length; k++) {
      const r = Root(poly.map(Number), k);
      out.push({ text: r.toString(), mult, at: complexOf(r.value) });
    }
  }
  if (found.unresolved.length > 0) {
    out.sort(
      (a, b) =>
        Number(a.at.im !== 0) - Number(b.at.im !== 0) || a.at.re - b.at.re || a.at.im - b.at.im
    );
  }
  return out;
}

/** Options of {@link Roots} and {@link ToRadicals}. */
export interface RadicalOptions {
  /**
   * How a cubic with three irrational real roots is written: `'trigonometric'` (default, a real
   * text such as `2*cos(pi/9)`) or `'complex'` (Cardano, with cube roots of complex numbers).
   */
  cubicForm?: CubicForm;
  /**
   * Whether an irreducible cubic factor gets a radical form (Wolfram `Cubics`), default true. With
   * `false` its roots are `Root(...)` texts, except for binomials such as `x^3 - 2`. A cubic with
   * parameters always gets its radical form, because a `Root` needs integer coefficients.
   */
  cubics?: boolean;
  /**
   * Whether an irreducible quartic factor gets a radical form (Wolfram `Quartics`), default true. With
   * `false` its roots are `Root(...)` texts, except for polynomials in `x^2`. A quartic with
   * parameters always gets its radical form.
   */
  quartics?: boolean;
}

/** The checked options. */
interface RootStyle extends RadicalDegrees {
  readonly form: CubicForm;
}

function readForm(options: RadicalOptions, caller: string): RootStyle {
  const { cubicForm: form = 'trigonometric', cubics = true, quartics = true } = options;
  if (typeof cubics !== 'boolean' || typeof quartics !== 'boolean') {
    throw new TypeError(`${caller}: cubics and quartics must be boolean`);
  }
  if (form !== 'trigonometric' && form !== 'complex') {
    throw new RangeError(`${caller}: cubicForm must be 'trigonometric' or 'complex'`);
  }
  return { form, cubics, quartics };
}

/**
 * The roots of a polynomial equation as a disjunction of equations (Wolfram `Roots`).
 *
 * Every complex root appears as often as its multiplicity: real roots first in ascending order.
 * A factor of degree 5 or more without a radical form gives `Root([c0, c1, ...], k)` texts.
 *
 * @param equation - Polynomial equation, or an expression that is set to zero. Other symbols are
 *   parameters.
 * @param variable - Name of the unknown
 * @returns Text such as `'x = -2 || x = 2'`; `'false'` when a constant equation has no solution
 * @throws RangeError when the equation is not a polynomial, or when every value solves it
 *
 * @example
 * Roots('x^3 = 2*x^2', 'x') // => 'x = 0 || x = 0 || x = 2'
 */
export function Roots(equation: string, variable: string, options: RadicalOptions = {}): string {
  const x = requireVariable(variable, 'Roots');
  const list = rootTexts(
    parseEquationSx(equation, 'Roots'),
    x,
    'Roots',
    readForm(options, 'Roots')
  );
  if (list.length === 0) return 'false';
  return list.flatMap((r) => Array.from({ length: r.mult }, () => `${x} = ${r.text}`)).join(' || ');
}

/**
 * All complex roots of a polynomial equation as numbers, repeated by multiplicity (Wolfram
 * `NRoots`).
 *
 * @param equation - Polynomial equation with numeric coefficients, or an expression
 * @param variable - Name of the unknown
 * @returns Real roots in ascending order, then `Complex` roots
 *
 * @example
 * NRoots('x^5 = 1', 'x').length // => 5
 */
export function NRoots(equation: string, variable: string): Array<number | Complex> {
  const x = requireVariable(variable, 'NRoots');
  const c = sxCoefficients(parseEquationSx(equation, 'NRoots'), x);
  if (c === null) throw new RangeError(`NRoots: the equation is not a polynomial in ${x}`);
  for (const v of c) {
    for (const name of sxFreeSymbols(v)) {
      if (name !== 'pi')
        throw new RangeError(`NRoots: the coefficient symbol ${name} has no value`);
    }
  }
  if (c.length === 1) {
    if (c[0].kind === 'num' && c[0].value.num === 0n) {
      throw new RangeError(`NRoots: every value of ${x} solves the equation`);
    }
    return [];
  }
  const rational = c.map(sxRational);
  if (rational.every((r): r is BigRat => r !== null)) {
    // Exact factors have simple roots, so a multiple root keeps its full accuracy.
    const out: Array<number | Complex> = [];
    for (const { poly, mult } of factorIntegers(toPrimitiveIntegers(rational).ints)) {
      for (let k = 1; k < poly.length; k++) {
        const { value } = Root(poly.map(Number), k);
        for (let i = 0; i < mult; i++) out.push(value);
      }
    }
    return out.sort((a, b) => {
      const [p, q] = [complexOf(a), complexOf(b)];
      return Number(p.im !== 0) - Number(q.im !== 0) || p.re - q.re || p.im - q.im;
    });
  }
  return NSolveValues(equation, x, { multiplicity: true });
}

/**
 * Numeric solutions of an equation or a polynomial system as rules (Wolfram `NSolve`).
 *
 * A polynomial equation of any degree gives all of its complex roots. Any other equation in one
 * unknown is scanned for real roots on `options.range` (default `[-100, 100]`).
 *
 * @param equations - Equation, or list of equations
 * @param variables - Unknown, or list of unknowns
 * @param options - `domain`, `range`, `multiplicity`
 * @returns One record of values per solution
 *
 * @example
 * NSolve('x^2 = 2', 'x')                    // => [{ x: -1.4142135623730951 }, { x: 1.414213562373095 }]
 * NSolve(['x + y = 3', 'x*y = 2'], ['x', 'y']) // => [{ x: 2, y: 1 }, { x: 1, y: 2 }]
 */
export function NSolve(
  equations: string | readonly string[],
  variables: string | readonly string[],
  options: SymbolicSolveOptions = {}
): Array<Record<string, number | Complex>> {
  const names = typeof variables === 'string' ? [variables] : [...variables];
  names.forEach((v) => requireVariable(v, 'NSolve'));
  const single = typeof equations === 'string' ? [equations] : equations;
  if (single.length === 1 && names.length === 1 && options.range === undefined) {
    // NRoots works on exact factors, so a multiple root keeps its full accuracy.
    const c = sxCoefficients(parseEquationSx(single[0], 'NSolve'), names[0]);
    if (c !== null && c.length > 1 && c.every((v) => sxRational(v) !== null)) {
      return NRoots(single[0], names[0])
        .filter((r, k, all) => {
          const [v, before] = [complexOf(r), k === 0 ? null : complexOf(all[k - 1])];
          if (options.multiplicity !== true && v.re === before?.re && v.im === before.im) {
            return false;
          }
          if (options.domain === 'Reals') return v.im === 0;
          return options.domain !== 'Integers' || (v.im === 0 && Number.isInteger(v.re));
        })
        .map((r) => ({ [names[0]]: r }));
    }
  }
  return NSolveValues(equations, names, options).map((row) =>
    Object.fromEntries(names.map((v, i) => [v, row[i]]))
  );
}

const isRoot = (v: unknown): v is AlgebraicRoot =>
  typeof v === 'object' && v !== null && (v as { kind?: unknown }).kind === 'Root';

/**
 * Write algebraic numbers and polynomial roots in radicals (Wolfram `ToRadicals`).
 *
 * Every polynomial that factors into parts of degree 4 or less, binomials `x^n - a` and
 * polynomials in a power of the variable have a radical form here. Other roots stay `Root(...)`.
 *
 * @param input - A `Root` object, or a polynomial (or polynomial equation) as text
 * @param variable - The unknown of a polynomial text; default: its only symbol
 * @returns The radical form of a `Root` object, or the list of the distinct complex roots of a
 *   polynomial
 *
 * @example
 * ToRadicals('x^3 - 2')            // => ['2^(1/3)', '-2^(1/3)/2 - i*sqrt(3)*2^(1/3)/2', ...]
 * ToRadicals(Root([-1, -1, 1], 2)) // => '1/2 + sqrt(5)/2'
 */
export function ToRadicals(input: AlgebraicRoot, options?: RadicalOptions): string;
export function ToRadicals(input: string, variable?: string, options?: RadicalOptions): string[];
export function ToRadicals(
  input: AlgebraicRoot | string,
  variable?: string | RadicalOptions,
  options: RadicalOptions = {}
): string | string[] {
  if (isRoot(input)) {
    const form = readForm(typeof variable === 'object' ? variable : options, 'ToRadicals');
    const e = sxAdd(...input.poly.map((c, k) => parseSx(`(${String(c)})*x^${k}`)));
    const at = complexOf(input.value);
    const list = rootTexts(e, 'x', 'ToRadicals', form);
    let best = list[0];
    for (const r of list) if (distance(r.at, at) < distance(best.at, at)) best = r;
    return best.text.startsWith('Root(') ? input.toString() : best.text;
  }
  if (typeof input !== 'string') {
    throw new TypeError('ToRadicals: the input must be a Root object or a polynomial string');
  }
  const e = parseEquationSx(input, 'ToRadicals');
  let x: string;
  if (typeof variable === 'string') x = requireVariable(variable, 'ToRadicals');
  else {
    const names = [...sxFreeSymbols(e)].filter((v) => v !== 'pi' && v !== 'i');
    if (names.length !== 1) {
      throw new TypeError('ToRadicals: name the variable of a polynomial with parameters');
    }
    [x] = names;
  }
  const form = readForm(typeof variable === 'object' ? variable : options, 'ToRadicals');
  return rootTexts(e, x, 'ToRadicals', form).map((r) => r.text);
}

// ---------------------------------------------------------------------------
// Algebraic numbers
// ---------------------------------------------------------------------------

/** A number field element: coefficients of the monomials in the generators. */
type Element = Map<string, BigRat>;

interface Generator {
  readonly degree: number;
  /** `g^degree` in terms of lower powers and earlier generators. */
  readonly reduction: Element;
  readonly value: { re: number; im: number };
}

const ZERO: BigRat = { num: 0n, den: 1n };
const ONE: BigRat = { num: 1n, den: 1n };
const MAX_DEGREE = 64;

/** Sums and products of radicals as elements of an algebra over the rationals. */
class AlgebraicField {
  private readonly generators: Generator[] = [];
  private readonly known = new Map<string, number>();

  private static add(a: Element, b: Element, scale: BigRat = ONE): Element {
    const out = new Map(a);
    for (const [k, v] of b) {
      const sum = bigRatAdd(out.get(k) ?? ZERO, bigRatMul(v, scale));
      if (sum.num === 0n) out.delete(k);
      else out.set(k, sum);
    }
    return out;
  }

  private static constant(c: BigRat): Element {
    return c.num === 0n ? new Map() : new Map([['', c]]);
  }

  private parse(key: string): number[] {
    const p = key === '' ? [] : key.split(',').map(Number);
    while (p.length < this.generators.length) p.push(0);
    return p;
  }

  private static key(p: readonly number[]): string {
    let n = p.length;
    while (n > 0 && p[n - 1] === 0) n--;
    return p.slice(0, n).join(',');
  }

  multiply(a: Element, b: Element): Element {
    let out: Element = new Map();
    for (const [ka, va] of a) {
      for (const [kb, vb] of b) {
        const p = this.parse(ka);
        this.parse(kb).forEach((v, i) => (p[i] += v));
        out = AlgebraicField.add(out, this.normal(p), bigRatMul(va, vb));
      }
    }
    return out;
  }

  /** Reduce a monomial, latest generator first. */
  private normal(p: number[]): Element {
    for (let i = this.generators.length - 1; i >= 0; i--) {
      const g = this.generators[i];
      if (p[i] < g.degree) continue;
      const rest = [...p];
      rest[i] -= g.degree;
      return this.multiply(new Map([[AlgebraicField.key(rest), ONE]]), g.reduction);
    }
    return new Map([[AlgebraicField.key(p), ONE]]);
  }

  private generator(
    id: string,
    degree: number,
    reduction: Element,
    value: { re: number; im: number }
  ): Element {
    let i = this.known.get(id);
    if (i === undefined) {
      i = this.generators.length;
      this.generators.push({ degree, reduction, value });
      this.known.set(id, i);
      const total = this.generators.reduce((n, g) => n * g.degree, 1);
      if (total > MAX_DEGREE) {
        throw new RangeError(`RootReduce: the number needs a field of degree above ${MAX_DEGREE}`);
      }
    }
    const p = new Array<number>(i + 1).fill(0);
    p[i] = 1;
    return new Map([[AlgebraicField.key(p), ONE]]);
  }

  /** A generator with a monic polynomial over the rationals (constant term first). */
  root(id: string, poly: readonly bigint[], value: { re: number; im: number }): Element {
    const d = poly.length - 1;
    const lead: BigRat = { num: poly[d], den: 1n };
    if (d === 1) return AlgebraicField.constant(bigRatDiv({ num: -poly[0], den: 1n }, lead));
    const at = this.known.get(id) ?? this.generators.length;
    const reduction: Element = new Map();
    for (let k = 0; k < d; k++) {
      if (poly[k] === 0n) continue;
      const p = new Array<number>(at + 1).fill(0);
      p[at] = k;
      reduction.set(AlgebraicField.key(p), bigRatNeg(bigRatDiv({ num: poly[k], den: 1n }, lead)));
    }
    return this.generator(id, d, reduction, value);
  }

  value(a: Element): { re: number; im: number } {
    let re = 0;
    let im = 0;
    for (const [k, v] of a) {
      let [x, y] = [Number(v.num) / Number(v.den), 0];
      this.parse(k).forEach((n, i) => {
        const g = this.generators[i].value;
        for (let j = 0; j < n; j++) [x, y] = [x * g.re - y * g.im, x * g.im + y * g.re];
      });
      re += x;
      im += y;
    }
    return { re, im };
  }

  /** The minimal polynomial over the integers, constant term first. */
  minimal(a: Element): bigint[] {
    // The first dependent power of `a` gives a polynomial that vanishes at it.
    const rows: Array<{ pivot: string; row: Element; combo: BigRat[] }> = [];
    let power: Element = AlgebraicField.constant(ONE);
    for (let k = 0; ; k++) {
      let row = power;
      let combo: BigRat[] = [...new Array<BigRat>(k).fill(ZERO), ONE];
      for (const r of rows) {
        const f = row.get(r.pivot);
        if (f === undefined) continue;
        row = AlgebraicField.add(row, r.row, bigRatNeg(f));
        combo = combo.map((c, i) => bigRatSub(c, bigRatMul(f, r.combo[i] ?? ZERO)));
      }
      if (row.size === 0) {
        const at = this.value(a);
        const factors = factorIntegers(toPrimitiveIntegers(combo).ints).filter(
          (f) => f.poly.length > 1
        );
        const size = (p: readonly bigint[]): number => {
          let [re, im, m] = [0, 0, 0];
          for (let i = p.length - 1; i >= 0; i--) {
            const c = Number(p[i]);
            [re, im] = [re * at.re - im * at.im + c, re * at.im + im * at.re];
            m = m * Math.hypot(at.re, at.im) + Math.abs(c);
          }
          return Math.hypot(re, im) / m;
        };
        factors.sort((p, q) => size(p.poly) - size(q.poly));
        return factors[0].poly;
      }
      const [pivot, lead] = [...row][0];
      const inverse = bigRatDiv(ONE, lead);
      rows.push({
        pivot,
        row: AlgebraicField.add(new Map(), row, inverse),
        combo: combo.map((c) => bigRatMul(c, inverse)),
      });
      power = this.multiply(power, a);
    }
  }

  private inverse(a: Element): Element {
    const m = this.minimal(a);
    if (m[0] === 0n) throw new RangeError('RootReduce: division by zero');
    // m0 + m1*a + ... = 0, so 1/a = -(m1 + m2*a + ...)/m0.
    let out: Element = new Map();
    for (let k = m.length - 1; k >= 1; k--) {
      out = AlgebraicField.add(
        this.multiply(out, a),
        AlgebraicField.constant({ num: m[k], den: 1n })
      );
    }
    return AlgebraicField.add(new Map(), out, bigRatDiv(ONE, { num: -m[0], den: 1n }));
  }

  private power(a: Element, n: number): Element {
    if (Math.abs(n) > 4096) throw new RangeError('RootReduce: an exponent is above 4096');
    let base = n < 0 ? this.inverse(a) : a;
    let out = AlgebraicField.constant(ONE);
    for (let k = Math.abs(n); k > 0; k >>= 1) {
      if (k & 1) out = this.multiply(out, base);
      if (k > 1) base = this.multiply(base, base);
    }
    return out;
  }

  /** `exp(i*pi*p/q)` for a reduced fraction. */
  private unity(r: BigRat): Element {
    const order = Number(2n * r.den);
    if (order > 2 * MAX_DEGREE)
      throw new RangeError('RootReduce: the angle has a large denominator');
    const angle = (2 * Math.PI) / order;
    const value = { re: Math.cos(angle), im: Math.sin(angle) };
    const all = [-1n, ...new Array<bigint>(order - 1).fill(0n), 1n];
    const phi = factorIntegers(all)
      .map((f) => f.poly)
      .sort((p, q) => q.length - p.length);
    const primitive = phi.find((p) => {
      let [re, im] = [0, 0];
      for (let i = p.length - 1; i >= 0; i--) {
        [re, im] = [re * value.re - im * value.im + Number(p[i]), re * value.im + im * value.re];
      }
      return Math.hypot(re, im) < 1e-9;
    });
    if (primitive === undefined) throw new RangeError('RootReduce: no cyclotomic factor found');
    const base = this.root(`unity${order}`, primitive, value);
    const n = Number(((r.num % (2n * r.den)) + 2n * r.den) % (2n * r.den));
    return this.power(order === 2 ? AlgebraicField.constant({ num: -1n, den: 1n }) : base, n);
  }

  /** Read an exact constant. */
  read(e: Sx, roots: ReadonlyMap<string, AlgebraicRoot>): Element {
    switch (e.kind) {
      case 'num':
        return AlgebraicField.constant(e.value);
      case 'sym': {
        if (e.name === 'i') return this.root('i', [1n, 0n, 1n], { re: 0, im: 1 });
        const r = roots.get(e.name);
        if (r === undefined) {
          throw new RangeError(`RootReduce: ${e.name} is not an algebraic number`);
        }
        const c = r.poly.map((v) => {
          const s = parseSx(String(v));
          return s.kind === 'num' ? s.value : ZERO;
        });
        const at = complexOf(r.value);
        const own = factorIntegers(toPrimitiveIntegers(c).ints)
          .filter((f) => f.poly.length > 1)
          .map((f) => nearestRoot(f.poly, at, 'RootReduce'))
          .sort((p, q) => distance(complexOf(p.value), at) - distance(complexOf(q.value), at))[0];
        return this.root(own.toString(), own.poly.map(BigInt), complexOf(own.value));
      }
      case 'add':
        return e.terms.reduce<Element>(
          (sum, t) => AlgebraicField.add(sum, this.read(t, roots)),
          new Map()
        );
      case 'mul':
        return e.factors.reduce<Element>(
          (prod, t) => this.multiply(prod, this.read(t, roots)),
          AlgebraicField.constant(ONE)
        );
      case 'pow': {
        const r = sxRational(e.exp);
        if (r === null) throw new RangeError('RootReduce: an exponent is not rational');
        const base = this.read(e.base, roots);
        if (r.den === 1n) return this.power(base, Number(r.num));
        const n = Number(r.den);
        if (n > MAX_DEGREE) throw new RangeError('RootReduce: a root has a large index');
        const at = this.value(base);
        const size = Math.hypot(at.re, at.im) ** (1 / n);
        const angle = Math.atan2(Math.abs(at.im) < 1e-14 * Math.abs(at.re) ? 0 : at.im, at.re) / n;
        const g = this.generator(`${e.base.key}^(1/${n})`, n, base, {
          re: size * Math.cos(angle),
          im: size * Math.sin(angle),
        });
        return this.power(g, Number(r.num));
      }
      case 'call': {
        const turn = sxRational(this.overPi(e.args[0]));
        const half: BigRat = { num: 1n, den: 2n };
        if (turn !== null && (e.fn === 'cos' || e.fn === 'sin')) {
          const angle = e.fn === 'cos' ? turn : bigRatSub(turn, half);
          return AlgebraicField.add(
            AlgebraicField.add(new Map(), this.unity(angle), half),
            this.unity(bigRatNeg(angle)),
            half
          );
        }
        if (turn !== null && e.fn === 'tan') {
          const [s, c] = ['sin', 'cos'].map((fn) =>
            this.read({ ...e, fn, key: `${fn}(${e.args[0].key})` }, roots)
          );
          return this.multiply(s, this.inverse(c));
        }
        throw new RangeError(`RootReduce: ${e.fn}(...) is not an algebraic number here`);
      }
    }
  }

  private overPi(e: Sx): Sx {
    const c = sxCoefficients(e, 'pi');
    if (c === null || c.length !== 2 || sxRational(c[0])?.num !== 0n) return sxSym('none');
    return c[1];
  }
}

/**
 * Reduce an algebraic number to one root of its minimal polynomial (Wolfram `RootReduce`).
 *
 * The number may hold rational numbers, `i`, radicals (also nested ones), `sin`, `cos` and `tan`
 * of rational multiples of `pi`, and `Root([c0, c1, ...], k)`.
 *
 * @param value - Exact constant as text, a number, or a `Root` object
 * @returns The `Root` object of the primitive irreducible integer polynomial of the number. Its
 *   degree is the degree of the number: 1 for a rational number.
 * @throws RangeError when the number is not algebraic in this sense, or needs a field of degree
 *   above 64
 *
 * @example
 * RootReduce('sqrt(2) + sqrt(3)').poly         // => [1, 0, -10, 0, 1]
 * RootReduce('sqrt(5 + 2*sqrt(6)) - sqrt(3)').poly // => [-2, 0, 1]
 * RootReduce('cos(2*pi/7)').poly               // => [-1, -4, 4, 8]
 */
export function RootReduce(value: string | number | AlgebraicRoot): AlgebraicRoot {
  const roots = new Map<string, AlgebraicRoot>();
  let e: Sx;
  if (isRoot(value)) {
    roots.set('root_0', value);
    e = sxSym('root_0');
  } else if (typeof value === 'string') {
    const text = value.replace(
      /\bRoot\(\s*\[([^\]]*)\]\s*,\s*(\d+)\s*\)/g,
      (_, c: string, k: string) => {
        const name = `root_${roots.size}`;
        roots.set(name, Root(c.split(',').map(Number), Number(k)));
        return `(${name})`;
      }
    );
    e = parseSx(text);
  } else if (typeof value === 'number' && Number.isFinite(value)) e = parseSx(String(value));
  else throw new TypeError('RootReduce: the value must be a constant expression or a Root object');
  if (sxHas(e, 'pi') && e.kind === 'sym') throw new RangeError('RootReduce: pi is not algebraic');
  const field = new AlgebraicField();
  const element = field.read(e, roots);
  return nearestRoot(field.minimal(element), field.value(element), 'RootReduce');
}

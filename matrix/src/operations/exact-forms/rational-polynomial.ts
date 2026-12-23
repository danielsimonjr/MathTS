/**
 * Univariate polynomials with rational coefficients (#1704): arithmetic, reading from text and
 * writing to text. The polynomial-matrix normal forms use them.
 *
 * A polynomial is its list of coefficients in ascending order, with no trailing zero. The zero
 * polynomial is the empty list.
 *
 * @packageDocumentation
 */

import { Fraction } from '@danielsimonjr/mathts-core';
import { typeNameOf } from '../special-matrices/matrix-input.js';
import type { EuclideanRing } from './euclidean-forms.js';

/** Ascending rational coefficients with no trailing zero. */
export type RationalPolynomial = readonly Fraction[];

/**
 * An entry of a polynomial matrix: text such as `'x^2 - 1/2'`, a constant, or the list of
 * coefficients in ascending order.
 */
export type PolynomialEntry =
  string | number | bigint | Fraction | readonly (number | bigint | Fraction)[];

/** A matrix of polynomials in one variable. */
export type PolynomialMatrixInput = ReadonlyArray<readonly PolynomialEntry[]>;

const ZERO = /* @__PURE__ */ new Fraction(0n, 1n);
const ONE = /* @__PURE__ */ new Fraction(1n, 1n);

/** The largest exponent that the parser expands. */
const MAX_EXPONENT = 10_000;

function trimmed(p: Fraction[]): Fraction[] {
  while (p.length > 0 && p[p.length - 1].numerator === 0n) p.pop();
  return p;
}

/** The constant polynomial `c`. */
export function constantPolynomial(c: Fraction): RationalPolynomial {
  return c.numerator === 0n ? [] : [c];
}

/** `a + b` */
export function addPolynomials(a: RationalPolynomial, b: RationalPolynomial): RationalPolynomial {
  const out: Fraction[] = [];
  for (let i = 0; i < Math.max(a.length, b.length); i++) {
    out.push(i >= a.length ? b[i] : i >= b.length ? a[i] : a[i].add(b[i]));
  }
  return trimmed(out);
}

/** `c * a` */
export function scaleRationalPolynomial(a: RationalPolynomial, c: Fraction): RationalPolynomial {
  return c.numerator === 0n ? [] : a.map((x) => x.multiply(c));
}

/** `a * b` */
export function multiplyRationalPolynomials(
  a: RationalPolynomial,
  b: RationalPolynomial
): RationalPolynomial {
  if (a.length === 0 || b.length === 0) return [];
  const out = new Array<Fraction>(a.length + b.length - 1).fill(ZERO);
  for (let i = 0; i < a.length; i++) {
    if (a[i].numerator === 0n) continue;
    for (let j = 0; j < b.length; j++) out[i + j] = out[i + j].add(a[i].multiply(b[j]));
  }
  return out;
}

/** The quotient of the division of `a` by `b`, for a nonzero `b`. */
export function rationalPolynomialQuotient(
  a: RationalPolynomial,
  b: RationalPolynomial
): RationalPolynomial {
  const degree = b.length - 1;
  if (a.length < b.length) return [];
  const rest = a.slice();
  const lead = b[degree];
  const q = new Array<Fraction>(a.length - degree).fill(ZERO);
  for (let k = a.length - 1; k >= degree; k--) {
    if (rest[k].numerator === 0n) continue;
    const c = rest[k].divide(lead);
    q[k - degree] = c;
    for (let j = 0; j < degree; j++) {
      rest[k - degree + j] = rest[k - degree + j].subtract(c.multiply(b[j]));
    }
  }
  return trimmed(q);
}

/** The ring of rational polynomials. Canonical means monic. */
export const POLYNOMIAL_RING: EuclideanRing<RationalPolynomial> = {
  zero: [],
  one: [ONE],
  isZero: (a) => a.length === 0,
  subMul: (a, q, b) =>
    q.length === 0 || b.length === 0
      ? a
      : addPolynomials(
          a,
          scaleRationalPolynomial(multiplyRationalPolynomials(q, b), new Fraction(-1n, 1n))
        ),
  quotient: rationalPolynomialQuotient,
  smaller: (a, b) => a.length < b.length,
  normalizingUnit: (a) => [ONE.divide(a[a.length - 1])],
  mul: multiplyRationalPolynomials,
};

/** Read an exact constant. A decimal number is read by its shortest decimal text, as `0.1` = 1/10. */
export function exactConstant(fn: string, x: unknown): Fraction {
  if (x instanceof Fraction) return x;
  if (typeof x === 'bigint') return new Fraction(x, 1n);
  if (typeof x === 'number') {
    if (!Number.isFinite(x)) {
      throw new RangeError(`${fn}: polynomial coefficients must be finite, got ${x}`);
    }
    return Fraction.parse(String(x));
  }
  throw new TypeError(
    `${fn}: a polynomial coefficient must be a number, bigint or Fraction, got ${typeNameOf(x)}`
  );
}

/** Recursive descent over the text of one polynomial in one variable. */
class PolynomialReader {
  private position = 0;
  private readonly tokens: string[];

  constructor(
    private readonly fn: string,
    private readonly text: string,
    private readonly variable: string
  ) {
    this.tokens =
      text
        .replaceAll('**', '^')
        .match(/\d+(?:\.\d*)?(?:[eE][+-]?\d+)?|\.\d+(?:[eE][+-]?\d+)?|[A-Za-z_]\w*|\S/g) ?? [];
  }

  read(): RationalPolynomial {
    const value = this.sum();
    if (this.position < this.tokens.length) this.fail(this.tokens[this.position]);
    return value;
  }

  private fail(token: string | undefined): never {
    throw new SyntaxError(
      `${this.fn}: cannot read "${this.text}" as a polynomial in ${this.variable}` +
        (token === undefined ? ' (unexpected end)' : ` (at "${token}")`)
    );
  }

  private take(token: string): boolean {
    if (this.tokens[this.position] !== token) return false;
    this.position++;
    return true;
  }

  private sum(): RationalPolynomial {
    let value: RationalPolynomial = [];
    let sign = this.take('-') ? -1n : (this.take('+'), 1n);
    for (;;) {
      value = addPolynomials(
        value,
        scaleRationalPolynomial(this.product(), new Fraction(sign, 1n))
      );
      if (this.take('+')) sign = 1n;
      else if (this.take('-')) sign = -1n;
      else return value;
    }
  }

  private product(): RationalPolynomial {
    let value = this.power();
    for (;;) {
      if (this.take('*')) {
        value = multiplyRationalPolynomials(value, this.power());
      } else if (this.take('/')) {
        const divisor = this.power();
        if (divisor.length !== 1) {
          throw new RangeError(
            `${this.fn}: "${this.text}" divides by ${divisor.length === 0 ? 'zero' : 'a polynomial'}; only a nonzero constant divisor gives a polynomial`
          );
        }
        value = scaleRationalPolynomial(value, ONE.divide(divisor[0]));
      } else {
        const next = this.tokens[this.position];
        if (next === undefined || !/^[\w.(]/.test(next)) return value;
        value = multiplyRationalPolynomials(value, this.power());
      }
    }
  }

  private power(): RationalPolynomial {
    const base = this.atom();
    if (!this.take('^')) return base;
    const token = this.tokens[this.position++];
    if (token === undefined || !/^\d+$/.test(token) || Number(token) > MAX_EXPONENT) {
      this.fail(token);
    }
    let value: RationalPolynomial = [ONE];
    let square = base;
    for (let e = Number(token); e > 0; e = Math.floor(e / 2)) {
      if (e % 2 === 1) value = multiplyRationalPolynomials(value, square);
      if (e > 1) square = multiplyRationalPolynomials(square, square);
    }
    return value;
  }

  private atom(): RationalPolynomial {
    const token = this.tokens[this.position++];
    if (token === undefined) this.fail(token);
    if (token === '(') {
      const value = this.sum();
      if (!this.take(')')) this.fail(this.tokens[this.position]);
      return value;
    }
    if (token === '-') return scaleRationalPolynomial(this.power(), new Fraction(-1n, 1n));
    if (token === this.variable) return [ZERO, ONE];
    if (/^[\d.]/.test(token)) return constantPolynomial(Fraction.parse(token));
    this.fail(token);
  }
}

/** Options of the polynomial-matrix functions. */
export interface PolynomialMatrixOptions {
  /** The variable of the polynomials. By default the one name that occurs in the entries, else `'x'`. */
  variable?: string;
  /** Entry form of the result: text (the default), or ascending lists of `Fraction` coefficients. */
  output?: 'string' | 'coefficients';
}

/** A polynomial matrix read from its input. */
export interface ReadPolynomialMatrix {
  rows: number;
  cols: number;
  data: RationalPolynomial[][];
  variable: string;
}

/** Read a matrix of polynomials in one variable. */
export function readPolynomialMatrix(
  fn: string,
  input: unknown,
  options: PolynomialMatrixOptions = {}
): ReadPolynomialMatrix {
  const { output } = options;
  if (output !== undefined && output !== 'string' && output !== 'coefficients') {
    throw new RangeError(`${fn}: output must be 'string' or 'coefficients', got ${String(output)}`);
  }
  if (!Array.isArray(input) || input.some((row) => !Array.isArray(row))) {
    throw new TypeError(`${fn}: expected a matrix as an array of rows`);
  }
  const rowsIn = input as unknown[][];
  const cols = rowsIn.length === 0 ? 0 : rowsIn[0].length;
  if (rowsIn.some((row) => row.length !== cols)) {
    throw new RangeError(`${fn}: matrix rows must have equal length`);
  }
  const names = new Set<string>();
  for (const row of rowsIn) {
    for (const x of row) {
      if (typeof x !== 'string') continue;
      for (const name of x.replace(/\d+(?:\.\d*)?(?:[eE][+-]?\d+)?/g, ' ').match(/[A-Za-z_]\w*/g) ??
        []) {
        names.add(name);
      }
    }
  }
  let variable = options.variable;
  if (variable === undefined) {
    if (names.size > 1) {
      throw new RangeError(
        `${fn}: the entries hold more than one variable (${[...names].join(', ')})`
      );
    }
    variable = names.size === 1 ? [...names][0] : 'x';
  } else if (typeof variable !== 'string' || !/^[A-Za-z_]\w*$/.test(variable)) {
    throw new TypeError(`${fn}: variable must be a name, got ${String(variable)}`);
  }
  const symbol = variable;
  const data = rowsIn.map((row) =>
    row.map((x): RationalPolynomial => {
      if (typeof x === 'string') return new PolynomialReader(fn, x, symbol).read();
      if (Array.isArray(x)) return trimmed(x.map((c: unknown) => exactConstant(fn, c)));
      return constantPolynomial(exactConstant(fn, x));
    })
  );
  return { rows: data.length, cols, data, variable };
}

/** Write a polynomial as text, highest power first: `'x^2 - 3/2*x + 1'`. */
export function formatPolynomial(p: RationalPolynomial, variable: string): string {
  if (p.length === 0) return '0';
  let text = '';
  for (let k = p.length - 1; k >= 0; k--) {
    const { numerator, denominator } = p[k];
    if (numerator === 0n) continue;
    const negative = numerator < 0n;
    text += text === '' ? (negative ? '-' : '') : negative ? ' - ' : ' + ';
    const size = negative ? -numerator : numerator;
    const magnitude = denominator === 1n ? `${size}` : `${size}/${denominator}`;
    const symbol = k === 0 ? '' : k === 1 ? variable : `${variable}^${k}`;
    if (symbol === '') text += magnitude;
    else text += magnitude === '1' ? symbol : `${magnitude}*${symbol}`;
  }
  return text;
}

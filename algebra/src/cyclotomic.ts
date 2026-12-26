import { Fraction, FRACTION_ZERO, FRACTION_ONE, isFraction } from '@danielsimonjr/mathts-core';

type Scalar = Fraction | bigint;
type Operand = CyclotomicNumber | Scalar;

/** Keep Galois products and reductions bounded for small character tables. */
function checkOrder(n: number): void {
  if (!Number.isInteger(n) || n < 1 || n > 128)
    throw new RangeError('Cyclotomic order must be between 1 and 128');
}

/** Return the distinct prime powers dividing n, with their primes. */
function factors(n: number): [number, number][] {
  const result: [number, number][] = [];
  for (let p = 2; p <= n; p++) {
    if (n % p) continue;
    let power = 1;
    while (n % p === 0) {
      n /= p;
      power *= p;
    }
    result.push([p, power]);
  }
  return result;
}

/**
 * Coordinates in Q(zeta_n), zeta_n = exp(2 pi i/n). The input starts at power zero.
 * For each p^e exactly dividing n, omit exponents whose residue modulo p^e
 * is in the last p^(e-1) positions. This leaves phi(n) independent powers.
 */
export class CyclotomicNumber {
  readonly order: number;
  readonly coefficients: readonly Fraction[];

  constructor(order: number, coefficients: readonly Scalar[]) {
    checkOrder(order);
    this.order = order;
    const c = Array<Fraction>(order).fill(FRACTION_ZERO);
    for (let i = 0; i < coefficients.length; i++) {
      const x = coefficients[i];
      if (typeof x !== 'bigint' && !isFraction(x))
        throw new TypeError('Expected bigint or Fraction coefficients');
      c[i % order] = c[i % order].add(typeof x === 'bigint' ? new Fraction(x) : x);
    }
    for (const [p, power] of factors(order)) {
      // Among the p exponents i+j*n/p precisely one falls in the omitted
      // block. Their roots sum to zero. Other prime-power residues stay fixed.
      for (let i = 0; i < order; i++) {
        if (i % power < power - power / p || c[i].numerator === 0n) continue;
        for (let j = 1; j < p; j++) {
          const k = (i + j * (order / p)) % order;
          c[k] = c[k].sub(c[i]);
        }
        c[i] = FRACTION_ZERO;
      }
    }
    this.coefficients = Object.freeze(c);
    Object.freeze(this);
  }

  /** A signed integer power of the distinguished n-th root of unity. */
  static root(order: number, power = 1): CyclotomicNumber {
    checkOrder(order);
    if (!Number.isSafeInteger(power)) throw new RangeError('Expected a safe integer exponent');
    const k = ((power % order) + order) % order;
    return new CyclotomicNumber(order, [...Array<bigint>(k).fill(0n), 1n]);
  }

  /** Embed in a larger field via zeta_n = zeta_m^(m/n). */
  embed(order: number): CyclotomicNumber {
    checkOrder(order);
    if (order % this.order !== 0)
      throw new RangeError('Target order must be a multiple of the source');
    if (order === this.order) return this;
    const c = Array<Fraction>(order).fill(FRACTION_ZERO);
    this.coefficients.forEach((x, i) => {
      c[i * (order / this.order)] = x;
    });
    return new CyclotomicNumber(order, c);
  }

  /** Rational value when the nonconstant coordinates vanish. */
  rational(): Fraction | null {
    return this.coefficients.some((x, i) => i !== 0 && x.numerator !== 0n)
      ? null
      : this.coefficients[0];
  }

  private operand(other: Operand): CyclotomicNumber {
    if (!(other instanceof CyclotomicNumber)) return new CyclotomicNumber(this.order, [other]);
    if (other.order !== this.order)
      throw new RangeError('Embed both operands in the same cyclotomic field');
    return other;
  }

  /** Exact equality in the same field. */
  equals(other: Operand): boolean {
    const b = this.operand(other);
    return this.coefficients.every((x, i) => x.equals(b.coefficients[i]));
  }

  /** Sum with a scalar or another element of this field. */
  add(other: Operand): CyclotomicNumber {
    const b = this.operand(other);
    return new CyclotomicNumber(
      this.order,
      this.coefficients.map((x, i) => x.add(b.coefficients[i]))
    );
  }

  /** Subtract a scalar or another element of this field. */
  sub(other: Operand): CyclotomicNumber {
    const b = this.operand(other);
    return new CyclotomicNumber(
      this.order,
      this.coefficients.map((x, i) => x.sub(b.coefficients[i]))
    );
  }

  /** Multiply and reduce powers modulo the order. */
  mul(other: Operand): CyclotomicNumber {
    const b = this.operand(other);
    const c = Array<Fraction>(this.order).fill(FRACTION_ZERO);
    for (const [i, x] of this.coefficients.entries()) {
      if (x.numerator === 0n) continue;
      for (const [j, y] of b.coefficients.entries()) {
        if (y.numerator === 0n) continue;
        const k = (i + j) % this.order;
        c[k] = c[k].add(x.mul(y));
      }
    }
    return new CyclotomicNumber(this.order, c);
  }

  /** Apply the automorphism zeta_n -> zeta_n^k for k coprime to n. */
  galois(k: number): CyclotomicNumber {
    if (!Number.isSafeInteger(k) || factors(this.order).some(([p]) => k % p === 0))
      throw new RangeError('Expected an exponent coprime to the order');
    const step = ((k % this.order) + this.order) % this.order;
    const c = Array<Fraction>(this.order).fill(FRACTION_ZERO);
    this.coefficients.forEach((x, i) => {
      c[(i * step) % this.order] = x;
    });
    return new CyclotomicNumber(this.order, c);
  }

  /** Complex conjugation in the specified embedding. */
  conjugate(): CyclotomicNumber {
    return this.galois(-1);
  }

  /** Invert via the product of nonidentity conjugates divided by the rational norm. */
  inverse(): CyclotomicNumber {
    const scalar = this.rational();
    if (scalar) {
      if (scalar.numerator === 0n) throw new RangeError('Division by zero in a cyclotomic field');
      return new CyclotomicNumber(this.order, [scalar.inverse()]);
    }
    let product = new CyclotomicNumber(this.order, [FRACTION_ONE]);
    const primes = factors(this.order);
    for (let k = 2; k < this.order; k++) {
      if (primes.every(([p]) => k % p !== 0)) product = product.mul(this.galois(k));
    }
    const norm = product.mul(this).rational();
    if (!norm) throw new Error('Expected a rational cyclotomic norm');
    return product.mul(norm.inverse());
  }

  /** Exact division by a nonzero scalar or field element. */
  div(other: Operand): CyclotomicNumber {
    return this.mul(this.operand(other).inverse());
  }
}

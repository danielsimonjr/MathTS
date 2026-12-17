import { describe, it, expect } from 'vitest';
import {
  bellNumbers,
  bignumber,
  carmichaelLambda,
  catalan,
  combinations,
  combinationsWithRep,
  composition,
  divisorSigma,
  divisors,
  doubleFactorial,
  eulerPhi,
  factorial,
  fallingFactorial,
  fibonacci,
  fraction,
  gamma,
  harmonicNumber,
  integerDigits,
  invmod,
  isPrime,
  jacobiSymbol,
  lgamma,
  lucas,
  mean,
  moebiusMu,
  nextPrime,
  partitions,
  permutations,
  pow,
  prime,
  primeFactors,
  primePi,
  risingFactorial,
  stirlingS2,
  subfactorial,
} from '@danielsimonjr/mathts-functions';
import { BigNumber, Fraction } from '@danielsimonjr/mathts-core';

/**
 * #1860 work package A: an exact input keeps an exact result type in the combinatorics and
 * number-theory functions. A bigint gives a bigint, an integer Fraction gives a Fraction, at every
 * size; a number stays a number. The references are computed here by independent BigInt loops
 * (recurrences, products, the Bell triangle), or are known closed forms.
 */

/** n! by a plain loop. */
function factorialRef(n: number): bigint {
  let r = 1n;
  for (let i = 2n; i <= BigInt(n); i++) r *= i;
  return r;
}

/** C(n, k) by Pascal's rule on one row. */
function binomialRef(n: number, k: number): bigint {
  const row: bigint[] = [1n];
  for (let m = 1; m <= n; m++) {
    row.push(0n);
    for (let i = m; i >= 1; i--) row[i] += row[i - 1];
  }
  return row[k];
}

/** S(n, k) by S(m, i) = i S(m - 1, i) + S(m - 1, i - 1). */
function stirlingRef(n: number, k: number): bigint {
  let row: bigint[] = [1n];
  for (let m = 1; m <= n; m++) {
    const next: bigint[] = [0n];
    for (let i = 1; i <= m; i++) next[i] = BigInt(i) * (row[i] ?? 0n) + row[i - 1];
    row = next;
  }
  return row[k];
}

/** B(n) as the sum of the Stirling numbers of row n. */
function bellRef(n: number): bigint {
  let sum = 0n;
  for (let k = 0; k <= n; k++) sum += stirlingRef(n, k);
  return sum;
}

const isFraction = (v: unknown): v is Fraction => v instanceof Fraction;
const frac = (n: bigint, d = 1n): Fraction => new Fraction(n, d);

describe('#1860 factorial and permutations keep the exact type', () => {
  it('a bigint gives the exact n!', () => {
    expect(factorial(5n)).toBe(120n);
    expect(factorial(30n)).toBe(factorialRef(30));
    expect(factorial(0n)).toBe(1n);
    expect(String(factorial(1000n))).toBe(factorialRef(1000).toString());
    expect(permutations(30n)).toBe(factorialRef(30));
  });

  it('an integer Fraction gives the exact Fraction', () => {
    const r = factorial(fraction(20)) as unknown;
    expect(isFraction(r) && r.equals(frac(factorialRef(20)))).toBe(true);
    const p = permutations(fraction(6), fraction(2)) as unknown;
    expect(isFraction(p) && p.equals(frac(30n))).toBe(true);
  });

  it('a non-integer Fraction has the irrational value gamma(n + 1), a number', () => {
    // 2.5! = gamma(3.5) = 15 sqrt(pi) / 8 = 3.32335097044784255...
    expect(factorial(fraction(5, 2)) as number).toBeCloseTo(3.3233509704478426, 13);
    expect(permutations(fraction(5, 2)) as number).toBeCloseTo(3.3233509704478426, 13);
  });

  it('two bigints give the exact falling product', () => {
    let ref = 1n;
    for (let i = 0n; i < 20n; i++) ref *= 30n - i;
    expect(permutations(30n, 20n)).toBe(ref);
    // 2^53 + 1 is not a double; the exact product keeps it.
    const big = 2n ** 53n + 1n;
    expect(permutations(big, 2n)).toBe(big * (big - 1n));
  });

  it('domain errors are those of the number rows', () => {
    expect(() => factorial(-1n)).toThrow('Value must be non-negative');
    expect(() => factorial(fraction(-2))).toThrow('Value must be non-negative');
    expect(() => permutations(-1n)).toThrow(RangeError);
    expect(() => permutations(3n, 5n)).toThrow(TypeError);
    expect(() => permutations(fraction(5, 2), 1n)).toThrow(TypeError);
    expect(() => factorial(1_000_001n)).toThrow(RangeError);
  });

  it('numbers keep the number paths, and a number beside an exact value gives a number', () => {
    expect(factorial(5)).toBe(120);
    expect(permutations(5, 2)).toBe(20);
    expect(permutations(6n, 2)).toBe(30);
  });
});

describe('#1860 binomial-type counts keep the exact type', () => {
  it('combinations and combinationsWithRep of bigints are exact', () => {
    expect(combinations(200n, 100n)).toBe(binomialRef(200, 100));
    expect(combinationsWithRep(100n, 50n)).toBe(binomialRef(149, 50));
    const r = combinationsWithRep(fraction(5), fraction(2)) as unknown;
    expect(isFraction(r) && r.equals(frac(15n))).toBe(true);
    expect(combinationsWithRep(5n, 2)).toBe(15);
    expect(() => combinationsWithRep(0n, 2n)).toThrow(TypeError);
    expect(() => combinationsWithRep(fraction(5, 2), 2n)).toThrow(TypeError);
  });

  it('composition of bigints is C(n - 1, k - 1) exactly', () => {
    expect(composition(60n, 30n)).toBe(binomialRef(59, 29));
    expect(composition(5n, 2n)).toBe(4n);
    const r = composition(fraction(5), 2n) as unknown;
    expect(isFraction(r) && r.equals(frac(4n))).toBe(true);
    expect(() => composition(0n, 0n)).toThrow(TypeError);
    expect(() => composition(2n, 5n)).toThrow(TypeError);
  });

  it('stirlingS2 with a Fraction gives the exact Fraction', () => {
    expect(stirlingS2(50n, 25n)).toBe(stirlingRef(50, 25));
    const r = stirlingS2(fraction(50), fraction(25)) as unknown;
    expect(isFraction(r) && r.equals(frac(stirlingRef(50, 25)))).toBe(true);
    // #1872, the mixed-argument rule: a number argument makes the result a number (before: the
    // Fraction 25); a Fraction with a bigint stays exact.
    expect(stirlingS2(fraction(5), 3)).toBe(25);
    const mixed = stirlingS2(fraction(5), 3n) as unknown;
    expect(isFraction(mixed) && mixed.equals(frac(25n))).toBe(true);
    expect(() => stirlingS2(fraction(5, 2), 3n)).toThrow(TypeError);
  });

  it('bellNumbers of a bigint is exact (B(60) has 60 digits)', () => {
    expect(bellNumbers(60n)).toBe(bellRef(60));
    expect(bellNumbers(5n)).toBe(52n);
    const r = bellNumbers(fraction(5)) as unknown;
    expect(isFraction(r) && r.equals(frac(52n))).toBe(true);
    expect(() => bellNumbers(-1n)).toThrow(TypeError);
    expect(() => bellNumbers(fraction(1, 2))).toThrow(TypeError);
  });

  it('catalan of a Fraction is exact', () => {
    expect(catalan(40n)).toBe(binomialRef(80, 40) / 41n);
    const r = catalan(fraction(40)) as unknown;
    expect(isFraction(r) && r.equals(frac(binomialRef(80, 40) / 41n))).toBe(true);
    expect(() => catalan(fraction(5, 2))).toThrow(TypeError);
  });

  it('a collection keeps the type of each element', () => {
    const r = factorial([3n, fraction(4)]) as unknown[];
    expect(r[0]).toBe(6n);
    expect(isFraction(r[1]) && (r[1] as Fraction).equals(frac(24n))).toBe(true);
  });
});

describe('#1860 number theory keeps the exact type', () => {
  it('primeFactors, divisors and divisorSigma of bigints above 2^53', () => {
    const n = 2n ** 70n + 1n;
    const factors = primeFactors(n) as bigint[];
    expect(factors).toEqual([5n, 5n, 29n, 41n, 113n, 7416361n, 47392381n]);
    expect(factors.reduce((a, b) => a * b, 1n)).toBe(n);
    const d = divisors(2n ** 55n) as bigint[];
    expect(d.length).toBe(56);
    expect(d[55]).toBe(2n ** 55n);
    expect(divisorSigma(2n ** 60n)).toBe(2n ** 61n - 1n);
    expect(divisorSigma(12n, 2n)).toBe(210n);
    expect(divisorSigma(12n, 0n)).toBe(6n);
    const f = primeFactors(fraction(12)) as unknown[];
    expect(f.every(isFraction)).toBe(true);
    expect(() => primeFactors(1n)).toThrow('primeFactors requires an integer >= 2');
    expect(() => divisorSigma(0n)).toThrow('divisorSigma requires a positive integer');
    expect(() => divisorSigma(12n, -1n)).toThrow('k must be a non-negative integer');
  });

  it('the multiplicative functions of bigints', () => {
    expect(eulerPhi(10n ** 20n)).toBe(4n * 10n ** 19n);
    expect(carmichaelLambda(2n ** 10n)).toBe(256n);
    expect(carmichaelLambda(15n)).toBe(4n);
    expect(moebiusMu(30n)).toBe(-1n);
    expect(moebiusMu(12n)).toBe(0n);
  });

  it('primes of bigints', () => {
    // The first prime above 2^64 is 2^64 + 13.
    expect(nextPrime(2n ** 64n)).toBe(2n ** 64n + 13n);
    expect(primePi(100n)).toBe(25n);
    expect(prime(10n)).toBe(29n);
    expect(jacobiSymbol(7n, 15n)).toBe(-1n);
    expect(integerDigits(255n, 16n)).toEqual([15n, 15n]);
    expect((integerDigits(2n ** 70n) as bigint[]).join('')).toBe(String(2n ** 70n));
  });

  it('isPrime of a large bigint is fast, and a non-integer Fraction is not prime', () => {
    const start = performance.now();
    expect(isPrime(2n ** 89n - 1n)).toBe(true); // a Mersenne prime
    expect(isPrime(2n ** 89n + 1n)).toBe(false); // divisible by 3
    expect(isPrime(2n ** 61n - 1n)).toBe(true);
    expect(performance.now() - start).toBeLessThan(2000);
    expect(isPrime(fraction(7, 2))).toBe(false);
    expect(isPrime(fraction(7))).toBe(true);
  });

  it('invmod with a Fraction', () => {
    const r = invmod(fraction(3), fraction(7)) as unknown;
    expect(isFraction(r) && r.equals(frac(5n))).toBe(true);
    expect(Number.isNaN(invmod(fraction(2), fraction(4)) as number)).toBe(true);
  });
});

describe('#1860 integer sequences keep the exact type', () => {
  it('fibonacci, lucas, partitions, subfactorial, doubleFactorial', () => {
    let a = 0n;
    let b = 1n;
    for (let i = 0; i < 300; i++) [a, b] = [b, a + b];
    expect(fibonacci(300n)).toBe(a);
    expect(lucas(300n)).toBe(2n * b - a);
    const p: bigint[] = new Array<bigint>(501).fill(0n);
    p[0] = 1n;
    for (let k = 1; k <= 500; k++) for (let i = k; i <= 500; i++) p[i] += p[i - k];
    expect(partitions(500n)).toBe(p[500]);
    let d = 1n;
    for (let m = 1n; m <= 30n; m++) d = m * d + (m % 2n === 0n ? 1n : -1n);
    expect(subfactorial(30n)).toBe(d);
    let df = 1n;
    for (let k = 301n; k >= 2n; k -= 2n) df *= k;
    expect(doubleFactorial(301n)).toBe(df);
    expect(doubleFactorial(-1n)).toBe(1n);
    expect(() => doubleFactorial(-2n)).toThrow('doubleFactorial requires an integer >= -1');
    expect(() => fibonacci(fraction(5, 2))).toThrow('fibonacci requires a non-negative integer');
  });

  it('harmonic numbers and rational rising and falling factorials are exact Fractions', () => {
    const h = harmonicNumber(10n) as Fraction;
    expect(h.equals(frac(7381n, 2520n))).toBe(true);
    const rf = risingFactorial(fraction(1, 2), 3n) as Fraction;
    expect(rf.equals(frac(15n, 8n))).toBe(true);
    expect(risingFactorial(3n, 4n)).toBe(360n);
    expect(fallingFactorial(5n, 3n)).toBe(60n);
    const ff = fallingFactorial(fraction(1, 2), 3n) as Fraction;
    expect(ff.equals(frac(3n, 8n))).toBe(true);
    expect(() => fallingFactorial(5n, -1n)).toThrow(
      'fallingFactorial requires a non-negative integer for n'
    );
  });
});

describe('#1860 mean, pow and lgamma of exact values', () => {
  it('the mean of bigints is the exact rational', () => {
    const m = mean([1n, 2n]) as unknown;
    expect(isFraction(m) && m.equals(frac(3n, 2n))).toBe(true);
    expect((mean(1n, 2n, 4n) as Fraction).equals(frac(7n, 3n))).toBe(true);
    const along = mean(
      [
        [1n, 2n],
        [3n, 5n],
      ],
      0
    ) as Fraction[];
    expect(along[0].equals(frac(2n)) && along[1].equals(frac(7n, 2n))).toBe(true);
    // 2^60 + 1 and 2^60 + 2: the mean is not a double.
    const big = mean([2n ** 60n + 1n, 2n ** 60n + 2n]) as Fraction;
    expect(big.equals(frac(2n ** 61n + 3n, 2n))).toBe(true);
    // A number among the values keeps the number result.
    expect(mean([1n, 2])).toBe(1.5);
  });

  it('a negative bigint exponent is a RangeError that names the Fraction form (#1872)', () => {
    // #1872: pow of two bigints is a bigint for every exponent value; before, a negative exponent
    // returned the Fraction 1/25, a type that depended on the sign of the exponent. The exact
    // rational is pow(fraction(a), b).
    expect(() => pow(5n, -2n)).toThrow(/pow\(fraction\(5\), -2\)/);
    expect((pow(fraction(5), -2n) as Fraction).equals(frac(1n, 25n))).toBe(true);
    expect((pow(fraction(-2), -3n) as Fraction).equals(frac(-1n, 8n))).toBe(true);
    expect(pow(5n, 2n)).toBe(25n);
    expect(() => pow(0n, -1n)).toThrow(RangeError);
  });

  it('lgamma of a Fraction is the number, of a BigNumber the BigNumber at the precision', () => {
    expect(lgamma(fraction(5))).toBeCloseTo(Math.log(24), 14);
    const two = lgamma(bignumber(2)) as unknown;
    expect(two instanceof BigNumber && two.isZero()).toBe(true);
    // ln(gamma(1/2)) = ln(pi) / 2 = 0.57236494292470008707171367567652935582364740645765578...
    const half = lgamma(bignumber(0.5)) as BigNumber;
    expect(half.toString().slice(0, 52)).toBe(
      '0.57236494292470008707171367567652935582364740645765'
    );
    expect((lgamma(bignumber(-3)) as BigNumber).toString()).toBe('Infinity');
  });

  it('gamma stays the analytic function: a number for a bigint (decision of #1860)', () => {
    // Gamma is the special function with poles at 0, -1, ..., which a bigint cannot hold; its
    // number result follows scipy.special.gamma and Python math.gamma. factorial is the exact
    // counting function.
    expect(gamma(5n)).toBe(24);
  });
});

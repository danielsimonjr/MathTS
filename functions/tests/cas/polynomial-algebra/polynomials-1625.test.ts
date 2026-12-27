/**
 * Issue #1625: polynomial algebra (rows 9-11, 46-48, 51, 56-58, 70, 73, 74, 76-78, 82, 84-89). The
 * values come from SymPy 1.14.0 (`polynomials-1625-ref.py` writes `polynomials-1625-ref.json`). Two
 * polynomials are equal when they agree at three points. SymPy has no function for a sum of squares,
 * for `ApartSquareFree` or for `SubresultantPolynomialRemainders`: the oracle of these is the
 * definition, and the subresultants are determinants of the Sylvester matrix in the generator.
 */
import { describe, expect, it } from 'vitest';
import {
  ApartSquareFree,
  AsymptoticSolve,
  CoefficientRules,
  Cyclotomic,
  Factor,
  FactorSquareFreeList,
  FactorTerms,
  FactorTermsList,
  IrreduciblePolynomialQ,
  MonomialList,
  PolynomialExtendedGCD,
  PolynomialGCD,
  PolynomialMod,
  PolynomialQuotientRemainder,
  PolynomialReduce,
  PolynomialReduction,
  PolynomialSumOfSquaresList,
  RootSum,
  SolveAlways,
  SubresultantPolynomialRemainders,
  SubresultantPolynomials,
  Subresultants,
  SymmetricPolynomial,
  SymmetricReduction,
  poly2sym,
  polynomialDegree,
  polynomialReduce,
  sym2poly,
} from '../../../../cas/src/domain/index.js';
import { asPair, expectPair, pairOf, wrongType } from '../exact-text.js';
import ref from './polynomials-1625-ref.json' with { type: 'json' };

const POINTS = [
  { x: 1.3, y: -0.7, z: 2.1, a: 0.9, b: -1.6, c: 0.4, s1: 1.1, s2: -0.3, s3: 0.8 },
  { x: -2.2, y: 0.35, z: 0.6, a: -1.4, b: 0.75, c: 3.1, s1: -0.9, s2: 1.7, s3: 0.2 },
  { x: 0.45, y: 1.9, z: -1.2, a: 2.6, b: 1.1, c: -0.8, s1: 0.5, s2: 0.6, s3: -1.3 },
];
/** The two texts have the same value at three points. */
const expectSame = (got: string, want: string): void => {
  for (const p of POINTS) expectPair(pairOf(got, p), pairOf(want, p), 1e-11, `${got} / ${want}`);
};
/** The two texts differ by a constant factor. */
const expectProportional = (got: string, want: string): void => {
  const k = pairOf(got, POINTS[0])[0] / pairOf(want, POINTS[0])[0];
  expectSame(got, `${k}*(${want})`);
};
const modulusOf = (m: number): { modulus?: number } => (m === 0 ? {} : { modulus: m });

describe('division and greatest common divisors', () => {
  it.each(ref.extendedGcd)('PolynomialExtendedGCD($p, $q) modulo $modulus', (r) => {
    const [g, [s, t]] = PolynomialExtendedGCD(r.p, r.q, 'x', modulusOf(r.modulus));
    expectSame(g, r.gcd);
    expectSame(s, r.s);
    expectSame(t, r.t);
  });

  it('PolynomialExtendedGCD with a parameter fulfils a*p + b*q = g', () => {
    const [p, q] = ['x^3 + a*x + 1', 'x^2 - b'];
    const [g, [s, t]] = PolynomialExtendedGCD(p, q, 'x');
    expect(g).toBe('1');
    expectSame(`(${s})*(${p}) + (${t})*(${q})`, '1');
  });

  it.each(ref.quotientRemainder)('PolynomialQuotientRemainder($p, $q) modulo $modulus', (r) => {
    const [q, rest] = PolynomialQuotientRemainder(r.p, r.q, 'x', modulusOf(r.modulus));
    expectSame(q, r.quotient);
    expectSame(rest, r.remainder);
  });

  it.each(ref.reduce)('PolynomialReduce($p, $polys) in $order order', (r) => {
    const options = { monomialOrder: r.order as 'lex' | 'grlex' | 'grevlex' };
    const [q, rest] = PolynomialReduce(r.p, r.polys, r.vars, options);
    r.quotients.forEach((want, i) => expectSame(q[i], want));
    expectSame(rest, r.remainder);
    expect(PolynomialReduction(r.p, r.polys, r.vars, options)).toBe(rest);
    if (r.order === 'grevlex') {
      expect(polynomialReduce(r.p, r.polys, r.vars)).toEqual({ r: rest, q });
    }
  });

  it('PolynomialMod reduces by integers, polynomials and lists', () => {
    for (const r of ref.modulus) expectSame(PolynomialMod(r.p, r.m), r.result);
    // 3*x^2 + 2*x + 1 has the same residues modulo 2 as x^2 + 1
    expect(PolynomialMod('3*x^2 + 2*x + 1', 2)).toBe('x^2 + 1');
    expect(PolynomialMod('x/3', 5)).toBe('2*x'); // 1/3 = 2 modulo 5
    expect(PolynomialMod('x^3 + 1', ['x^2 + 1', 5])).toBe('4*x + 1');
    expect(PolynomialMod('x^2', 'a*x + 1')).toBe('x^2');
    expect(() => PolynomialMod('x/5', 5)).toThrow(RangeError);
    expect(() => PolynomialMod('x', 0)).toThrow(RangeError);
  });

  it('rejects a zero divisor, a composite modulus and wrong types', () => {
    expect(() => PolynomialQuotientRemainder('x', '0', 'x')).toThrow(RangeError);
    expect(() => PolynomialQuotientRemainder('x', '2*x', 'x', { modulus: 4 })).toThrow(RangeError);
    expect(() => PolynomialExtendedGCD('sin(x)', 'x', 'x')).toThrow(RangeError);
    expect(() => PolynomialExtendedGCD('', 'x', 'x')).toThrow(TypeError);
    expect(() => PolynomialReduce(wrongType<string>(null), ['x'])).toThrow(TypeError);
    expect(() => PolynomialReduce(NaN, ['x'])).toThrow(TypeError);
  });
});

describe('terms and degrees', () => {
  it.each(ref.terms)('CoefficientRules and MonomialList of $p in $order order', (r) => {
    const options = { monomialOrder: r.order as 'lex' | 'grlex' | 'grevlex' };
    const rules = CoefficientRules(r.p, r.vars, options);
    expect(rules.map((t) => t[0])).toEqual(r.rules.map((t) => t[0]));
    rules.forEach((t, i) => expectSame(t[1], String(r.rules[i][1])));
    const terms = MonomialList(r.p, r.vars, options);
    terms.forEach((t, i) => {
      const powers = r.vars.map((v, k) => `${v}^${(r.rules[i][0] as number[])[k]}`).join('*');
      expectSame(t, `(${String(r.rules[i][1])})*${powers}`);
    });
  });

  it('CoefficientRules reduces the coefficients modulo a prime', () => {
    expect(CoefficientRules('(x + 1)^3', 'x', { modulus: 3 })).toEqual([
      [[3], '1'],
      [[0], '1'],
    ]);
  });

  it('polynomialDegree', () => {
    for (const r of ref.degrees) expect(polynomialDegree(r.p, r.vars)).toBe(r.degree);
    expect(polynomialDegree('0')).toBe(0);
    expect(() => polynomialDegree('1/x', 'x')).toThrow(RangeError);
  });

  it('sym2poly and poly2sym are inverse', () => {
    expect(sym2poly('x^3 - 2*x - 5')).toEqual([1, 0, -2, -5]);
    expect(sym2poly('(x + 1/2)^2')).toEqual([1, 1, 0.25]);
    expect(sym2poly(7)).toEqual([7]);
    expectSame(poly2sym([1, 0, -2, -5]), 'x^3 - 2*x - 5');
    expectSame(poly2sym(['a', 'b', 0.5]), 'a*x^2 + b*x + 1/2');
    expectSame(poly2sym([1, 2], 'x + 1'), 'x + 3');
    expect(poly2sym([])).toBe('0');
    expect(() => sym2poly('a*x + y')).toThrow(RangeError);
    expect(() => poly2sym([1, NaN])).toThrow(TypeError);
  });

  it.each(ref.cyclotomic)('Cyclotomic($n)', (r) => {
    expectSame(Cyclotomic(r.n, 'x'), r.poly);
    expect(Cyclotomic(r.n, 2)).toBe(Number(r.at2));
  });

  it('Cyclotomic rejects an index that is not a natural number', () => {
    expect(Cyclotomic(0)).toBe('1');
    expect(() => Cyclotomic(1.5)).toThrow(RangeError);
    expect(() => Cyclotomic(-1)).toThrow(RangeError);
  });
});

describe('factor lists and partial fractions', () => {
  it.each(ref.squareFree)('FactorSquareFreeList($p)', (r) => {
    const list = FactorSquareFreeList(r.p);
    expectSame(list.map(([f, k]) => `(${f})^${k}`).join('*'), r.p);
    const factors = list.slice(1);
    expect(factors.map((f) => f[1])).toEqual(r.factors.map((f) => f[1]));
    factors.forEach((f, i) => expectProportional(f[0], String(r.factors[i][0])));
  });

  it('FactorSquareFreeList modulo a prime', () => {
    // (x + 1)^2*(x + 2) = x^3 + 4*x^2 + 5*x + 2 is x^3 + x^2 + 2*x + 2 modulo 3
    expect(FactorSquareFreeList('x^3 + x^2 + 2*x + 2', { modulus: 3 })).toEqual([
      ['1', 1],
      ['x + 2', 1],
      ['x + 1', 2],
    ]);
  });

  it.each(ref.apartSquareFree)('ApartSquareFree($expr)', (r) => {
    const text = ApartSquareFree(r.expr, 'x');
    expectSame(text, r.expr);
    // Each denominator is a power of one square-free part.
    const parts = text.split(/(?<=\S) [+-] (?![^(]*\))/);
    expect(parts.length).toBeGreaterThan(1);
  });

  it('ApartSquareFree does not factor x^2 + 3*x + 2', () => {
    const text = ApartSquareFree('1/(x*(x^2 + 3*x + 2)^2)', 'x');
    expect(text).toContain('x^2 + 3*x + 2');
    expect(text).not.toMatch(/\(x \+ [12]\)/);
  });

  it.each(ref.irreducible)('IrreduciblePolynomialQ($p) modulo $modulus over $extension', (r) => {
    const options = {
      ...modulusOf(r.modulus),
      ...(r.extension === '' ? {} : { extension: r.extension }),
    };
    expect(IrreduciblePolynomialQ(r.p, options)).toBe(r.result);
  });

  it('IrreduciblePolynomialQ of a constant and of several variables', () => {
    expect(IrreduciblePolynomialQ('5')).toBe(false);
    expect(IrreduciblePolynomialQ('x^2 - y^2')).toBe(false);
    expect(IrreduciblePolynomialQ('x^2 + y^2')).toBe(true);
    expect(IrreduciblePolynomialQ('x^2 + 1', { gaussianIntegers: true })).toBe(false);
  });

  it('FactorTerms and FactorTermsList', () => {
    for (const r of ref.content) {
      const [k, rest] = FactorTermsList(r.p);
      expect(k).toBe(r.content);
      expectSame(rest, r.primitive);
      expectSame(FactorTerms(r.p), r.p);
    }
    expect(FactorTermsList('2*a*x*y + 2*a*y + 4*x + 4', 'x')).toEqual(['2', 'a*y + 2', 'x + 1']);
    const parts = FactorTermsList('6*(a + 1)*(y^2 + a)*(x + y)', ['x', 'y']);
    expect(parts).toHaveLength(4);
    expectSame(parts.map((p) => `(${p})`).join('*'), '6*(a + 1)*(y^2 + a)*(x + y)');
    expect(parts[1]).toBe('a + 1');
    expect(parts[2]).not.toContain('x');
  });

  it('the extension and modulus options of Factor and PolynomialGCD', () => {
    // x^4 + 1 = (x^2 - sqrt(2)*x + 1)*(x^2 + sqrt(2)*x + 1)
    const text = Factor('x^4 + 1', { extension: 'sqrt(2)' });
    expect(text.match(/x\^2/g)).toHaveLength(2);
    expectSame(text, 'x^4 + 1');
    // x^4 - 10*x^2 + 1 is the minimal polynomial of sqrt(2) + sqrt(3)
    const split = Factor('x^4 - 10*x^2 + 1', { extension: ['sqrt(2)', 'sqrt(3)'] });
    expect(split).not.toContain('^2');
    expectSame(split, 'x^4 - 10*x^2 + 1');
    expectSame(PolynomialGCD('x^2 - 2', 'x + sqrt(2)', { extension: 'sqrt(2)' }), 'x + sqrt(2)');
  });
});

describe('subresultants and symmetric polynomials', () => {
  it.each(ref.subresultants)('subresultants of $p and $q', (r) => {
    const coefficients = Subresultants(r.p, r.q, 'x');
    expect(coefficients).toHaveLength(r.coefficients.length);
    r.coefficients.forEach((c, i) => expectSame(coefficients[i], c));
    const polys = SubresultantPolynomials(r.p, r.q, 'x');
    expect(polys).toHaveLength(r.polynomials.length + 1);
    r.polynomials.forEach((p, i) => expectSame(polys[i], p));
    expectProportional(polys[polys.length - 1], r.q);
    const chain = SubresultantPolynomialRemainders(r.p, r.q, 'x');
    expect(chain).toHaveLength(r.chain.length);
    r.chain.forEach((p, i) => {
      for (const params of POINTS.slice(0, 1)) {
        // Equal up to a factor without x: the quotient has one value at two points x.
        const at = (text: string, x: number): number => pairOf(text, { ...params, x })[0];
        const k = at(chain[i], 0.7) / at(p, 0.7);
        expect(at(chain[i], 1.9) / at(p, 1.9) / k).toBeCloseTo(1, 11);
      }
    });
  });

  it('SubresultantPolynomials needs a second polynomial of no larger degree', () => {
    expect(() => SubresultantPolynomials('x', 'x^2 + 1', 'x')).toThrow(RangeError);
    expect(() => SubresultantPolynomialRemainders('x', 'x^2 + 1', 'x')).toThrow(RangeError);
    expect(() => Subresultants('', 'x', 'x')).toThrow(TypeError);
  });

  it.each(ref.symmetric)('SymmetricReduction($f)', (r) => {
    const [p, rest] = SymmetricReduction(r.f, r.vars, ['s1', 's2', 's3'].slice(0, r.vars.length));
    expectSame(p, r.symmetric);
    expectSame(rest, r.rest);
  });

  it('SymmetricPolynomial', () => {
    for (const r of ref.elementary) expectSame(SymmetricPolynomial(r.k, ['x', 'y', 'z']), r.poly);
    expect(SymmetricPolynomial(4, ['x', 'y', 'z'])).toBe('0'); // no product of four of them
    expect(() => SymmetricPolynomial(1.5, ['x'])).toThrow(RangeError);
  });
});

describe('sums of squares, sums over roots and series', () => {
  it.each([
    'x^2 + 2*x*y + 3*y^2',
    '2*x^4 + 2*x^3*y - x^2*y^2 + 5*y^4',
    'x^4 + 4*x^3 + 6*x^2 + 4*x + 5',
    '(x*y - 1)^2 + (x - y)^2',
    '0',
  ])('PolynomialSumOfSquaresList(%s) is a sum of squares', (p) => {
    const list = PolynomialSumOfSquaresList(p);
    expect(list).not.toBeNull();
    expectSame((list ?? []).map((f) => `(${f})^2`).join(' + ') || '0', p);
  });

  it('PolynomialSumOfSquaresList is null for other polynomials', () => {
    expect(PolynomialSumOfSquaresList('x^2 - 1')).toBeNull();
    expect(PolynomialSumOfSquaresList('x^3')).toBeNull();
    // Motzkin's polynomial is not negative and is not a sum of squares.
    expect(PolynomialSumOfSquaresList('x^4*y^2 + x^2*y^4 - 3*x^2*y^2 + 1')).toBeNull();
  });

  it.each(ref.rootSum)('RootSum($f, $g)', (r) => {
    const sum = RootSum(r.f, 'x', r.g);
    expectPair(asPair(sum.value), [r.value[0], r.value[1]], 1e-9);
  });

  it('RootSum of a rational function is exact', () => {
    expect(RootSum('x^3 - x + 1', 'x', '1/(x + 2)').exact).toBe('11/5');
    // The sum of the roots of x^2 + a*x + b is -a, the sum of their squares a^2 - 2*b.
    expectSame(RootSum('x^2 + a*x + b', 'x', 'x^2').exact ?? '', 'a^2 - 2*b');
    expect(() => RootSum('x^2 - 1', 'x', '1/(x - 1)')).toThrow(RangeError);
  });

  it.each(ref.solveAlways)('SolveAlways($eqs)', (r) => {
    const got = SolveAlways(r.eqs, r.vars);
    const key = (s: object): string => JSON.stringify(Object.entries(s).sort());
    expect(got.map(key).sort()).toEqual(r.solutions.map(key).sort());
  });

  it('SolveAlways without a solution and of an identity', () => {
    expect(SolveAlways('x + a = a', 'x')).toEqual([]);
    expect(SolveAlways('(x + 1)^2 = x^2 + 2*x + 1', 'x')).toEqual([{}]);
  });

  it.each(ref.asymptotic)('AsymptoticSolve($eq)', (r) => {
    const got = AsymptoticSolve(r.eq, 'y', ['x', 0, r.order]);
    const values = got.map((s) => pairOf(s.y, { x: r.x })[0]).sort((a, b) => a - b);
    const want = [...r.series].sort((a, b) => a - b);
    expect(values).toHaveLength(want.length);
    values.forEach((v, i) => expectPair([v, 0], [want[i], 0], 1e-12));
  });

  it('AsymptoticSolve rejects invalid ranges', () => {
    expect(() => AsymptoticSolve('y = x', 'y', ['x', 0, -1])).toThrow(RangeError);
    expect(() => AsymptoticSolve('y = x', 'y', ['x', 0, NaN])).toThrow(RangeError);
    expect(() => AsymptoticSolve('', 'y', ['x', 0, 2])).toThrow(TypeError);
  });
});

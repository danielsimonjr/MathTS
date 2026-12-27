/**
 * Issue #1620: discrete calculus. The values come from the definitions (sums, contour integrals)
 * with mpmath 1.3.0, SymPy 1.14.0 and NumPy 2.5.5; `discrete-1620-ref.py` writes
 * `discrete-1620-ref.json`. `DiscreteShift`, `DiscreteRatio`, `Casoratian`, `FindRepeat` and
 * `FindTransientRepeat` are checked against their definition in the test.
 */
import { describe, expect, it } from 'vitest';
import {
  BilateralZTransform,
  Casoratian,
  ContinuedFractionK,
  DirichletConvolve,
  DirichletTransform,
  DiscreteConvolve,
  DiscreteDelta,
  DiscreteRatio,
  DiscreteShift,
  FindRepeat,
  FindSequenceFunction,
  FindTransientRepeat,
  InverseBilateralZTransform,
  InverseFourierSequenceTransform,
  ListZTransform,
  NorlundB,
  RFixedPoints,
  RStabilityConditions,
  UnilateralDiscreteConvolve,
  UnitStep,
} from '../../../../cas/src/domain/index.js';
import { type Pair, expectPair, pairFrom, pairOf, wrongType } from '../exact-text.js';
import ref from './discrete-1620-ref.json' with { type: 'json' };

const P = ref.parameters;

/** The value at an index; `0/0` and `0*factorial(-1)` next to a zero step count as 0. */
function stepped(text: string, point: Record<string, unknown>): Pair {
  // Split at the signs outside parentheses.
  const terms = [''];
  let depth = 0;
  for (const c of text) {
    depth += c === '(' ? 1 : c === ')' ? -1 : 0;
    if (depth === 0 && terms[terms.length - 1].endsWith(' ') && (c === '+' || c === '-'))
      terms.push('');
    terms[terms.length - 1] += c;
  }
  const parts = terms.map((t) => {
    const steps = [...t.matchAll(/UnitStep\(([^()]*)\)/g)];
    if (steps.some(([, u]) => pairOf(u, point)[0] < 0)) return [0, 0] as const;
    return pairOf(t.replace(/^\+ /, ''), point);
  });
  return parts.reduce<Pair>((s, v) => [s[0] + v[0], s[1] + v[1]], [0, 0]);
}

describe('DiscreteDelta and UnitStep (row 38)', () => {
  it('values', () => {
    expect([-1, 0, 2].map((n) => DiscreteDelta(n))).toEqual([0, 1, 0]);
    expect([DiscreteDelta(0, 0), DiscreteDelta(0, 1)]).toEqual([1, 0]);
    expect([-0.5, 0, 3].map((x) => UnitStep(x))).toEqual([0, 1, 1]);
    expect([UnitStep(1, 2), UnitStep(1, -2)]).toEqual([1, 0]);
    expect(() => DiscreteDelta(wrongType<number>('0'))).toThrow(TypeError);
  });
});

describe('convolutions (rows 37 and 60)', () => {
  it.each(ref.convolve)('$f with $g', ({ f, g, m, values }) => {
    const text = DiscreteConvolve(f, g, 'n', 'm');
    m.forEach((k, i) =>
      expectPair(pairOf(text, { ...P, m: k }), [values[i], 0], 1e-12, `${text} at ${k}`)
    );
  });

  it.each(ref.unilateral)('from 0: $f with $g', ({ f, g, values }) => {
    const text = UnilateralDiscreteConvolve(f, g, 'n', 'm');
    values.forEach((v, m) => {
      // Near 0 a difference of terms of size 1 has an absolute rounding error.
      expect(Math.abs(pairOf(text, { ...P, m })[0] - v)).toBeLessThan(
        1e-12 * Math.max(1, Math.abs(v))
      );
    });
  });

  it('a sum that diverges, and wrong input', () => {
    expect(() => DiscreteConvolve('1', '1', 'n', 'm')).toThrow(RangeError);
    expect(() => DiscreteConvolve('1', '1', '', 'm')).toThrow(TypeError);
  });
});

describe('z-transforms and the Fourier sequence (rows 30, 51, 52, 54)', () => {
  it.each(ref.bilateral)('$f', ({ f, z, radius, value }) => {
    const { expression, inner, outer } = BilateralZTransform(f, 'n', 'z');
    const at = { ...P, z: `(${z[0]} + ${z[1]}*i)` };
    const text = expression.replace(/\bz\b/g, at.z);
    expectPair(pairOf(text, P), pairFrom(value), 1e-12, expression);
    expect(pairOf(inner, P)[0]).toBeLessThan(radius);
    expect(pairOf(outer, P)[0]).toBeGreaterThan(radius);
  });

  it.each(ref.inverseBilateral)(
    'inverse of $F on the radius $radius',
    ({ F, radius, n, values }) => {
      // The size of a symbolic pole is unknown: without a radius the ring lies outside all poles.
      const text = F.includes('a')
        ? InverseBilateralZTransform(F, 'z', 'n')
        : InverseBilateralZTransform(F, 'z', 'n', { radius });
      n.forEach((k, i) => {
        const [re, im] = stepped(text, { ...P, n: k });
        const want = values[i];
        const scale = Math.max(1, Math.abs(want[0]));
        expect(Math.hypot(re - want[0], im - want[1]), `${text} at ${k}`).toBeLessThan(
          1e-12 * scale
        );
      });
    }
  );

  it.each(ref.inverseSequence)('inverse Fourier sequence of $F', ({ F, n, values }) => {
    const text = InverseFourierSequenceTransform(F, 'w', 'n');
    n.forEach((k, i) => {
      const [re, im] = stepped(text, { a: P.a, n: k });
      expect(Math.hypot(re - values[i][0], im - values[i][1]), `${text} at ${k}`).toBeLessThan(
        1e-13
      );
    });
  });

  it('ListZTransform is the finite sum', () => {
    expect(ListZTransform([1, 2, 3], 2)).toBeCloseTo(1 + 2 / 2 + 3 / 4, 15);
    expect(ListZTransform([1, 2, 3], 2, 1)).toBeCloseTo(1 / 2 + 2 / 4 + 3 / 8, 15);
    expect(pairOf(ListZTransform(['a', 2, 5], 'z') as string, { a: 0.3, z: 1.7 })[0]).toBeCloseTo(
      0.3 + 2 / 1.7 + 5 / 1.7 ** 2,
      14
    );
    expect(ListZTransform([], 2)).toBe(0);
    expect(() => ListZTransform([1, 2], 0)).toThrow(RangeError);
  });

  it('wrong input and transforms without a closed form', () => {
    expect(() => BilateralZTransform('1', 'n', 'z')).toThrow(RangeError);
    expect(() => InverseFourierSequenceTransform('1/(1 + cos(w))', 'w', 'n')).toThrow(RangeError);
    expect(() => InverseBilateralZTransform('sqrt(z)', 'z', 'n')).toThrow(RangeError);
    expect(() => InverseBilateralZTransform('z', 'z', 'n', { radius: -1 })).toThrow(RangeError);
  });
});

describe('shift, ratio and Casoratian (rows 15, 31, 43)', () => {
  const at = (text: string, n: number): number => pairOf(text, { n, a: 1.3, x: 0.7 })[0];

  it.each([
    'n^2',
    'a^n*n',
    'factorial(n)',
    'combinations(2*n, n)',
    '2^(n^2)',
    'gamma(n + 1/2)*x^n/n',
  ])('%s', (f) => {
    const shifted = DiscreteShift(f, ['n', 2]);
    const ratio = DiscreteRatio(f, 'n');
    const second = DiscreteRatio(f, ['n', 2]);
    const step = DiscreteRatio(f, ['n', 1, 2]);
    for (const n of [1, 3, 4]) {
      const v = [0, 1, 2].map((k) => at(f, n + k));
      expectPair([at(shifted, n), 0], [v[2], 0], 1e-12);
      expectPair([at(ratio, n), 0], [v[1] / v[0], 0], 1e-12, ratio);
      expectPair([at(second, n), 0], [(v[2] * v[0]) / v[1] ** 2, 0], 1e-12, second);
      expectPair([at(step, n), 0], [v[2] / v[0], 0], 1e-12, step);
    }
  });

  it('the short forms', () => {
    expect(DiscreteRatio('factorial(n)', 'n')).toBe('n + 1');
    expect(DiscreteRatio('2^(n^2)', ['n', 2])).toBe('4');
    expect(DiscreteShift('n*m', 'n', ['m', 'k'])).toBe('(n + 1)*(k + m)');
  });

  it.each([
    [['2^n', '3^n']],
    [['1', 'n', 'n^2']],
    [['cos(n)', 'sin(n)']],
    [['factorial(n)', 'n*factorial(n)']],
    [['1', '2^n', 'n*2^n']],
  ])('Casoratian of %j', (f) => {
    const text = Casoratian(f, 'n');
    const det = (M: number[][]): number =>
      M.length === 1
        ? M[0][0]
        : M[0].reduce(
            (s, v, j) =>
              s + (j % 2 ? -v : v) * det(M.slice(1).map((r) => r.filter((_, i) => i !== j))),
            0
          );
    for (const n of [1, 2, 5]) {
      const want = det(f.map((_, i) => f.map((g) => at(g, n + i))));
      expectPair([at(text, n), 0], [want, 0], 1e-11, text);
    }
  });

  it('dependent sequences, and the Casoratian of a recurrence', () => {
    expect(Casoratian(['2^n', '2^(n + 1)'], 'n')).toBe('0');
    // Fibonacci and Lucas numbers: F(n)*L(n+1) - F(n+1)*L(n) = -2*(-1)^n
    const c = Casoratian('a(n+2) = a(n+1) + a(n)', 'a', 'n');
    expect(at(c, 3) / at(c, 2)).toBeCloseTo(-1, 14);
    // (n+2)*a(n+2) = a(n+1) + n*a(n): C(n+1)/C(n) = -n/(n+2)
    const d = Casoratian('(n+2)*a(n+2) = a(n+1) + n*a(n)', 'a', 'n');
    expect(at(d, 4) / at(d, 3)).toBeCloseTo(-3 / 5, 14);
  });

  it('wrong input', () => {
    expect(() => DiscreteShift('n')).toThrow(TypeError);
    expect(() => DiscreteRatio('0', 'n')).toThrow(RangeError);
    expect(() => DiscreteRatio('n', ['n', 1.5])).toThrow(RangeError);
    expect(() => Casoratian([], 'n')).toThrow(RangeError);
    expect(() => Casoratian('a(n+1) = a(n)', 'a')).toThrow(TypeError);
  });
});

describe('Dirichlet convolution and series (rows 14 and 34)', () => {
  // The arithmetic functions that evaluate does not know, by definition.
  const divisors = (n: number): number[] =>
    Array.from({ length: n }, (_, k) => k + 1).filter((d) => n % d === 0);
  const primes = (n: number): number[] =>
    divisors(n).filter((d) => d > 1 && divisors(d).length === 2);
  const omega = (n: number): number => {
    let count = 0;
    for (const p of primes(n)) for (let v = n; v % p === 0; v /= p) count++;
    return count;
  };
  const scope = {
    moebiusMu: (n: number): number =>
      primes(n).some((p) => n % (p * p) === 0) ? 0 : (-1) ** primes(n).length,
    liouvilleLambda: (n: number): number => (-1) ** omega(n),
    eulerPhi: (n: number): number => primes(n).reduce((v, p) => (v / p) * (p - 1), n),
    divisorSigma: (n: number, k = 1): number => divisors(n).reduce((s, d) => s + d ** k, 0),
  };

  it.each(ref.dirichlet)('$f * $g', ({ f, g, values }) => {
    const text = DirichletConvolve(f, g, 'n', 'm');
    values.forEach((v, k) => expect(pairOf(text, { ...scope, m: k + 1 })[0], text).toBe(v));
    expect([6, 28, 36].map((m) => DirichletConvolve(f, g, 'n', m))).toEqual(
      [6, 28, 36].map((m) => values[m - 1])
    );
  });

  it.each(ref.dirichletNumeric)('$f * $g at $m', ({ f, g, m, value }) => {
    expect(DirichletConvolve(f, g, 'n', m)).toBe(value);
  });

  it.each(ref.dirichletSeries)('series of $f', ({ f, s, value }) => {
    expectPair(pairOf(DirichletTransform(f, 'n', 's'), { s }), [value, 0], 1e-13);
  });

  it('the known forms, and wrong input', () => {
    expect(DirichletTransform('eulerPhi(n)', 'n', 's')).toBe('zeta(s - 1)/zeta(s)');
    expect(DirichletConvolve('eulerPhi(n)', '1', 'n', 'm')).toBe('m');
    expect(DirichletConvolve('moebiusMu(n)', '1', 'n', 'm')).toBe('DiscreteDelta(m - 1)');
    expect(() => DirichletTransform('sin(n)', 'n', 's')).toThrow(RangeError);
    expect(() => DirichletConvolve('eulerPhi(n)', 'eulerPhi(n)', 'n', 'm')).toThrow(RangeError);
    expect(() => DirichletConvolve('n', 'n', 'n', 0)).toThrow(RangeError);
  });
});

describe('ContinuedFractionK and NorlundB (rows 33 and 56)', () => {
  it.each(ref.fractions)('K($f, $g)', ({ f, g, range, value }) => {
    expect(
      Math.abs(ContinuedFractionK(f, g, ['k', range[0] as number, Infinity]) / value - 1)
    ).toBeLessThan(1e-13);
  });

  it('a finite fraction, exact and as a number; divergence', () => {
    const { f, g, range, value } = ref.fractionExact;
    expect(ContinuedFractionK(f, g, ['k', range[0], range[1]], { exact: true })).toBe(value);
    expect(ContinuedFractionK(f, g, ['k', range[0], range[1]])).toBeCloseTo(pairOf(value)[0], 15);
    expect(ContinuedFractionK(1, 1, ['k', 3, 2])).toBe(0);
    expect(() => ContinuedFractionK(-1, 1, ['k', 1, Infinity])).toThrow(RangeError);
    expect(() => ContinuedFractionK(1, 1, ['k', 1, Infinity], { exact: true })).toThrow(RangeError);
    expect(() => ContinuedFractionK(1, 1, ['k', 0.5, 2])).toThrow(RangeError);
  });

  it.each(ref.norlund)('B($n, $a, $x)', ({ n, a, x, value }) => {
    expectPair([NorlundB(n, a, x), 0], [value, 0], 1e-13);
    expectPair(pairOf(NorlundB(n, 'a', 'x'), { a, x }), [value, 0], 1e-10);
  });

  it('NorlundB: wrong input', () => {
    expect(NorlundB(0, 'a')).toBe('1');
    expect(() => NorlundB(-1, 1)).toThrow(RangeError);
    expect(() => NorlundB(1.5, 1)).toThrow(RangeError);
  });
});

describe('FindRepeat, FindTransientRepeat and FindSequenceFunction (rows 16-18)', () => {
  it('FindRepeat gives the shortest block of random periodic lists', () => {
    for (let seed = 1; seed < 40; seed++) {
      const list = Array.from({ length: 1 + (seed % 5) }, (_, k) => (seed * (k + 3)) % 3);
      const long = Array.from({ length: 13 }, (_, k) => list[k % list.length]);
      const p = [...long.keys(), 13].find(
        (q) => q > 0 && long.every((v, k) => v === long[k % q])
      ) as number;
      expect(FindRepeat(long)).toEqual(long.slice(0, p));
    }
    expect(FindRepeat('abababa')).toBe('ab');
    expect(FindRepeat([])).toEqual([]);
    expect(FindRepeat([NaN, NaN, NaN])).toEqual([NaN]);
    expect(FindRepeat([[1], [2], [1]])).toEqual([[1], [2]]);
    expect(() => FindRepeat(wrongType<number[]>(5))).toThrow(TypeError);
  });

  it('FindTransientRepeat by brute force', () => {
    const brute = (v: number[], count: number): [number[], number[]] => {
      for (let start = 0; start < v.length; start++) {
        const rest = v.slice(start);
        for (let p = 1; p * count <= rest.length; p++) {
          if (rest.every((x, k) => x === rest[k % p])) return [v.slice(0, start), rest.slice(0, p)];
        }
      }
      return [v, []];
    };
    for (let seed = 1; seed < 60; seed++) {
      const v = Array.from({ length: 9 }, (_, k) => ((seed * (k * k + 7)) >> (k % 4)) % 2);
      for (const count of [2, 3]) expect(FindTransientRepeat(v, count)).toEqual(brute(v, count));
    }
    expect(FindTransientRepeat('xyababab', 3)).toEqual(['xy', 'ab']);
    expect(FindTransientRepeat([], 2)).toEqual([[], []]);
    expect(() => FindTransientRepeat([1], 0)).toThrow(RangeError);
  });

  it.each(ref.sequences)('FindSequenceFunction: $name predicts later terms', ({ values }) => {
    const known = values.slice(0, -4);
    const text = FindSequenceFunction(known);
    expect(text).not.toBeNull();
    values.forEach((v, k) => {
      expectPair(pairOf(text ?? '0', { n: k + 1 }), pairOf(v), 1e-12, `${text} at ${k + 1}`);
    });
  });

  it('FindSequenceFunction: pairs, no form, too few values, wrong input', () => {
    expect(
      FindSequenceFunction(
        [
          [0, 0],
          [1, 1],
          [2, 4],
          [3, 9],
          [4, 16],
        ],
        'k'
      )
    ).toBe('k^2');
    expect(FindSequenceFunction([2, 3, 5, 7, 11, 13, 17, 19])).toBeNull();
    expect(FindSequenceFunction([1, 2])).toBeNull();
    expect(FindSequenceFunction([0, 0, 0])).toBe('0');
    expect(() => FindSequenceFunction(['sqrt(2)', 1, 1])).toThrow(RangeError);
    expect(() =>
      FindSequenceFunction([
        [0, 1],
        [2, 1],
        [3, 1],
      ])
    ).toThrow(RangeError);
  });
});

describe('RFixedPoints and RStabilityConditions (rows 58 and 59)', () => {
  it('fixed points satisfy the map', () => {
    expect(RFixedPoints('x(n+1) = r*x(n)*(1 - x(n))', 'x', 'n')).toEqual([['0'], ['1 - 1/r']]);
    const henon = RFixedPoints(
      ['x(n+1) = 1 - 14/10*x(n)^2 + y(n)', 'y(n+1) = 3/10*x(n)'],
      ['x', 'y'],
      'n'
    );
    expect(henon.length).toBe(2);
    for (const p of henon) {
      const [x, y] = p.map((t) => pairOf(t)[0]);
      expect(1 - 1.4 * x * x + y).toBeCloseTo(x, 14);
      expect(0.3 * x).toBeCloseTo(y, 14);
    }
    expect(RFixedPoints('x(n+2) = x(n+1)^2 - 2*x(n)', 'x', 'n')).toEqual([['0'], ['3']]);
    expect(RFixedPoints('x(n+1) = x(n) + 1', 'x', 'n')).toEqual([]);
  });

  it('the conditions of a third-order recurrence agree with the eigenvalues', () => {
    const [{ point, conditions, stable }] = RStabilityConditions(
      'x(n+3) = p*x(n+2) + q*x(n+1) + r*x(n)',
      'x',
      'n',
      [0]
    );
    expect(point).toEqual(['0']);
    expect(stable).toBeNull();
    let inside = 0;
    for (const { p, q, r, radius } of ref.stability) {
      const holds = conditions.every((t) => pairOf(t.replace(' > 0', ''), { p, q, r })[0] > 0);
      expect(holds).toBe(radius < 1);
      inside += Number(holds);
    }
    expect(inside).toBeGreaterThan(5);
  });

  it('the logistic map, and maps without parameters', () => {
    const [zero, other] = RStabilityConditions('x(n+1) = r*x(n)*(1 - x(n))', 'x', 'n');
    const holds = (list: readonly string[], r: number): boolean =>
      list.every((t) => pairOf(t.replace(' > 0', ''), { r })[0] > 0);
    for (const r of [-1.5, -0.5, 0.5, 1.5, 2.9, 3.1]) {
      // |r| < 1 at 0, and |2 - r| < 1 at 1 - 1/r
      expect(holds(zero.conditions, r)).toBe(Math.abs(r) < 1);
      expect(holds(other.conditions, r)).toBe(Math.abs(2 - r) < 1);
    }
    expect(RStabilityConditions('x(n+3) = x(n)/2', 'x', 'n').map((c) => c.stable)).toEqual([true]);
    expect(RStabilityConditions('x(n+3) = 2*x(n)', 'x', 'n').map((c) => c.stable)).toEqual([false]);
  });

  it('wrong input', () => {
    expect(() => RFixedPoints('x(n+1) = n*x(n)', 'x', 'n')).toThrow(RangeError);
    expect(() => RFixedPoints('x(n+1) = 1', ['x', 'y'], 'n')).toThrow(RangeError);
    expect(() => RStabilityConditions('x(n+1) = 2*x(n)', 'x', 'n', [1])).toThrow(RangeError);
  });
});

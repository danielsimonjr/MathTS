/**
 * Issue #1620: derivatives and function analysis (rows 2, 19-21, 24-26, 29, 35, 48, 49, 53).
 * Derivatives come from SymPy 1.14.0; extrema from a brute-force scan with mpmath 1.3.0
 * (`function-analysis-1620-ref.py`). Discontinuities, periods, monotonicity and solution sets are
 * checked against sampled values of the function in the test.
 */
import { describe, expect, it } from 'vitest';
import {
  D,
  type ExtremumPoint,
  FunctionMonotonicity,
  FunctionPeriod,
  Reduce,
  discontPoints,
  functionAnalysis,
  globalExtrema,
  globalMaxima,
  globalMinima,
  isContinuous,
  localExtrema,
  localMaxima,
  localMinima,
} from '../../../../cas/src/domain/index.js';
import { expectPair, pairOf, wrongType } from '../exact-text.js';
import ref from './function-analysis-1620-ref.json' with { type: 'json' };

describe('D (row 2)', () => {
  it.each(ref.derivatives)('$f by $by', ({ f, by, value }) => {
    const text = D(f, ...[...by]) as string;
    // 1e-11: the special functions of evaluate have about 13 digits.
    expectPair(pairOf(text, { x: ref.x, y: ref.y }), [value, 0], 1e-11, text);
  });

  it('orders, gradients, Hessians and lists', () => {
    expect(D('x^5', ['x', 3])).toBe('60*x^2');
    expect(D('x^2*y', ['x', 0])).toBe('x^2*y');
    expect(D('x^2*y', [['x', 'y']])).toEqual(['2*x*y', 'x^2']);
    const hessian = D('x^2*y^3', [['x', 'y'], 2]) as string[][];
    const p = { x: 0.7, y: 1.3 };
    expect(hessian.map((r) => r.map((t) => pairOf(t, p)[0].toFixed(10)))).toEqual(
      [
        [2 * p.y ** 3, 6 * p.x * p.y ** 2],
        [6 * p.x * p.y ** 2, 6 * p.x ** 2 * p.y],
      ].map((r) => r.map((v) => v.toFixed(10)))
    );
    expect(D(['sin(x)', 'x^2'], 'x')).toEqual(['cos(x)', '2*x']);
  });

  it('nonConstants give the chain rule', () => {
    const text = D('sin(y)*x', 'x', 'x', { nonConstants: ['y'] }) as string;
    // y = x^2 at x = 0.7: (x*sin(x^2))'' = 6*x*cos(x^2) - 4*x^3*sin(x^2)
    const x = 0.7;
    const plain = text.replace(/diff\(y, x, 2\)/g, '(2)').replace(/diff\(y, x\)/g, `(${2 * x})`);
    const want = 6 * x * Math.cos(x * x) - 4 * x ** 3 * Math.sin(x * x);
    expect(pairOf(plain, { x, y: x * x })[0]).toBeCloseTo(want, 13);
  });

  it('wrong input', () => {
    expect(() => D('foo(x)', 'x')).toThrow(RangeError);
    expect(() => D('x')).toThrow(TypeError);
    expect(() => D('x', ['x', -1])).toThrow(RangeError);
    expect(() => D('x', [[]])).toThrow(TypeError);
    expect(() => D('x', wrongType<string>(5))).toThrow(TypeError);
  });
});

describe('extrema (rows 19-21 and 24-26)', () => {
  it.each(ref.extrema)('$f on $interval', ({ f, interval, points }) => {
    const at = interval as [number, number];
    const show = (p: ExtremumPoint): [number, number, string] => [p.xApprox, p.valueApprox, p.kind];
    const got = localExtrema(f, 'x', at);
    expect(got.map((p) => p.kind)).toEqual(points.map((p) => p[2]));
    got.forEach((p, k) => {
      expect(Math.abs(p.xApprox - (points[k][0] as number))).toBeLessThan(1e-12);
      expect(Math.abs(p.valueApprox - (points[k][1] as number))).toBeLessThan(1e-12);
      expect(Math.abs(pairOf(p.x)[0] - p.xApprox)).toBeLessThan(1e-12);
      expect(Math.abs(pairOf(p.value)[0] - p.valueApprox)).toBeLessThan(1e-12);
    });
    expect(localMaxima(f, 'x', at).map(show)).toEqual(
      got.filter((p) => p.kind === 'maximum').map(show)
    );
    expect(localMinima(f, 'x', at).map(show)).toEqual(
      got.filter((p) => p.kind === 'minimum').map(show)
    );
    const values = points.map((p) => p[1] as number);
    const [top, bottom] = [Math.max(...values), Math.min(...values)];
    const same = (want: number) => (p: (typeof points)[number]) =>
      Math.abs((p[1] as number) - want) < 1e-9;
    const maxima = globalMaxima(f, 'x', at);
    const minima = globalMinima(f, 'x', at);
    expect(maxima.map((p) => p.xApprox.toFixed(9))).toEqual(
      points.filter(same(top)).map((p) => (p[0] as number).toFixed(9))
    );
    expect(minima.map((p) => p.xApprox.toFixed(9))).toEqual(
      points.filter(same(bottom)).map((p) => (p[0] as number).toFixed(9))
    );
    expect(globalExtrema(f, 'x', at).length).toBe(maxima.length + minima.length);
  });

  it('the whole real line', () => {
    expect(globalMaxima('x*exp(-x)', 'x')).toMatchObject([{ x: '1', value: 'exp(-1)' }]);
    expect(globalMinima('x*exp(-x)', 'x')).toEqual([]);
    expect(globalMinima('exp(x)', 'x')).toEqual([]);
    const waves = localExtrema('sin(x)', 'x');
    expect(waves.map((p) => `${p.kind} ${p.period}`).sort()).toEqual([
      'maximum 2*pi',
      'minimum 2*pi',
    ]);
    for (const p of waves)
      expect(Math.sin(p.xApprox)).toBeCloseTo(p.kind === 'maximum' ? 1 : -1, 14);
  });

  it('wrong input', () => {
    expect(() => localExtrema('x', 'x', [2, 1])).toThrow(RangeError);
    expect(() => localExtrema('a*x', 'x')).toThrow(RangeError);
    expect(() => localExtrema('x', '')).toThrow(TypeError);
  });
});

describe('discontinuities and continuity (rows 29, 35, 53)', () => {
  it.each([
    ['(x^2 - 1)/(x - 1)', [[1, 'removable']]],
    [
      '1/(x^2 - 4)',
      [
        [-2, 'infinite'],
        [2, 'infinite'],
      ],
    ],
    ['sign(x - 1)', [[1, 'jump']]],
    [
      'floor(x)',
      [
        [-2, 'jump'],
        [-1, 'jump'],
        [0, 'jump'],
        [1, 'jump'],
        [2, 'jump'],
      ],
    ],
    ['sin(1/x)', [[0, 'oscillating']]],
    ['atan(1/x)', [[0, 'jump']]],
    ['abs(x)', []],
    [
      'tan(x)',
      [
        [-Math.PI / 2, 'infinite'],
        [Math.PI / 2, 'infinite'],
      ],
    ],
    ['exp(1/x)', [[0, 'infinite']]],
  ] as const)('%s', (f, want) => {
    const box = [-2.5, 2.5] as const;
    const got = discontPoints(f, 'x', box);
    expect(got.map((p) => p.kind)).toEqual(want.map((w) => w[1]));
    got.forEach((p, k) => {
      expect(p.approx).toBeCloseTo(want[k][0], 13);
      // The one-sided limits agree with the function close to the point.
      for (const [text, x] of [
        [p.left, p.approx - 1e-7],
        [p.right, p.approx + 1e-7],
      ] as const) {
        const v = pairOf(f, { x })[0];
        if (text === 'Infinity') expect(v).toBeGreaterThan(1e5);
        else if (text === '-Infinity') expect(v).toBeLessThan(-1e5);
        else if (text !== null) expect(Math.abs(v - pairOf(text)[0])).toBeLessThan(1e-5);
        else expect(p.kind).toBe('oscillating');
      }
    });
    expect(isContinuous(f, 'x', box)).toBe(want.length === 0);
  });

  it('periodic points, one point, and a border of the domain', () => {
    expect(discontPoints('tan(x)', 'x')).toMatchObject([{ kind: 'infinite', period: 'pi' }]);
    expect(isContinuous('floor(x)', 'x', '5/2')).toBe(true);
    expect(isContinuous('floor(x)', 'x', 2)).toBe(false);
    expect(discontPoints('sqrt(x)', 'x', [0, 4])).toEqual([]);
    expect(isContinuous('sqrt(x)', 'x', [-1, 4])).toBe(false);
    expect(() => discontPoints('1/x', 'x', [1, 0])).toThrow(RangeError);
  });

  it('functionAnalysis collects the parts', () => {
    const r = functionAnalysis('(x^2 - 4)/(x - 1)', 'x');
    expect(r.continuous).toBe(false);
    expect(r.discontinuities).toMatchObject([{ x: '1', kind: 'infinite' }]);
    expect(r.zeros).toEqual(['-2', '2']);
    expect(r.endBehaviour).toEqual(['-Infinity', 'Infinity']);
    expect(r.localExtrema).toEqual([]);
    expect(r.globalExtrema).toEqual([]);
  });
});

describe('FunctionMonotonicity and FunctionPeriod (rows 48 and 49)', () => {
  it.each([
    ['x^3 + x', undefined, 1, 1],
    ['x^3', undefined, 1, 1],
    ['x^2', undefined, null, null],
    ['x^2', [-3, 0], -1, -1],
    ['floor(x)', [0, 4], 1, null],
    ['5', undefined, 0, null],
    ['exp(-x)', undefined, -1, -1],
    ['1/x', [-1, 1], null, null],
    ['1/x', [1, 4], -1, -1],
    ['x + sin(x)', undefined, 1, 1],
    ['abs(x) + x', undefined, 1, null],
  ] as const)('monotonicity of %s on %j', (f, domain, loose, strict) => {
    const options = domain === undefined ? {} : { domain: domain as readonly [number, number] };
    expect(FunctionMonotonicity(f, 'x', options)).toBe(loose);
    expect(FunctionMonotonicity(f, 'x', { ...options, strict: true })).toBe(strict);
  });

  it.each([
    ['sin(2*x) + cos(3*x)', 2 * Math.PI],
    ['sin(x)^2', Math.PI],
    ['sin(x)*cos(x)', Math.PI],
    ['tan(x/2)', 2 * Math.PI],
    ['cos(2*pi*x/3) + sin(pi*x)', 6],
    ['abs(sin(x))', Math.PI],
    ['exp(sin(4*x))', Math.PI / 2],
    ['x - floor(x)', 1],
  ])('period of %s', (f, want) => {
    const period = pairOf(FunctionPeriod(f, 'x'))[0];
    expect(period).toBeCloseTo(want, 13);
    const at = (x: number): number => pairOf(f, { x })[0];
    for (const x of [0.123, 1.77, 2.9]) expect(at(x + period)).toBeCloseTo(at(x), 11);
    // No smaller period: half, a third and a fifth fail somewhere.
    for (const q of [2, 3, 5]) {
      expect([0.123, 1.77, 2.9].some((x) => Math.abs(at(x + period / q) - at(x)) > 1e-6)).toBe(
        true
      );
    }
  });

  it('functions without a period', () => {
    for (const f of ['x', 'sin(x) + sin(pi*x)', 'sin(x^2)', '3'])
      expect(FunctionPeriod(f, 'x')).toBe('0');
  });
});

describe('Reduce', () => {
  const holds = (text: string, x: number): boolean =>
    text === 'true' ||
    (text !== 'false' &&
      text.split(' || ').some((piece) => {
        const parts = piece.split(/\s*(<=|>=|<|>|=)\s*/);
        const at = (t: string): number => (t === 'x' ? x : pairOf(t)[0]);
        for (let k = 0; k + 2 < parts.length; k += 2) {
          const [p, op, q] = [at(parts[k]), parts[k + 1], at(parts[k + 2])];
          const ok = { '<': p < q, '<=': p <= q, '>': p > q, '>=': p >= q, '=': p === q }[op];
          if (ok !== true) return false;
        }
        return true;
      }));

  it.each([
    ['x^2 > 4', (x: number) => x * x > 4],
    ['(x - 1)/(x + 2) <= 0', (x: number) => x !== -2 && (x - 1) / (x + 2) <= 0],
    ['x^2 < 9 && x > 1', (x: number) => x * x < 9 && x > 1],
    ['x < -2 || x^3 >= 8', (x: number) => x < -2 || x ** 3 >= 8],
    ['1 < x < 3', (x: number) => x > 1 && x < 3],
    ['sqrt(x) < 2', (x: number) => Math.sqrt(x) < 2],
    ['x^2 < -1', () => false],
    ['exp(x) > 0', () => true],
  ] as const)('%s', (condition, truth) => {
    const text = Reduce(condition, 'x');
    for (const x of [-7, -3, -2, -1.5, 0, 0.5, 1, 1.5, 2, 2.5, 3, 3.9, 4, 11]) {
      expect(holds(text, x), `${text} at ${x}`).toBe(truth(x));
    }
  });

  it('a list, a periodic condition on a domain, and wrong input', () => {
    expect(Reduce(['x > 0', 'x < 1'], 'x')).toBe('0 < x < 1');
    expect(Reduce('sin(x) >= 1/2', 'x', { domain: [0, '2*pi'] })).toBe('pi/6 <= x <= 5*pi/6');
    expect(() => Reduce('sin(x) >= 1/2', 'x')).toThrow(RangeError);
    expect(() => Reduce('x > a', 'x')).toThrow(RangeError);
    expect(() => Reduce(wrongType<string>(5), 'x')).toThrow(TypeError);
  });
});

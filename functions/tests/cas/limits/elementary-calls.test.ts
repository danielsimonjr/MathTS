/**
 * `limit` with the elementary functions of the parser, and its sampling fallback. The fallback
 * returned the sample nearest the point although the samples had not converged.
 *
 * SymPy reference: `elementary-calls-ref.py` writes `elementary-calls-ref.json`.
 */
import { describe, it, expect } from 'vitest';
import reference from './elementary-calls-ref.json';
import { sampledLimit } from '../../../../cas/src/domain/limits/sampled-limit.js';
import { limit } from '../../../../cas/src/domain/symbolic-core/symbolic.js';

type Row = [string, number | string, 'left' | 'right' | 'both', string];

describe('limit of elementary calls (SymPy)', () => {
  it.each(reference.rows as Row[])('%s at %s (%s) is %s', (expression, point, side, value) => {
    const got = limit(expression, 'x', Number(point), side === 'both' ? undefined : side);
    const want = Number(value);
    if (Number.isFinite(want)) expect(Math.abs(got - want)).toBeLessThanOrEqual(1e-14);
    else expect(got).toBe(want);
  });
});

describe('limit of functions without an exact rule', () => {
  // mpmath: besselj(0, x) -> 0, fresnels(x) -> 1/2, (airyai(x) - airyai(0)) / x -> airyai'(0)
  it.each([
    ['besselJ(0,x)', Infinity, 0],
    ['fresnelS(x)', Infinity, 0.5],
    ['airyAi(log(x))', 0, 0],
    ['airyBi(x)', Infinity, Infinity],
    ['ellipticK(x)', 1, Infinity],
  ] as const)('%s at %s', (expression, point, want) => {
    const side = point === 1 ? 'left' : point === 0 ? 'right' : undefined;
    const got = limit(expression, 'x', point, side);
    if (want === Infinity) expect(got).toBe(Infinity);
    else expect(got).toBeCloseTo(want, 7);
  });

  it('a growing oscillation has no limit', () => {
    expect(limit('besselJ(0,x)*x', 'x', Infinity)).toBeNaN();
  });

  it('a series that needs too many symbolic derivatives is refused at once', () => {
    const start = performance.now();
    expect(limit('polygamma(1, 2+x^0.01)', 'x', 0, 'right')).toBeNaN();
    // It took more than 10 s before; the bound leaves room for a loaded machine.
    expect(performance.now() - start).toBeLessThan(5000);
  });
});

describe('sampledLimit', () => {
  const cases: Array<[string, (h: number) => number, number]> = [
    ['h', (h) => h, 0],
    ['sqrt(h)', Math.sqrt, 0],
    ['sqrt(h) log(h)', (h) => Math.sqrt(h) * Math.log(h), 0],
    ['(exp(h) - 1) / h', (h) => (Math.exp(h) - 1) / h, 1],
    ['(1 + h)^(1/h)', (h) => (1 + h) ** (1 / h), Math.E],
    ['2 + h sin(1/h)', (h) => 2 + h * Math.sin(1 / h), 2],
    ['log(h)', Math.log, -Infinity],
    ['h^-0.5', (h) => h ** -0.5, Infinity],
  ];
  it.each(cases)('converges for %s', (_, f, want) => {
    const { isDefined, value } = sampledLimit(f);
    expect(isDefined).toBe(true);
    if (Number.isFinite(want)) expect(value).toBeCloseTo(want, 6);
    else expect(value).toBe(want);
  });

  it.each<[string, (h: number) => number]>([
    ['h^0.001', (h) => h ** 0.001],
    ['1/log(h)', (h) => 1 / Math.log(h)],
    ['sin(1/h)', (h) => Math.sin(1 / h)],
  ])('is NaN when the samples have not converged: %s', (_, f) => {
    expect(sampledLimit(f).value).toBeNaN();
  });
});

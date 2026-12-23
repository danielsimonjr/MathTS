/**
 * Issue #1619 rows 14 and 15: `FunctionDomain` and `FunctionRange`.
 *
 * Oracle: mpmath evaluates each function on a grid with the domain ends, and SciPy gives the
 * extremes of the bounded functions (`../calculus/calculus-1619-ref.py`).
 */
import { describe, expect, it } from 'vitest';
import { FunctionDomain, FunctionRange } from '../../../src/index.js';
import ref from '../calculus/calculus-1619-ref.json';
import { valueOf } from '../calculus/ref-1619.js';
import { invokeRuntime } from '../../helpers/runtime-call.js';

/** The truth of a condition text at a point. */
function holds(text: string, scope: Record<string, number>): boolean {
  if (text === 'true' || text === 'false') return text === 'true';
  const plain = text.replace(/&&/g, ' and ').replace(/\|\|/g, ' or ');
  return valueOf(`(${plain}) ? 1 : 0`, scope) === 1;
}

describe('FunctionDomain against mpmath', () => {
  // log(sin(x)) has a periodic domain with a parameter; it is tested below
  it.each(ref.domain.slice(0, -1))('$f', ({ f, x, inside }) => {
    const d = FunctionDomain(f, 'x');
    expect(
      x.map((v) => holds(d, { x: v })),
      d
    ).toEqual(inside);
  });
  it('keeps a periodic domain as a condition', () => {
    const { f, x, inside } = ref.domain[ref.domain.length - 1];
    const d = FunctionDomain(f, 'x');
    expect(
      x.map((v) => holds(d, { x: v })),
      d
    ).toEqual(inside);
  });
  it('several variables', () => {
    const d = FunctionDomain('log(1 - x^2 - y^2)', ['x', 'y']);
    expect(holds(d, { x: 0.5, y: 0.5 })).toBe(true);
    expect(holds(d, { x: 0.8, y: 0.8 })).toBe(false);
  });
  it('exact texts and wrong input', () => {
    expect(FunctionDomain('sqrt(x^2 - 1)/(x - 2)', 'x')).toBe(
      'x <= -1 || (1 <= x && x < 2) || x > 2'
    );
    expect(FunctionDomain('exp(x)', 'x')).toBe('true');
    expect(() => FunctionDomain('x', [])).toThrow();
  });
});

describe('FunctionRange', () => {
  it.each(ref.range)('$f against SciPy', ({ f, min, max }) => {
    const r = FunctionRange(f, 'x');
    const w = 1e-9;
    const probes = [min - w, min + w, (min + max) / 2, max - w, max + w];
    expect(
      probes.map((y) => holds(r, { y })),
      r
    ).toEqual([false, true, true, true, false]);
  });
  it.each([
    ['x^2 - 2*x', 'y >= -1'],
    ['1/(1 + x^2)', '0 < y && y <= 1'],
    ['x^3', 'true'],
    ['exp(x)', 'y > 0'],
    ['1/x', 'y != 0'],
  ])('%s has the range %s', (f, r) => {
    expect(FunctionRange(f, 'x')).toBe(r);
  });
  it('with a condition and another name', () => {
    expect(FunctionRange(['x^2', 'x > 1 && x <= 3'], 'x')).toBe('1 < y && y <= 9');
    expect(FunctionRange('x^2', 'x', 'w')).toBe('w >= 0');
    expect(() => invokeRuntime(FunctionRange, null, 'x')).toThrow(TypeError);
  });
  it('the ends of a range are values', () => {
    const r = FunctionRange('x*exp(-x)', 'x');
    expect([1 / Math.E - 1e-9, 1 / Math.E + 1e-9].map((y) => holds(r, { y }))).toEqual([
      true,
      false,
    ]);
  });
});

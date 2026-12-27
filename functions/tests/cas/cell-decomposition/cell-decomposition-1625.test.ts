/**
 * Issue #1625, rows 14, 17, 49, 52, 69 and 83: cylindrical decomposition and quantifier elimination.
 * Solution sets in one variable, and the truth of formulas with a quantifier at rational values of
 * the parameters, come from SymPy 1.14.0 (`cell-decomposition-1625-ref.py` writes
 * `cell-decomposition-1625-ref.json`). SymPy has no decomposition in several variables: there the
 * oracle is the given formula, which must have the same truth as the result on a grid of points.
 */
import { describe, expect, it } from 'vitest';
import {
  Complexes,
  CylindricalDecomposition,
  CylindricalDecompositionFunction,
  Exists,
  ForAll,
  GenericCylindricalDecomposition,
  Integers,
  Reals,
  Resolve,
  SemialgebraicComponentInstances,
  isAlways,
} from '../../../../cas/src/domain/index.js';
import { evaluate } from '../../../src/support/evaluate.js';
import { realRoots } from '../../../src/typed/polynomial/real-roots.js';
import { asPair, pairOf, wrongType } from '../exact-text.js';
import ref from './cell-decomposition-1625-ref.json' with { type: 'json' };

/** The `k`-th real root of `c0 + c1*y + ...` by the numeric solver, for bounds with `Root`. */
function rootValue(coefficients: { toArray(): number[] }, k: number): number {
  return realRoots(coefficients.toArray())[k - 1];
}

/** The truth of a formula at a point. A relation with a side that is not real is false. */
function holds(formula: string, point: Readonly<Record<string, number>>): boolean {
  const text = formula
    .replace(/&&/g, ' and ')
    .replace(/\|\|/g, ' or ')
    .replace(/!(?!=)/g, ' not ')
    .replace(/([<>=]=?|!=)/g, '$1');
  try {
    return Boolean(evaluate(text, { ...point, Root: rootValue }));
  } catch {
    return false; // an order relation of complex numbers
  }
}

describe('one variable', () => {
  it.each(ref.intervals)('CylindricalDecomposition($formula)', (r) => {
    const text = CylindricalDecomposition(r.formula, 'x');
    const inside = (x: number): boolean =>
      r.pieces.some(
        ([lo, hi]) => (lo === null || Number(lo) <= x) && (hi === null || x <= Number(hi))
      );
    const ends = r.pieces
      .flatMap(([lo, hi]) => [lo, hi])
      .filter((v) => v !== null)
      .map(Number);
    // Around every end and far away; an isolated point is checked below.
    for (const x of [...ends.flatMap((v) => [v - 1e-6, v + 1e-6]), -1000, 0.37, 1000]) {
      expect(holds(text, { x }), `${text} at ${x}`).toBe(inside(x));
    }
    const f = CylindricalDecompositionFunction(r.formula, 'x');
    expect(f.toString()).toBe(text);
    // Ends that are integers belong to the set as SymPy says.
    for (const [lo, hi, leftOpen, rightOpen] of r.pieces) {
      if (Number.isInteger(lo)) expect(f.contains(Number(lo))).toBe(!leftOpen);
      if (Number.isInteger(hi)) expect(f.contains(Number(hi))).toBe(!rightOpen);
    }
    // Every piece of the set has a sample point, and every sample point is in the set.
    if (r.formula.includes('pi')) return;
    const points = SemialgebraicComponentInstances(r.formula, 'x').map(
      (p) => pairOf(p.x, { Root: rootValue })[0]
    );
    for (const x of points)
      expect(ends.some((v) => Math.abs(v - x) < 1e-9) || inside(x)).toBe(true);
    for (const [lo, hi] of r.pieces) {
      const [a, b] = [lo === null ? -Infinity : Number(lo), hi === null ? Infinity : Number(hi)];
      expect(points.some((x) => a - 1e-9 <= x && x <= b + 1e-9)).toBe(true);
    }
  });

  it('gives exact bounds', () => {
    expect(CylindricalDecomposition('x^2 < 2', 'x')).toBe('-sqrt(2) < x && x < sqrt(2)');
    expect(CylindricalDecomposition('x^2 < pi', 'x')).toBe('-sqrt(pi) < x && x < sqrt(pi)');
    expect(CylindricalDecomposition('x^2 + 1 > 0', 'x')).toBe('true');
    expect(CylindricalDecomposition('(x - 3)^2 <= 0', 'x')).toBe('x == 3');
    expect(CylindricalDecomposition('x^5 - x - 1 > 0', 'x')).toBe(
      'x > Root([-1, -1, 0, 0, 0, 1], 1)'
    );
  });
});

describe('several variables', () => {
  const formulas: Array<[string, string[]]> = [
    ['x^2 + y^2 <= 1', ['x', 'y']],
    ['x^2 + y^2 < 1 && y > x^2', ['x', 'y']],
    ['x*y > 1 || x + y < -2', ['x', 'y']],
    ['y^3 + x*y + 1 < 0', ['x', 'y']],
    ['y^2 == x^3 - x || x > 5', ['x', 'y']],
    ['x^2 + y^2 + z^2 < 1 && x + y + z > 0', ['x', 'y', 'z']],
    ['x*y*z > 1', ['x', 'y', 'z']],
    ['x^2 + y^2 < z && z < 2*x', ['z', 'x', 'y']],
    ['abs(x) + abs(y) < 1', ['x', 'y']],
    ['sqrt(x) < y && y < 2', ['x', 'y']],
    ['max(x, y) < 1 && min(x, y) > -1', ['x', 'y']],
    ['y > x^2 - pi', ['x', 'y']],
    ['x/y > 1', ['x', 'y']],
  ];
  it.each(formulas)('CylindricalDecomposition(%s) keeps the truth on a grid', (formula, vars) => {
    const text = CylindricalDecomposition(formula, vars);
    const steps = vars.length === 2 ? 23 : 9;
    for (let k = 0; k < steps ** vars.length; k++) {
      const point: Record<string, number> = {};
      let n = k;
      for (const v of vars) {
        point[v] = ((n % steps) - (steps - 1) / 2) * (vars.length === 2 ? 0.2413 : 0.4127) + 0.0017;
        n = Math.floor(n / steps);
      }
      expect(holds(text, point), `${text} at ${JSON.stringify(point)}`).toBe(holds(formula, point));
    }
  });

  it('a relation is false where a root is not real, also below a negation', () => {
    expect(CylindricalDecomposition('!(sqrt(x*y) > 1)', ['x', 'y'])).toBe(
      'x < 0 && y >= 1/x || x == 0 || x > 0 && y <= 1/x'
    );
    expect(CylindricalDecomposition('x < 1 || sqrt(x) > 1/2', 'x')).toBe('true');
    expect(CylindricalDecompositionFunction('1/x < 1/2', 'x').contains(0)).toBe(false);
  });

  it('writes the disk with bounds that depend on x', () => {
    expect(CylindricalDecomposition('x^2 + y^2 <= 1', ['x', 'y'])).toBe(
      '-1 <= x && x <= 1 && -sqrt(1 - x^2) <= y && y <= sqrt(1 - x^2)'
    );
  });

  it('CylindricalDecompositionFunction decides a point exactly', () => {
    const f = CylindricalDecompositionFunction('x^2 + y^2 <= 1', ['x', 'y']);
    expect(f.variables).toEqual(['x', 'y']);
    expect(f.contains('3/5', '4/5')).toBe(true);
    expect(f.contains('1/sqrt(2)', 'sqrt(2)/2')).toBe(true);
    expect(f.contains('1/sqrt(2)', 'sqrt(2)/2 + 1/10^30')).toBe(false);
    expect(f.contains(1, 1)).toBe(false);
    expect(() => f.contains(1)).toThrow(RangeError);
    expect(() => f.contains(NaN, 0)).toThrow(RangeError);
  });

  it('GenericCylindricalDecomposition separates the open part from the boundary', () => {
    const { region, boundary } = GenericCylindricalDecomposition('x^2 + y^2 <= 1', ['x', 'y']);
    expect(region).toBe('-1 < x && x < 1 && -sqrt(1 - x^2) < y && y < sqrt(1 - x^2)');
    // Each point of the disk is in the region or on the boundary.
    for (const [x, y] of [
      [0.6, 0.8],
      [1, 0],
      [0, -1],
    ]) {
      expect(holds(region, { x, y })).toBe(false);
      const values = boundary.split(' || ').map((p) => pairOf(p.replace(' == 0', ''), { x, y })[0]);
      expect(Math.min(...values.map(Math.abs))).toBeLessThan(1e-15);
    }
    expect(GenericCylindricalDecomposition('x == 1', 'x').region).toBe('false');
  });

  it('SemialgebraicComponentInstances finds each component', () => {
    // The hyperbola x*y = 1 has two branches; the annulus has one.
    const branches = SemialgebraicComponentInstances('x*y == 1', ['x', 'y']);
    const signs = new Set(branches.map((p) => Math.sign(asPair(p.x)[0])));
    expect(signs).toEqual(new Set([-1, 1]));
    for (const p of branches) expect(pairOf(`(${p.x})*(${p.y})`)[0]).toBeCloseTo(1, 14);
    const ring = SemialgebraicComponentInstances('1 < x^2 + y^2 && x^2 + y^2 < 2', ['x', 'y']);
    expect(ring.length).toBeGreaterThan(0);
    expect(SemialgebraicComponentInstances('x^2 + y^2 < 0', ['x', 'y'])).toEqual([]);
  });

  it('rejects formulas outside the theory, unknown names and wrong types', () => {
    expect(() => CylindricalDecomposition('sin(x) > 0', 'x')).toThrow(RangeError);
    expect(() => CylindricalDecomposition('x < a', 'x')).toThrow(RangeError);
    expect(() => CylindricalDecomposition('x > 0', [])).toThrow(TypeError);
    expect(() => GenericCylindricalDecomposition(wrongType<string>(3), 'x')).toThrow();
    expect(() => SemialgebraicComponentInstances('exp(x) > 1', 'x')).toThrow(RangeError);
    expect(() => CylindricalDecompositionFunction('x > 0', ['x', 'x'])).toThrow(RangeError);
  });
});

describe('quantifiers', () => {
  it.each(ref.exists)('Resolve removes x from $formula', (r) => {
    const text = String(Resolve(`Exists(x, ${r.formula})`));
    expect(text).not.toMatch(/\bx\b/);
    const f = CylindricalDecompositionFunction(text, r.parameters);
    const none = String(Resolve(`ForAll(x, !(${r.formula}))`));
    const g = CylindricalDecompositionFunction(none, r.parameters);
    for (const [values, truth] of r.rows as Array<[number[], boolean]>) {
      expect(f.contains(...values), `${text} at ${values}`).toBe(truth);
      expect(g.contains(...values), `${none} at ${values}`).toBe(!truth);
    }
  });

  it('decides sentences', () => {
    expect(Resolve('ForAll(x, Exists(y, y > x))')).toBe(true);
    expect(Resolve('Exists(y, ForAll(x, y > x))')).toBe(false);
    // The inequality of the arithmetic and geometric mean, and the triangle inequality
    expect(Resolve('ForAll([x, y], x > 0 && y > 0 => (x + y)/2 >= sqrt(x*y))')).toBe(true);
    expect(Resolve('ForAll([x, y], abs(x + y) <= abs(x) + abs(y))')).toBe(true);
    expect(Resolve('ForAll([x, y], abs(x + y) < abs(x) + abs(y))')).toBe(false);
    expect(Resolve('ForAll(x, x + 1/x >= 2)', 'PositiveReals')).toBe(true);
    expect(Resolve('Exists(x, x^2 == a) && Exists(x, x^2 == -a)')).toBe('a == 0');
  });

  it('works over the complex numbers, the integers and truth values', () => {
    expect(Resolve('Exists(x, x^2 + 1 == 0)', 'Complexes')).toBe(true);
    expect(Resolve('Exists(x, x^2 + 1 == 0)')).toBe(false);
    expect(Resolve('Exists(x, a*x + b == 0)', 'Complexes')).toBe('b == 0 || a != 0');
    expect(Resolve('Exists(x, 2*x == 5)', 'Integers')).toBe(false);
    expect(Resolve('Exists(x, x^2 > 2 && x < 0)', 'Integers')).toBe(true);
    expect(Resolve('Exists(x, 4*x^2 > 1 && x^2 < 1)', 'Integers')).toBe(false);
    expect(Resolve('ForAll(x, x^2 >= x)', 'Integers')).toBe(true);
    expect(Resolve('ForAll(p, p || !p)', 'Booleans')).toBe(true);
    expect(Resolve('Exists(p, p && q)', 'Booleans')).toBe('q');
    expect(() => Resolve('Exists(x, sin(x) > 2)')).toThrow(RangeError);
    expect(() => Resolve('')).toThrow(TypeError);
  });

  it('Reals and Complexes are domains', () => {
    expect(Exists('x', 'x^2 == -1', Complexes)).toBe(true);
    expect(Exists('x', 'x^2 == -1', Reals)).toBe(false);
    expect(Exists('x', 'x^2 == 2', Integers)).toBe(false);
  });

  it('Exists, ForAll and isAlways give no wrong answer for other functions', () => {
    // The numeric search of the earlier version answered false, true and "x > 2".
    expect(() => Exists('x', 'sin(x) > 1/2')).toThrow(RangeError);
    expect(() => ForAll('x', 'sin(x) < 1/2')).toThrow(RangeError);
    expect(CylindricalDecomposition('abs(x) > 2', 'x')).toBe('x < -2 || x > 2');
    expect(isAlways('(x + y + z)^2 <= 3*(x^2 + y^2 + z^2)')).toBe(true);
    expect(isAlways('(x + y)^2 >= 4*x*y')).toBe(true);
    expect(isAlways('sqrt(x^2) >= x')).toBe(true);
    expect(isAlways('sin(x) < 1/2')).toBe(false);
  });
});

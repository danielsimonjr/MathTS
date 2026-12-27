/**
 * Issue #1621: symbolic equation solving. The values come from SymPy 1.14.0
 * (`equations-1621-ref.py` writes `equations-1621-ref.json`). Every complex root counts, with its
 * multiplicity. `isolate`, `finverse` and `poles` are MATLAB names: their values are checked
 * against SymPy at sample points. The oracle of `equationsToMatrix` and `findDecoupledBlocks` is
 * the definition: `A*x = b` reproduces the equations, and block k holds no variable of a later
 * block.
 */
import { describe, expect, it } from 'vitest';
import {
  NRoots,
  NSolve,
  RootReduce,
  Roots,
  ToRadicals,
  equationsToMatrix,
  findDecoupledBlocks,
  finverse,
  isolate,
  poles,
  solve,
  solveExact,
  symLinsolve,
} from '../../../../cas/src/domain/index.js';
import { Root } from '../../../src/special/wave-and-other/holonomic-roots.js';
import {
  type Pair,
  asPair,
  expectPair,
  expectSameSet,
  pairFrom,
  pairOf,
  wrongType,
} from '../exact-text.js';
import ref from './equations-1621-ref.json' with { type: 'json' };

const P = ref.parameters;
const pairs = (v: unknown): Pair[] => v as Pair[];
/** The right sides of `x = r1 || x = r2 || ...`. */
const branches = (text: string): string[] =>
  text.split(' || ').map((t) => t.replace(/^\w+ = /, ''));

describe('polynomial equations (rows 4, 5, 6, 7, 19)', () => {
  it.each(ref.polynomials)('$eq: every root in every form', ({ eq, roots }) => {
    const want = pairs(roots);
    // 1e-9: a triple root of a numeric polynomial would lose digits; here all parts are exact.
    expectSameSet(NRoots(eq, 'x').map(asPair), want, 1e-12, 'NRoots');
    expectSameSet(
      branches(Roots(eq, 'x')).map((t) => pairOf(t)),
      want,
      1e-12,
      'Roots'
    );
    const distinct = want.filter(
      (r, k) => want.findIndex((s) => Math.hypot(s[0] - r[0], s[1] - r[1]) < 1e-9) === k
    );
    expectSameSet(
      solve(eq, 'x', { exact: true }).map((t) => pairOf(t as string)),
      distinct,
      1e-12,
      'solve exact'
    );
    expectSameSet(
      ToRadicals(eq, 'x').map((t) => pairOf(t)),
      distinct,
      1e-12,
      'ToRadicals'
    );
    expectSameSet(
      NSolve(eq, 'x').map((s) => asPair(s.x)),
      distinct,
      1e-12,
      'NSolve'
    );
  });

  it('a quintic without radicals keeps Root texts and still has numbers', () => {
    const { eq, roots } = ref.quintic;
    expectSameSet(NRoots(eq, 'x').map(asPair), pairs(roots), 1e-12);
    expectSameSet(solve(eq, 'x').map(asPair), pairs(roots), 1e-12);
    expect(Roots(eq, 'x')).toContain('Root([-1, -1, 0, 0, 0, 1], 1)');
    expect(() => solve(eq, 'x', { exact: true })).toThrow(/degree 5 without a radical form/);
  });

  it.each(ref.parametric)('$eq with parameters', ({ eq, roots }) => {
    expectSameSet(
      solve(eq, 'x', { exact: true }).map((t) => pairOf(t as string, P)),
      pairs(roots),
      1e-12
    );
  });

  it('a Root object becomes radicals; cubicForm selects the form of a casus irreducibilis', () => {
    expect(ToRadicals(Root([-1, -1, 1], 2))).toBe('1/2 + sqrt(5)/2');
    const trig = ToRadicals('x^3 - 3*x + 1', 'x');
    const cardano = ToRadicals('x^3 - 3*x + 1', 'x', { cubicForm: 'complex' });
    expect(trig.join()).toContain('cos(');
    expect(cardano.join()).not.toContain('cos(');
    expectSameSet(
      cardano.map((t) => pairOf(t)),
      trig.map((t) => pairOf(t)),
      1e-12
    );
  });

  it('wrong input', () => {
    expect(Roots('0*x + 1', 'x')).toBe('false');
    expect(() => Roots('0*x', 'x')).toThrow(RangeError);
    expect(() => Roots('sin(x)', 'x')).toThrow(RangeError);
    expect(() => NRoots('x^2 = a', 'x')).toThrow(RangeError);
    expect(() => NRoots(wrongType<string>(null), 'x')).toThrow(TypeError);
    expect(() => Roots('x^2 - 1', '')).toThrow(TypeError);
  });
});

describe('equations with functions, systems and inequalities (rows 1, 4, 6)', () => {
  it.each(ref.transcendental)('$eq', ({ eq, roots }) => {
    expectSameSet(
      solve(eq, 'x', { exact: true }).map((t) => pairOf(t as string)),
      pairs(roots),
      1e-12
    );
  });

  it('periodic solutions have a base and a period', () => {
    const s = solveExact('2*sin(x)^2 = 1', 'x', { radicals: true });
    const period = pairOf(s.period ?? '')[0];
    for (const root of s.roots) {
      for (const k of [-2, 0, 3]) {
        expect(2 * Math.sin(pairOf(root)[0] + k * period) ** 2).toBeCloseTo(1, 12);
      }
    }
    // Four solutions in each interval of length 2*pi.
    expect((s.roots.length * 2 * Math.PI) / period).toBeCloseTo(4, 12);
  });

  it.each(ref.systems)('$eqs', ({ eqs, names, solutions }) => {
    const key = (s: readonly Pair[]): string => s.map((v) => v[0].toFixed(6)).join();
    const want = pairs(solutions.flat());
    const width = names.length;
    const wanted = Array.from({ length: solutions.length }, (_, k) =>
      want.slice(k * width, (k + 1) * width)
    ).sort((p, q) => key(p).localeCompare(key(q)));
    for (const records of [solve(eqs, names), NSolve(eqs, names)]) {
      const got = records
        .map((r) => names.map((n) => asPair(r[n])))
        .sort((p, q) => key(p).localeCompare(key(q)));
      expect(got.length).toBe(wanted.length);
      // Conjugate solutions have equal real parts: compare as sets.
      expectSameSet(got.flat(), wanted.flat(), 1e-12);
      for (const r of records) {
        const point = Object.fromEntries(names.map((n) => [n, `(${String(r[n])})`]));
        for (const e of eqs) {
          const [left, right] = e
            .split('=')
            .map((t) =>
              pairOf(t.replace(/\b[xyz]\b/g, (n) => point[n]).replace(/(\d)i\b/g, '$1*i'))
            );
          expect(Math.hypot(left[0] - right[0], left[1] - right[1])).toBeLessThan(1e-11);
        }
      }
    }
  });

  it('a linear system with parameters', () => {
    const { eqs, names, solution } = ref.linearParametric;
    const [s] = solve(eqs, names);
    names.forEach((n, k) => expectPair(pairOf(String(s[n]), P), pairFrom(solution[k]), 1e-12));
  });

  it.each(ref.inequalities)('$condition', ({ condition, truth }) => {
    const pieces = solve(condition, 'x') as string[];
    const holds = (x: number): boolean =>
      pieces.some((piece) => {
        // Each piece is a chain such as `-2 <= x < 5` or `x = 3`.
        const parts = piece.split(/\s*(<=|>=|<|>|=)\s*/);
        const at = (t: string): number =>
          t === 'x'
            ? x
            : t === 'Infinity'
              ? Infinity
              : t === '-Infinity'
                ? -Infinity
                : pairOf(t)[0];
        for (let k = 0; k + 2 < parts.length; k += 2) {
          const [p, op, q] = [at(parts[k]), parts[k + 1], at(parts[k + 2])];
          const ok =
            op === '<'
              ? p < q
              : op === '<='
                ? p <= q
                : op === '>'
                  ? p > q
                  : op === '>='
                    ? p >= q
                    : p === q;
          if (!ok) return false;
        }
        return true;
      });
    expect(ref.samples.map(holds)).toEqual(truth);
  });

  it('wrong input and equations without an answer', () => {
    expect(() => solve([], 'x')).toThrow();
    expect(solve(['x = 1', 'x = 2'], ['x'])).toEqual([]);
    expect(() => solve(['x = 1'], [])).toThrow(TypeError);
    expect(() => solve('x*sin(x) = log(x) + 1', 'x', { exact: true })).toThrow(/no exact solution/);
    expect(() => solve(['x < 1', 'y = 2'], ['x', 'y'])).toThrow(RangeError);
  });
});

describe('algebraic numbers (row 25)', () => {
  it.each(ref.minimalPolynomials)('RootReduce($value)', ({ value, poly, number }) => {
    const r = RootReduce(value);
    expect(r.poly.map(Number)).toEqual(poly);
    expectPair(asPair(NRootsOf(r)), pairFrom(number), 1e-12);
  });

  const NRootsOf = (r: ReturnType<typeof RootReduce>): unknown =>
    pairOf(ToRadicals(r))[1] === 0 ? pairOf(ToRadicals(r))[0] : asComplex(pairOf(ToRadicals(r)));
  const asComplex = ([re, im]: Pair): string => `${re} + ${im}*i`;

  it('transcendental numbers are refused', () => {
    expect(() => RootReduce('pi')).toThrow(RangeError);
    expect(() => RootReduce('x + 1')).toThrow(RangeError);
  });
});

describe('MATLAB equation tools (rows 12, 13, 14, 16, 18, 23)', () => {
  it.each(ref.isolate)('isolate($eq, $target)', ({ eq, target, value }) => {
    const text = isolate(eq, target);
    expect(text.startsWith(`${target} = `)).toBe(true);
    expectPair(pairOf(text.slice(target.length + 3), P), pairFrom(value), 1e-12);
  });

  it('isolate gives all solutions on request and refuses an equation without one', () => {
    expect(isolate('x^2 = 2', 'x', { all: true })).toEqual(['x = -sqrt(2)', 'x = sqrt(2)']);
    expect(() => isolate('y = 2', 'x')).toThrow(RangeError);
    expect(() => isolate('exp(x) = 0', 'x')).toThrow(RangeError);
  });

  it.each(ref.inverses)('finverse($f)', ({ f, x, fx }) => {
    expectPair(pairOf(finverse(f), { x: fx }), [x, 0], 1e-12);
  });

  it('finverse needs a variable when there are several symbols', () => {
    expect(pairOf(finverse('a*x + b', 'x'), { x: 5, a: 2, b: 1 })[0]).toBeCloseTo(2, 14);
    // MATLAB symvar: `x` is the default variable.
    expect(finverse('a*x + b')).toBe(finverse('a*x + b', 'x'));
    expect(() => finverse('a*t + b')).toThrow(RangeError);
    expect(() => finverse('x + sin(x)')).toThrow(RangeError);
  });

  it.each(ref.poles)('poles($f)', ({ f, interval, rows }) => {
    const r = interval === null ? poles(f, 'x') : poles(f, 'x', interval as [number, number]);
    const got = r.poles.map((p, k) => ({
      at: pairOf(p),
      order: r.orders[k],
      residue: r.residues[k],
    }));
    expect(got.length).toBe(rows.length);
    for (const g of got) {
      const want = rows.find((w) => Math.hypot(g.at[0] - w.pole[0], g.at[1] - w.pole[1]) < 1e-12);
      expect(want).toBeDefined();
      expect(g.order).toBe(want?.order);
      expectPair(pairOf(g.residue), pairFrom(want?.residue), 1e-12);
    }
  });

  it('infinitely many poles need an interval', () => {
    expect(() => poles('tan(x)', 'x')).toThrow(RangeError);
    expect(poles('tan(x)', 'x', [0, 5]).poles).toEqual(['pi/2', '3*pi/2']);
  });

  it('equationsToMatrix: A*x - b is the equation', () => {
    const eqs = ['2*x + a*y = 1', 'x - y = b', '3*(x + y) - z = 2*x + a'];
    const { A, b, variables } = equationsToMatrix(eqs, ['x', 'y', 'z']);
    expect(variables).toEqual(['x', 'y', 'z']);
    const point = { a: 1.7, b: 0.6, x: 0.31, y: -2.2, z: 5.5 };
    const v = [point.x, point.y, point.z];
    eqs.forEach((e, i) => {
      const [left, right] = e.split('=').map((t) => pairOf(t, point)[0]);
      const row = A[i].reduce((s, t, j) => s + pairOf(t, point)[0] * v[j], 0);
      expect(row - pairOf(b[i], point)[0]).toBeCloseTo(left - right, 12);
    });
    expect(equationsToMatrix('q = p').variables).toEqual(['p', 'q']);
    expect(() => equationsToMatrix('x*y = 1', ['x', 'y'])).toThrow(RangeError);
  });

  it('symLinsolve', () => {
    const two = symLinsolve(
      [
        ['a', 1],
        [1, 'a'],
      ],
      [1, 0]
    );
    expect(two.parameters).toEqual([]);
    two.x.forEach((t, k) => expectPair(pairOf(t, P), pairFrom(ref.symLinsolve[k]), 1e-12));
    const three = symLinsolve(
      [
        ['a', 1, 2],
        ['b', 'c', 1],
        [1, 1, 1],
      ],
      [1, 'b', 3]
    );
    three.x.forEach((t, k) => expectPair(pairOf(t, P), pairFrom(ref.symLinsolve3[k]), 1e-12));
  });

  it('symLinsolve: free parameters, no solution, wrong sizes', () => {
    const { x, parameters } = symLinsolve(
      [
        [1, 1, 0],
        [0, 0, 1],
      ],
      ['c', 2]
    );
    expect(parameters).toEqual(['t1']);
    const v = x.map((t) => pairOf(t, { t1: 0.4, c: 3 })[0]);
    expect(v[0] + v[1]).toBeCloseTo(3, 14);
    expect(v[2]).toBe(2);
    expect(() =>
      symLinsolve(
        [
          [1, 1],
          [1, 1],
        ],
        [1, 2]
      )
    ).toThrow(RangeError);
    expect(() => symLinsolve([[1, 1]], [1, 2])).toThrow(RangeError);
  });

  it('findDecoupledBlocks: each block holds only its own and earlier variables', () => {
    const eqs = ['x*y = 6', 'z + w = 3', 'x + y = 5', 'w - z + x = 1', 'u = z*w'];
    const vars = ['x', 'y', 'z', 'w', 'u'];
    const { equationBlocks, variableBlocks } = findDecoupledBlocks(eqs, vars);
    expect(equationBlocks.flat().sort()).toEqual([0, 1, 2, 3, 4]);
    expect(equationBlocks.map((b) => b.length)).toEqual([2, 2, 1]);
    const known = new Set<string>();
    equationBlocks.forEach((block, k) => {
      expect(variableBlocks[k].length).toBe(block.length);
      for (const j of variableBlocks[k]) known.add(vars[j]);
      for (const i of block) {
        for (const name of eqs[i].match(/[a-z]/g) ?? []) expect(known.has(name)).toBe(true);
      }
    });
    expect(findDecoupledBlocks(["x' = y", "y' = 1"], ['x', 'y']).equationBlocks).toEqual([
      [1],
      [0],
    ]);
    expect(() => findDecoupledBlocks(['x = 1'], ['x', 'y'])).toThrow(RangeError);
    expect(() => findDecoupledBlocks(['x = 1', 'x = 2'], ['x', 'y'])).toThrow(RangeError);
  });
});

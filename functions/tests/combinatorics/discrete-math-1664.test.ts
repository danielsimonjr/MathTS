/**
 * Issue #1664 (combinatorics and discrete math, part 2/2), rows 2, 9, 11, 12, 14-28, 30-36,
 * 38, 39 and 42-45.
 *
 * Expected values come from `discrete-math-1664-ref.json`, which `discrete-math-1664-ref.py`
 * writes with SymPy and brute force over the definitions. The Turing machines are the published
 * universal 2-state 3-color machine and the 2- and 4-state busy beavers.
 */
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { BigNumber, Complex, Fraction } from '@danielsimonjr/mathts-core';
import { DenseMatrix } from '@danielsimonjr/mathts-matrix';
import {
  alternatingGroup,
  axiomaticTheory,
  blank,
  blankNullSequence,
  blankSequence,
  booleanFunction,
  cycles,
  dihedralGroup,
  findEquationalProof,
  groupElements,
  groupOrder,
  majority,
  mathieuGroupM11,
  memberQ,
  monsterGroupM,
  noneMatch,
  notElement,
  permutationCycles,
  permutationCyclesQ,
  permutationGroup,
  permutationLength,
  permutationList,
  permutationListQ,
  permutationMax,
  permutationMin,
  permutationOrder,
  permutationPower,
  permutationProduct,
  permutationReplace,
  permutationSupport,
  permuteList,
  proofObject,
  replaceList,
  rightCosetRepresentative,
  satisfiabilityCount,
  satisfiabilityInstances,
  subsetCases,
  subsetCount,
  subsetPosition,
  subsetQ,
  subsetReplace,
  symmetricDifference,
  symmetricGroup,
  turingMachine,
  turingMachineRules,
  unateQ,
  uniqueElements,
  xnor,
  type ListPattern,
  type TuringMachineRule,
  type TuringMachineRuleNumber,
} from '../../src/index.js';

interface TuringCase {
  name: string;
  number: TuringMachineRuleNumber | null;
  table: TuringMachineRule[];
  init: { state: number; position: number; cells: number[]; cyclic: boolean };
  background: number;
  steps: number;
  rows: { state: number; position: number; displacement: number; tape: number[] }[];
}

interface Reference {
  permutations: {
    cases: {
      list: number[];
      cycles: number[][];
      order: string;
      support: number[];
      powers: [number, number[]][];
    }[];
    products: { perms: number[][]; product: number[]; conjugate: number[][] }[];
  };
  cosets: {
    degree: number;
    generators: number[][][];
    order: string;
    reps: { perm: number[]; rep: number[][] }[];
  }[];
  booleans: {
    expr: string;
    vars: string[];
    models: boolean[][];
    positive: boolean[];
    negative: boolean[];
  }[];
  subsets: {
    list: string;
    pattern: string[];
    overlapping: number[][];
    disjoint: number[][];
    replaced: string;
  }[];
  splittings: {
    two: string[][];
    middle: string[][];
    marked: string[];
    ends: Record<string, string[][]>;
  };
  turing: TuringCase[];
}

const ref = JSON.parse(
  readFileSync(new URL('./discrete-math-1664-ref.json', import.meta.url), 'utf8')
) as Reference;

/** Call `f` with an argument that the types forbid. */
const bad = (f: (...args: never[]) => unknown, ...args: unknown[]): unknown =>
  (f as (...args: unknown[]) => unknown)(...args);

describe('permutation functions vs SymPy (rows 14, 16-25)', () => {
  it('converts, measures and raises each permutation to powers', () => {
    for (const c of ref.permutations.cases) {
      const cyc = cycles(c.cycles);
      expect(permutationList(cyc, c.list.length)).toEqual(c.list);
      for (const p of [c.list, cyc]) {
        expect(permutationOrder(p)).toBe(BigInt(c.order));
        expect(permutationSupport(p)).toEqual(c.support);
        expect(permutationLength(p)).toBe(c.support.length);
        expect(permutationMax(p)).toBe(c.support.at(-1) ?? -1);
        expect(permutationMin(p)).toBe(c.support[0] ?? Infinity);
      }
      for (const [e, power] of c.powers) {
        expect(permutationPower(c.list, e)).toEqual(power);
        expect(permutationPower(cyc, BigInt(e))).toEqual(permutationCycles(power));
      }
      expect(permutationListQ(c.list)).toBe(true);
      expect(permutationCyclesQ(cyc)).toBe(true);
    }
  });

  it('multiplies left to right and relabels by conjugation', () => {
    for (const { perms, product, conjugate } of ref.permutations.products) {
      const [p, q, r] = perms as [number[], number[], number[]];
      expect(permutationProduct(p, q, r)).toEqual(product);
      expect(permutationProduct(p, permutationCycles(q), r)).toEqual(permutationCycles(product));
      expect(permutationReplace(permutationCycles(p), q)).toEqual(cycles(conjugate));
      // permuteList acts on positions: applying p then q equals applying the product.
      const list = [...'abcdefgh'];
      expect(permuteList(permuteList(list, p), q)).toEqual(
        permuteList(list, permutationProduct(p, q))
      );
    }
    expect(permutationProduct()).toEqual(cycles([]));
    expect(permutationProduct([1, 0], [0, 2, 1])).toEqual([2, 0, 1]);
  });

  it('replaces points in nested arrays', () => {
    const p = [1, 2, 0];
    expect(permutationReplace(0, p)).toBe(1);
    expect(permutationReplace(7, p)).toBe(7);
    expect(permutationReplace([0, [1, 5], []], p)).toEqual([1, [2, 5], []]);
    expect(() => bad(permutationReplace, 'a', p)).toThrow(TypeError);
    expect(() => permutationReplace(-1, p)).toThrow(RangeError);
    expect(() => permutationReplace([1.5], p)).toThrow(RangeError);
    expect(() => permutationReplace(NaN, p)).toThrow(RangeError);
  });

  it('recognizes valid forms only', () => {
    for (const v of [null, 3, 'x', [1, 2], [0, 0], [0, NaN], [0.5], cycles([[0, 1]]), [0, '1']]) {
      expect(permutationListQ(v)).toBe(false);
    }
    expect(permutationListQ([])).toBe(true);
    const form = (list: unknown): unknown => ({ type: 'Cycles', cycles: list });
    expect(permutationCyclesQ(form([[0, 3], [1]]))).toBe(true);
    for (const v of [form([[0, 0]]), form([[0, 1], [1]]), form([[-1, 2]]), form([3]), [[0, 1]]]) {
      expect(permutationCyclesQ(v)).toBe(false);
    }
  });

  it('rejects bad arguments', () => {
    for (const f of [
      permutationOrder,
      permutationSupport,
      permutationLength,
      permutationMax,
      permutationMin,
      permutationList,
      permutationProduct,
    ]) {
      expect(() => bad(f, 'abc')).toThrow(TypeError);
      expect(() => bad(f, null)).toThrow(TypeError);
      expect(() => bad(f, [0, 0])).toThrow(RangeError);
      expect(() => bad(f, [0, Infinity])).toThrow(RangeError);
    }
    expect(() => permutationList(cycles([[0, 4]]), 4)).toThrow(RangeError);
    expect(() => bad(permutationList, [0], '4')).toThrow(TypeError);
    expect(() => permutationPower([1, 0], 0.5)).toThrow(RangeError);
    expect(() => bad(permutationPower, [1, 0], '2')).toThrow(TypeError);
  });
});

describe('group constructors and coset representatives (rows 15, 28, 39)', () => {
  it('permutationGroup and rightCosetRepresentative match SymPy brute force', () => {
    for (const c of ref.cosets) {
      const g = permutationGroup(
        c.generators.map((x) => cycles(x)),
        c.degree
      );
      expect(g.degree).toBe(c.degree);
      expect(groupOrder(g)).toBe(BigInt(c.order));
      for (const { perm, rep } of c.reps) {
        expect(rightCosetRepresentative(g, perm)).toEqual(cycles(rep));
      }
    }
  });

  it('gives one representative for each right coset', () => {
    const h = permutationGroup([cycles([[0, 1, 2]]), cycles([[0, 1]])], 5);
    const reps = new Set(
      groupElements(symmetricGroup(5)).map((g) => JSON.stringify(rightCosetRepresentative(h, g)))
    );
    expect(reps.size).toBe(120 / 6);
    // An element of the group is represented by the identity.
    expect(rightCosetRepresentative(alternatingGroup(6), cycles([[0, 1, 2, 3, 4]]))).toEqual(
      cycles([])
    );
    // The point 11 is outside M11, and the group is larger than a listing would allow.
    const m11 = mathieuGroupM11();
    const x = cycles([[3, 11]]);
    const rep = rightCosetRepresentative(m11, x);
    expect(
      rightCosetRepresentative(m11, permutationProduct(m11.generators[1] ?? cycles([]), x))
    ).toEqual(rep);
    expect(() => rightCosetRepresentative(monsterGroupM(), [0])).toThrow(RangeError);
    expect(() => bad(rightCosetRepresentative, 5, [0])).toThrow(TypeError);
  });

  it('symmetricGroup has order n! and permutationGroup validates', () => {
    let f = 1n;
    for (let n = 1; n <= 8; n++) {
      f *= BigInt(n);
      const s = symmetricGroup(n);
      expect(groupOrder(s)).toBe(f);
      expect(groupOrder(s.generators)).toBe(f); // by Schreier-Sims, not from knownOrder
    }
    expect(groupOrder(symmetricGroup(25))).toBe(15511210043330985984000000n);
    for (const n of [0, -1, 1.5, NaN, Infinity])
      expect(() => symmetricGroup(n)).toThrow(RangeError);
    expect(() => bad(symmetricGroup, '3')).toThrow(TypeError);
    expect(permutationGroup([])).toEqual({ type: 'PermutationGroup', degree: 0, generators: [] });
    expect(permutationGroup([[0, 1, 2]]).degree).toBe(3);
    expect(groupOrder(permutationGroup(dihedralGroup(7).generators))).toBe(14n);
    expect(() => bad(permutationGroup, cycles([]))).toThrow(TypeError);
    expect(() => bad(permutationGroup, [1, 0])).toThrow(TypeError);
    expect(() => permutationGroup([cycles([[0, 5]])], 5)).toThrow(RangeError);
  });
});

describe('Boolean functions (rows 2, 30, 31, 43, 45)', () => {
  it('counts and lists the models that SymPy finds', () => {
    for (const { expr, vars, models } of ref.booleans) {
      expect(satisfiabilityCount(expr)).toBe(models.length);
      expect(satisfiabilityInstances(expr, undefined, 'all')).toEqual(models);
      expect(satisfiabilityInstances(expr)).toEqual(models.slice(0, 1));
      expect(satisfiabilityInstances(expr, vars, 2)).toEqual(models.slice(0, 2));
      expect(satisfiabilityCount(expr, [...vars, 'unused'])).toBe(2 * models.length);
    }
  });

  it('accepts every function form and a chosen variable order', () => {
    expect(satisfiabilityInstances('a & !b', ['b', 'a'], 'all')).toEqual([[false, true]]);
    expect(satisfiabilityCount((p: boolean, q: boolean) => p !== q)).toBe(2);
    expect(satisfiabilityCount(booleanFunction(30, 3))).toBe(4); // 30 = 0b00011110
    expect(satisfiabilityCount(true)).toBe(1);
    expect(satisfiabilityInstances(true)).toEqual([[]]);
    expect(satisfiabilityInstances(false, undefined, 'all')).toEqual([]);
    expect(satisfiabilityInstances('a', undefined, 0)).toEqual([]);
    // 20 variables: the majority of an odd count is satisfied by half of all assignments.
    expect(satisfiabilityCount(Array.from({ length: 20 }, (_, i) => `v${i}`).join('^'))).toBe(
      2 ** 19
    );
  });

  it('rejects bad arguments', () => {
    expect(() => satisfiabilityCount('a & b', ['a'])).toThrow(RangeError);
    expect(() => satisfiabilityCount('a &')).toThrow(SyntaxError);
    expect(() => bad(satisfiabilityCount, 3)).toThrow(TypeError);
    expect(() => satisfiabilityInstances('a', undefined, -1)).toThrow(RangeError);
    expect(() => satisfiabilityInstances('a', undefined, NaN)).toThrow(RangeError);
    expect(() => bad(satisfiabilityInstances, 'a', undefined, '2')).toThrow(TypeError);
  });

  it('unateQ matches brute force for each literal', () => {
    for (const { expr, vars, positive, negative } of ref.booleans) {
      vars.forEach((v, j) => {
        expect(unateQ(expr, [v])).toBe(positive[j]);
        expect(unateQ(expr, [`!${v}`])).toBe(negative[j]);
      });
      expect(unateQ(expr)).toBe(positive.every(Boolean));
    }
    expect(unateQ('a & !b', ['a', '!b'])).toBe(true);
    expect(unateQ('a', ['other', '!other'])).toBe(true);
    expect(unateQ(true)).toBe(true);
    expect(() => unateQ('a', ['a b'])).toThrow(RangeError);
    expect(() => bad(unateQ, 'a', 'a')).toThrow(TypeError);
    expect(() => bad(unateQ, 'a', [1])).toThrow(TypeError);
  });

  it('majority needs more than half', () => {
    for (let n = 0; n <= 6; n++) {
      for (let m = 0; m < 2 ** n; m++) {
        const bits = Array.from({ length: n }, (_, j) => ((m >> j) & 1) === 1);
        expect(majority(...bits)).toBe(bits.filter(Boolean).length > n / 2);
      }
    }
    expect(majority(1, 0, new Fraction(1, 2))).toBe(true);
    expect(majority(NaN, null, 1)).toBe(false);
  });

  it('xnor is even parity, with the operand types of xor', () => {
    expect(xnor()).toBe(true);
    expect(xnor(1)).toBe(false);
    expect(xnor(0)).toBe(true);
    for (let n = 2; n <= 5; n++) {
      for (let m = 0; m < 2 ** n; m++) {
        const bits = Array.from({ length: n }, (_, j) => ((m >> j) & 1) === 1);
        expect(xnor(...bits)).toBe(bits.filter(Boolean).length % 2 === 0);
      }
    }
    expect(xnor(new Complex(0, 1), new BigNumber(2))).toBe(true);
    expect(xnor(NaN, 0)).toBe(true);
    expect(xnor([1, 0, 1], [1, 1, 0])).toEqual([true, false, false]);
    expect(xnor([[1, 0]], 0)).toEqual([[false, true]]);
    const m = DenseMatrix.fromArray([
      [1, 0],
      [0, 0],
    ]);
    // Boolean results of the logical functions come back as arrays, also for matrix operands.
    expect(xnor(m, m)).toEqual([
      [true, true],
      [true, true],
    ]);
    expect(xnor(m, 1)).toEqual([
      [true, false],
      [false, false],
    ]);
    expect(xnor(m, m, 1)).toEqual([
      [false, false],
      [false, false],
    ]);
  });
});

describe('membership and set functions (rows 9, 11, 12, 35, 38, 44)', () => {
  it('memberQ and noneMatch take values, predicates, wildcards and levels', () => {
    const cases: [unknown[], ListPattern, (1 | 2 | [number, number] | 'all')?, boolean?][] = [
      [[1, 2, 3], 2, 1, true],
      [[1, 2, 3], 4, 1, false],
      [[], blank(), 1, false],
      [[[1, 2], 3], 2, 1, false],
      [[[1, 2], 3], 2, 2, true],
      [[[1, 2], 3], [1, 2], 1, true],
      [[[1, [5]], 3], 5, 'all', true],
      [[1, NaN], NaN, 1, true],
      [['ab', 'c'], /^a/, 1, true],
      [
        [
          [1, 2],
          [3, 3],
        ],
        [blank('x'), blank('x')],
        1,
        true,
      ],
      [
        [
          [1, 2],
          [3, 4],
        ],
        [blank('x'), blank('x')],
        1,
        false,
      ],
      [[[], [1]], [blankNullSequence()], 1, true],
      [[[], 7], [blankSequence()], 1, false],
      [[1, 2], [1, 2], [0, 0], true],
    ];
    for (const [list, pattern, level, expected] of cases) {
      expect(memberQ(list, pattern, level)).toBe(expected);
      expect(noneMatch(list, pattern, level)).toBe(!expected);
    }
    expect(memberQ([1, 3, 4], (x: number) => x % 2 === 0)).toBe(true);
    expect(() => bad(memberQ, 5, 5)).toThrow(TypeError);
    expect(() => bad(noneMatch, 'abc', 'a')).toThrow(TypeError);
    expect(() => memberQ([1], 1, -1)).toThrow(RangeError);
  });

  it('notElement negates domain membership', () => {
    expect(notElement(1.5, 'Integers')).toBe(true);
    expect(notElement(2, 'Integers')).toBe(false);
    expect(notElement(new Complex(0, 1), 'Reals')).toBe(true);
    expect(notElement(new Fraction(1, 3), 'Rationals')).toBe(false);
    expect(String(notElement('z_1664', 'Integers'))).toBe('not (in(z_1664, Integers))');
    expect(() => bad(notElement, null, 'Integers')).toThrow(TypeError);
    expect(() => bad(notElement, 1, 'Nowhere')).toThrow(TypeError);
  });

  it('subsetQ takes the superset first', () => {
    expect(subsetQ([1, 2, 3], [3, 1, 1])).toBe(true);
    expect(subsetQ([3, 1], [1, 2, 3])).toBe(false);
    expect(subsetQ([], [])).toBe(true);
    expect(subsetQ([], [1])).toBe(false);
    expect(subsetQ([[1, 2], NaN], [NaN, [1, 2]])).toBe(true);
    expect(subsetQ(['A', 'b'], ['a'], (x, y) => x.toLowerCase() === y.toLowerCase())).toBe(true);
    expect(() => bad(subsetQ, [1], 1)).toThrow(TypeError);
    expect(() => bad(subsetQ, [1], [1], 'x')).toThrow(TypeError);
  });

  it('symmetricDifference keeps elements of an odd number of lists', () => {
    expect(symmetricDifference([1, 2, 3], [2, 3, 4])).toEqual([1, 4]);
    const lists = [
      [5, 1, 1, 9],
      [1, 5, 7],
      [9, 5, 3],
      [3, 0],
    ];
    const expected = [0, 1, 3, 5, 7, 9].filter(
      (x) => lists.filter((l) => l.includes(x)).length % 2 === 1
    );
    expect(symmetricDifference(...lists)).toEqual(expected);
    expect(symmetricDifference()).toEqual([]);
    expect(symmetricDifference([3, 1, 3])).toEqual([1, 3]);
    expect(symmetricDifference<unknown>([[1], [2], { a: 1 }], [{ a: 1 }, [2]])).toEqual([[1]]);
    expect(symmetricDifference([NaN, 1], [NaN])).toEqual([1]);
    expect(() => bad(symmetricDifference, [1], 2)).toThrow(TypeError);
  });

  it('uniqueElements lists what is in no other list', () => {
    expect(
      uniqueElements([
        [3, 1, 1, 2],
        [2, 4],
        [5, 3, 5],
      ])
    ).toEqual([[1], [4], [5]]);
    expect(uniqueElements([[3, 1, 3]])).toEqual([[3, 1]]);
    expect(uniqueElements([])).toEqual([]);
    expect(uniqueElements([[], [1]])).toEqual([[], [1]]);
    const mod5 = (a: number, b: number): boolean => (a - b) % 5 === 0;
    expect(uniqueElements([[1, 6, 2], [7, 3], [13]], mod5)).toEqual([[1], [], []]);
    expect(() => bad(uniqueElements, [1, 2])).toThrow(TypeError);
    expect(() => bad(uniqueElements, [[1]], 1)).toThrow(TypeError);
  });
});

describe('list and subset patterns (rows 27, 32-34, 36)', () => {
  it('replaceList finds every split', () => {
    const { two, middle, marked, ends } = ref.splittings;
    const s = [...'abcad'];
    const join = (...parts: unknown[]): string[] => parts.map((p) => [p].flat(1).join(''));
    expect(
      replaceList(s, [[blankSequence('x'), blankSequence('y')], ({ x, y }) => join(x, y)])
    ).toEqual(two);
    expect(
      replaceList(s, [
        [blankNullSequence('x'), blank('y'), blankNullSequence('z')],
        ({ x, y, z }) => join(x, y, z),
      ])
    ).toEqual(middle);
    expect(
      replaceList(s, [
        [blank(), blankSequence('x'), 'a', blankNullSequence()],
        ({ x }) => join(x)[0],
      ])
    ).toEqual(marked);
    for (const [word, expected] of Object.entries(ends)) {
      expect(
        replaceList(
          [...word],
          [[blankSequence('x'), blankSequence('y'), blankSequence('x')], ({ x, y }) => join(x, y)]
        )
      ).toEqual(expected);
    }
  });

  it('replaceList handles several rules, limits, tests and whole-expression patterns', () => {
    const even = (v: unknown): boolean => typeof v === 'number' && v % 2 === 0;
    const rules = [
      [[blankNullSequence('x', even), blankNullSequence('r')], ({ x }: { x?: unknown }) => x],
      [[blank(), blankNullSequence()], 'fallback'],
    ] as const;
    expect(replaceList([2, 4, 5], rules)).toEqual([[], [2], [2, 4], 'fallback']);
    expect(replaceList([2, 4, 5], rules, 2)).toEqual([[], [2]]);
    expect(replaceList([2], rules, 0)).toEqual([]);
    expect(replaceList(7, [blank('v', (v) => v === 7), ({ v }) => [v]])).toEqual([[7]]);
    expect(
      replaceList([[1, 2], 3], [[[blank('a'), blank('b')], blank('c')], ({ b }) => b])
    ).toEqual([2]);
    expect(replaceList([1], [])).toEqual([]);
    expect(() => bad(replaceList, [1], [blank()])).toThrow(TypeError);
    expect(() => bad(replaceList, [1], 5)).toThrow(TypeError);
    expect(() => replaceList([1], [[blank()], 1], -1)).toThrow(RangeError);
    expect(() => bad(blank, 5)).toThrow(TypeError);
    expect(() => bad(blankSequence, 'x', 5)).toThrow(TypeError);
    expect(() => blankNullSequence('')).toThrow(TypeError);
  });

  it('subset functions match brute force', () => {
    for (const c of ref.subsets) {
      const list = [...c.list];
      const pattern: ListPattern[] = c.pattern.map((p) =>
        p === '_' ? blank() : p.startsWith('?') ? blank(p.slice(1)) : p
      );
      const pick = (sets: number[][]): string[][] => sets.map((ix) => ix.map((i) => list[i] ?? ''));
      expect(subsetPosition(list, pattern)).toEqual(c.overlapping);
      expect(subsetPosition(list, pattern, { overlaps: false })).toEqual(c.disjoint);
      expect(subsetPosition(list, pattern, { maxCount: 2 })).toEqual(c.overlapping.slice(0, 2));
      expect(subsetCases(list, pattern)).toEqual(pick(c.disjoint));
      expect(subsetCases(list, pattern, { overlaps: true })).toEqual(pick(c.overlapping));
      expect(subsetCount(list, pattern)).toBe(c.disjoint.length);
      expect(subsetCount(list, pattern, { overlaps: true })).toBe(c.overlapping.length);
      expect(subsetReplace(list, [pattern, 'X']).join('')).toBe(c.replaced);
    }
  });

  it('subsetReplace binds names and applies the rules in order', () => {
    const sum = ({ x, y }: Readonly<Record<string, unknown>>): number => Number(x) + Number(y);
    expect(subsetReplace([1, 2, 3, 4, 5], [[blank('x'), blank('y')], sum])).toEqual([3, 7, 5]);
    expect(subsetReplace([1, 2, 3, 4, 5], [[blank('x'), blank('y')], sum], 1)).toEqual([
      3, 3, 4, 5,
    ]);
    expect(
      subsetReplace(
        [...'abcab'],
        [
          [['b', 'c'], 'P'],
          [['a', 'b'], 'Q'],
        ]
      )
    ).toEqual(['Q', 'P', 'a']);
    // Elements that sum to zero, taken in pairs.
    expect(subsetCases([3, -1, 1, -3, 1], [blankSequence('s')], { maxCount: 1 })).toEqual([[3]]);
    expect(() => bad(subsetReplace, [1], ['a', 'b'])).toThrow(TypeError);
    expect(() => bad(subsetCases, [1], 1)).toThrow(TypeError);
    expect(() => bad(subsetCount, 'ab', ['a'])).toThrow(TypeError);
    expect(() => bad(subsetPosition, [1], [1], { overlaps: 'yes' })).toThrow(TypeError);
    expect(() => subsetPosition([1], [1], { maxCount: -1 })).toThrow(RangeError);
  });
});

describe('turingMachine (row 42)', () => {
  it('reproduces the simulated runs, from numbers and from tables', () => {
    for (const c of ref.turing) {
      const { state, position, cells, cyclic } = c.init;
      const tape = cyclic ? cells : { cells, background: c.background };
      const rules = c.number === null ? [c.table] : [c.number, c.table];
      for (const rule of rules) {
        expect(turingMachine(rule, { state, position, tape }, c.steps), c.name).toEqual(c.rows);
      }
    }
    // Published busy-beaver results: 6 steps and 4 ones; 107 steps and 13 ones.
    const beaver = ref.turing.filter((c) => c.name.startsWith('busy'));
    expect(beaver.map((c) => c.rows.length - 1)).toEqual([6, 107]);
  });

  it('decodes the published universal 2-state 3-color rule', () => {
    expect(turingMachineRules([596440, 2, 3])).toEqual([
      [
        [1, 2],
        [1, 1, -1],
      ],
      [
        [1, 1],
        [1, 2, -1],
      ],
      [
        [1, 0],
        [2, 1, 1],
      ],
      [
        [2, 2],
        [1, 0, 1],
      ],
      [
        [2, 1],
        [2, 2, 1],
      ],
      [
        [2, 0],
        [1, 2, -1],
      ],
    ]);
    expect(turingMachineRules(8n ** 4n - 1n)[0]).toEqual([
      [1, 1],
      [2, 1, 1],
    ]);
  });

  it('repeats an array background and validates', () => {
    const right: TuringMachineRule[] = [0, 1, 2].map(
      (c) =>
        [
          [1, c],
          [1, c, 1],
        ] as const
    );
    const run = turingMachine(right, { tape: { cells: [2], background: [0, 1] } }, 4);
    expect(run[4]).toEqual({ state: 1, position: 4, displacement: 4, tape: [2, 1, 0, 1, 0] });
    expect(turingMachine(0, { tape: [1] }, 0)).toEqual([
      { state: 1, position: 0, displacement: 0, tape: [1] },
    ]);
    const tape = { cells: [], background: 0 };
    expect(() => turingMachine(4096, { tape })).toThrow(RangeError);
    expect(() => turingMachine(-1, { tape })).toThrow(RangeError);
    expect(() => turingMachine(NaN, { tape })).toThrow(RangeError);
    expect(() => turingMachine([1, 2, 2, []], { tape })).toThrow(RangeError);
    expect(() => turingMachine(1, { tape }, 1.5)).toThrow(RangeError);
    expect(() => turingMachine(1, { tape: [] })).toThrow(RangeError);
    expect(() => bad(turingMachine, 1, { tape: 'x' })).toThrow(TypeError);
    expect(() => bad(turingMachine, 1, { tape: { cells: [] } })).toThrow(TypeError);
    expect(() => bad(turingMachine, 'x', { tape })).toThrow(TypeError);
    expect(() => bad(turingMachine, [[1, 0]], { tape })).toThrow(TypeError);
    expect(() => bad(turingMachine, 1, null)).toThrow(TypeError);
  });
});

describe('proofObject (row 26)', () => {
  const theory = axiomaticTheory('GroupTheory');

  it('wraps and re-checks the proofs of the prover', () => {
    for (const theorem of [
      'mul(e, mul(a, e)) == a',
      'mul(inv(a), mul(a, b)) == b',
      'mul(a, mul(inv(a), a)) == a',
      'a == a',
    ]) {
      const found = findEquationalProof(theorem, theory);
      expect(found.proved).toBe(true);
      const p = proofObject(found);
      expect(p.verify()).toBe(true);
      expect(p.proofLength).toBe(found.stepCount);
      expect(p.proofGraph.edges).toHaveLength(found.stepCount);
      expect(p.proofGraph.nodes).toHaveLength(found.stepCount + 1);
      expect(p.proofGraph.nodes.at(-1)).toBe(p.theorem.split(' == ')[1]);
      expect(p.toString().split('\n')).toHaveLength(found.stepCount + 1);
    }
  });

  it('rejects a wrong, incomplete or unproved proof', () => {
    const axioms = ['mul(x, e) == x', 'mul(x, y) == mul(y, x)'];
    const step = {
      index: 1,
      from: 'mul(e, a)',
      to: 'mul(a, e)',
      axiom: 'commutativity',
      direction: 'forward',
      substitution: { x: 'e', y: 'a' },
    } as const;
    const last = {
      index: 2,
      from: 'mul(a, e)',
      to: 'a',
      axiom: 'identity',
      direction: 'forward',
      substitution: { x: 'a' },
    } as const;
    const theorem = 'mul(e, a) == a';
    const good = proofObject({ theorem, axioms, steps: [step, last] });
    expect(good.verify()).toBe(true);
    expect(good.proved).toBe(true);
    expect(proofObject({ theorem, axioms, steps: [step] }).verify()).toBe(false);
    expect(proofObject({ theorem, axioms, steps: [last, step] }).verify()).toBe(false);
    // The substitution does not give the stated term.
    const swapped = { ...step, substitution: { x: 'a', y: 'e' } };
    expect(proofObject({ theorem, axioms, steps: [swapped, last] }).verify()).toBe(false);
    // The identity axiom is used in the wrong direction.
    const reversed = { ...last, direction: 'backward' } as const;
    expect(proofObject({ theorem, axioms, steps: [step, reversed] }).verify()).toBe(false);
    // Two subterms change in one step.
    const twice = {
      ...last,
      from: 'f(mul(a, e), mul(a, e))',
      to: 'f(a, a)',
    };
    expect(
      proofObject({ theorem: `${twice.from} == ${twice.to}`, axioms, steps: [twice] }).verify()
    ).toBe(false);
    const open = findEquationalProof('mul(a, b) == mul(b, a)', theory, { maxStates: 200 });
    expect(proofObject(open).proved).toBe(false);
    expect(proofObject(open).verify()).toBe(false);
    expect(() => bad(proofObject, null)).toThrow(TypeError);
    expect(() => bad(proofObject, { theorem, axioms, steps: [{}] })).toThrow(TypeError);
    expect(() => proofObject({ theorem: 'a', axioms, steps: [] })).toThrow(SyntaxError);
  });
});

/**
 * Parity tests for issue #1663 — Boolean algebra, logical connectives,
 * Quine-McCluskey minimization, SymPy 1.14 differential verification,
 * 20-variable safety cap, and PiecewiseExpand.
 */

import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import {
  and,
  or,
  not,
  xor,
  nand,
  nor,
  implies,
  equivalent,
  conjunction,
  disjunction,
  booleanVariables,
  booleanTable,
  booleanFunction,
  booleanMinterms,
  booleanMaxterms,
  booleanCountingFunction,
  booleanConsecutiveFunction,
  booleanConvert,
  booleanMinimize,
  satisfiableQ,
  tautologyQ,
  piecewiseExpand,
  type BooleanNormalForm,
} from '../../src/index.js';

interface BooleanOracleCase {
  expr: string;
  vars: string[];
  truthTableAscending: boolean[];
  truthTableWolfram: boolean[];
  ruleIndex: string;
  minterms: number[];
  maxterms: number[];
  satisfiable: boolean;
  tautology: boolean;
}

const oracle: { boolean: BooleanOracleCase[] } = JSON.parse(
  readFileSync(new URL('./combinatorics-1663-sympy-ref.json', import.meta.url), 'utf8')
);

describe('issue #1663 — logical connectives (existing and/or/not/xor untouched)', () => {
  it('preserves existing and/or/not/xor and implements nand/nor/implies/equivalent/conjunction/disjunction', () => {
    expect(and(true, false)).toBe(false);
    expect(or(true, false)).toBe(true);
    expect(not(true)).toBe(false);
    expect(xor(true, true)).toBe(false);

    expect(nand(true, true)).toBe(false);
    expect(nand(true, false)).toBe(true);
    expect(nand(true, true, true)).toBe(false);
    expect(nand(true, 0, true)).toBe(true);

    expect(nor(false, false)).toBe(true);
    expect(nor(false, true)).toBe(false);
    expect(nor(0, false, NaN)).toBe(true);

    expect(implies(true, false)).toBe(false);
    expect(implies(true, true)).toBe(true);
    expect(implies(false, false)).toBe(true);
    expect(implies(false, true)).toBe(true);

    expect(equivalent(true, true, 1)).toBe(true);
    expect(equivalent(false, 0, false)).toBe(true);
    expect(equivalent(true, false)).toBe(false);
    expect(equivalent(true)).toBe(true);

    expect(conjunction(true, 1, 'ok')).toBe(true);
    expect(conjunction(true, 0)).toBe(false);
    expect(conjunction()).toBe(true);

    expect(disjunction(false, 0, true)).toBe(true);
    expect(disjunction(false, 0, NaN)).toBe(false);
    expect(disjunction()).toBe(false);
  });
});

describe('issue #1663 — Boolean algebra differential tests against SymPy 1.14.0', () => {
  it('matches SymPy truth tables, SAT, tautology, minterms, maxterms, and all normal forms', () => {
    const forms: BooleanNormalForm[] = [
      'DNF',
      'CNF',
      'ANF',
      'NAND',
      'NOR',
      'AND',
      'OR',
      'ESOP',
      'BFF',
    ];

    for (const tc of oracle.boolean) {
      expect(booleanVariables(tc.expr)).toEqual(tc.vars);
      expect(booleanTable(tc.expr, tc.vars)).toEqual(tc.truthTableWolfram);
      expect(booleanTable(tc.expr, tc.vars, { order: 'ascending' })).toEqual(
        tc.truthTableAscending
      );
      expect(satisfiableQ(tc.expr, tc.vars)).toBe(tc.satisfiable);
      expect(tautologyQ(tc.expr, tc.vars)).toBe(tc.tautology);

      // BooleanFunction from rule index and from Wolfram truth table agree
      const bfIdx = booleanFunction(BigInt(tc.ruleIndex), tc.vars.length);
      const bfTab = booleanFunction(tc.truthTableWolfram);
      expect(bfIdx.index).toBe(bfTab.index);
      expect(bfIdx.truthTable('wolfram')).toEqual(tc.truthTableWolfram);
      expect(bfIdx.truthTable('ascending')).toEqual(tc.truthTableAscending);

      // Minterms and maxterms reconstruct identical truth tables
      const minExpr = booleanMinterms(tc.minterms, tc.vars);
      const maxExpr = booleanMaxterms(tc.maxterms, tc.vars);
      expect(booleanTable(minExpr, tc.vars, { order: 'ascending' })).toEqual(
        tc.truthTableAscending
      );
      expect(booleanTable(maxExpr, tc.vars, { order: 'ascending' })).toEqual(
        tc.truthTableAscending
      );

      // Every normal form conversion preserves exact truth table
      for (const form of forms) {
        const converted = booleanConvert(tc.expr, form, tc.vars);
        expect(booleanTable(converted, tc.vars, { order: 'ascending' })).toEqual(
          tc.truthTableAscending
        );
      }

      // Minimized DNF / CNF preserve truth table and reduce redundant consensus term
      const minDnf = booleanMinimize(tc.expr, 'DNF', tc.vars);
      const minCnf = booleanMinimize(tc.expr, 'CNF', tc.vars);
      expect(booleanTable(minDnf, tc.vars, { order: 'ascending' })).toEqual(tc.truthTableAscending);
      expect(booleanTable(minCnf, tc.vars, { order: 'ascending' })).toEqual(tc.truthTableAscending);
    }
  });

  it('Quine-McCluskey eliminates consensus terms exactly', () => {
    // (a && b) || (!a && c) || (b && c) minimizes to 2 clauses: (a && b) || (!a && c)
    const min = booleanMinimize('(a && b) || (!a && c) || (b && c)', 'DNF', ['a', 'b', 'c']);
    expect(min.op).toBe('or');
    if (min.op === 'or') {
      expect(min.args.length).toBe(2);
    }
  });

  it('booleanFunction supports Wolfram Rule 30 and rule-list specifications', () => {
    const rule30 = booleanFunction(30, 3);
    expect(rule30.truthTable('wolfram')).toEqual([
      false,
      false,
      false,
      true,
      true,
      true,
      true,
      false,
    ]);
    expect(rule30.evaluate(true, false, false)).toBe(true);
    expect(rule30.evaluate(true, true, true)).toBe(false);
    expect(rule30.evaluate(false, false, false)).toBe(false);

    const xorFromRules = booleanFunction([
      [[true, false], true],
      [[false, true], true],
    ]);
    expect(xorFromRules.index).toBe(6n);
    expect(xorFromRules.evaluate(true, true)).toBe(false);
    expect(xorFromRules.evaluate(true, false)).toBe(true);
  });

  it('booleanCountingFunction and booleanConsecutiveFunction match Wolfram conventions', () => {
    // At most 1 of 3 true: minterms 0, 1, 2, 4 -> 1 + 2 + 4 + 16 = 23
    const atMost1 = booleanCountingFunction(1, 3);
    expect(atMost1.index).toBe(23n);
    expect(atMost1.evaluate(true, false, false)).toBe(true);
    expect(atMost1.evaluate(true, true, false)).toBe(false);

    // Exactly 2 of 3 true: minterms 3, 5, 6 -> 8 + 32 + 64 = 104
    const exact2 = booleanCountingFunction([2], 3);
    expect(exact2.index).toBe(104n);

    // Between 1 and 2 of 3 true
    const range12 = booleanCountingFunction([1, 2], 3);
    expect(range12.evaluate(false, false, false)).toBe(false);
    expect(range12.evaluate(true, true, true)).toBe(false);
    expect(range12.evaluate(true, false, false)).toBe(true);

    // Set of allowed counts [[0, 3]] -> all false or all true (m=0, m=7 -> 1 + 128 = 129)
    const set03 = booleanCountingFunction([[0, 3]], 3);
    expect(set03.index).toBe(129n);

    // At least 2 consecutive trues in 4 variables
    const run2 = booleanConsecutiveFunction(2, 4);
    expect(run2.evaluate(true, true, false, false)).toBe(true);
    expect(run2.evaluate(true, false, true, false)).toBe(false);
    expect(run2.evaluate(false, true, true, true)).toBe(true);

    // Longest run exactly 2 in 4 variables
    const exactRun2 = booleanConsecutiveFunction([2], 4);
    expect(exactRun2.evaluate(true, true, false, false)).toBe(true);
    expect(exactRun2.evaluate(false, true, true, true)).toBe(false);
  });

  it('enforces the 20-variable cap with RangeError and validates bad inputs', () => {
    const vars21 = Array.from({ length: 21 }, (_, i) => `v${i}`);
    expect(() => booleanTable('v0', vars21)).toThrow(RangeError);
    expect(() => booleanFunction(0n, 21)).toThrow(RangeError);
    expect(() => booleanCountingFunction(1, 21)).toThrow(RangeError);
    expect(() => booleanConsecutiveFunction(1, 21)).toThrow(RangeError);
    expect(() => booleanMinterms([0], vars21)).toThrow(RangeError);
    expect(() => booleanMaxterms([0], vars21)).toThrow(RangeError);
    expect(() => satisfiableQ(vars21.join(' || '))).toThrow(RangeError);
    expect(() => tautologyQ(vars21.join(' || '))).toThrow(RangeError);
    expect(() => booleanConvert('a && b', 'INVALID' as never)).toThrow(RangeError);
    expect(() => booleanMinimize('a && b', 'INVALID' as never)).toThrow(RangeError);
    expect(() => booleanVariables(123 as never)).toThrow(TypeError);
  });
});

describe('issue #1663 — piecewiseExpand', () => {
  it('flattens abs, unitStep, max, nested Piecewise, and prunes under assumptions', () => {
    // |x| + |x - 2|
    const pw = piecewiseExpand({
      op: 'add',
      args: [
        { op: 'abs', args: ['x'] },
        { op: 'abs', args: ['x - 2'] },
      ],
    });
    expect(pw.type).toBe('Piecewise');
    for (const x of [-3, -0.5, 0, 0.5, 1, 2, 4.5]) {
      expect(pw.evaluate({ x })).toBeCloseTo(Math.abs(x) + Math.abs(x - 2), 12);
    }

    // Assumption x >= 0 prunes negative branch of abs(x)
    const pruned = piecewiseExpand({ op: 'abs', args: ['x'] }, { assumptions: ['x >= 0'] });
    expect(pruned.pieces.length).toBe(1);
    expect(pruned.pieces[0]?.value).toBe('x');
    expect(pruned.evaluate({ x: 5 })).toBe(5);

    // Nested Piecewise + max
    const nested = piecewiseExpand({
      type: 'Piecewise',
      pieces: [
        {
          value: { op: 'max', args: ['x', 1] },
          condition: 'x >= 0',
        },
      ],
      defaultValue: { op: 'neg', args: ['x'] },
    });
    for (const x of [-2, -0.2, 0, 0.5, 1, 3]) {
      const expected = x >= 0 ? Math.max(x, 1) : -x;
      expect(nested.evaluate({ x })).toBeCloseTo(expected, 12);
    }

    // sign and unitStep
    const sgn = piecewiseExpand({ op: 'sign', args: ['x'] });
    expect(sgn.evaluate({ x: -2 })).toBe(-1);
    expect(sgn.evaluate({ x: 0 })).toBe(0);
    expect(sgn.evaluate({ x: 3 })).toBe(1);

    const step = piecewiseExpand({ op: 'unitStep', args: ['x'] });
    expect(step.evaluate({ x: -1 })).toBe(0);
    expect(step.evaluate({ x: 0 })).toBe(1);
    expect(step.evaluate({ x: 2 })).toBe(1);

    expect(() => piecewiseExpand(NaN)).toThrow(RangeError);
    expect(() => piecewiseExpand({} as never)).toThrow(TypeError);
  });
});

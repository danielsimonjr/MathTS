/**
 * Issue #1625, rows 2, 4, 25-33 and 38: symbolic functions, truth values, matrix variables and
 * preferences. No engine here has these MATLAB functions; the oracle is the documented behaviour of
 * MATLAB (`symfun`, `symFunType`, `symmatrix`, `sympref`), and values come from ordinary arithmetic.
 */
import { afterEach, describe, expect, it } from 'vitest';
import {
  type SymExpr,
  SymFunction,
  SymMatrixExpr,
  argnames,
  sym,
  symFunType,
  symfalse,
  symfun,
  symfunmatrix,
  symfunmatrix2symfun,
  symmatrix,
  symmatrix2sym,
  sympref,
  symsum,
  symtrue,
} from '../../../../cas/src/domain/index.js';
import { evaluate } from '../../../src/support/evaluate.js';
import { heaviside } from '../../../src/index.js';
import { not, or, xor } from '../../../src/typed/logical.js';
import { asPair, pairOf, wrongType } from '../exact-text.js';

describe('symfun and symFunType', () => {
  it('symfun creates a function of named arguments', () => {
    const f = symfun('x^2 + y', ['x', 'y']);
    expect(f).toBeInstanceOf(SymFunction);
    expect(argnames(f)).toEqual(['x', 'y']);
    expect(pairOf(f.call(3, 'a').expr, { a: 5 })[0]).toBe(14);
    // Arguments are exchanged at the same time, not one after the other.
    expect(pairOf(symfun('x - y', ['x', 'y']).call('y', 'x').expr, { x: 1, y: 5 })[0]).toBe(4);
    // An argument need not occur, and another symbol stays.
    expect(pairOf(symfun('k*x', ['x', 'z']).call(2, 9).expr, { k: 7 })[0]).toBe(14);
    expect(() => f.call(1)).toThrow(RangeError);
    expect(() => symfun('x', [])).toThrow(RangeError);
    expect(() => symfun('x', ['x', 'x'])).toThrow();
    expect(() => symfun('', 'x')).toThrow(TypeError);
  });

  it.each([
    ['x^2 + 1', 'plus'],
    ['x*y', 'times'],
    ['x/y', 'times'],
    ['x*x', 'power'],
    ['sqrt(x)', 'power'],
    ['sin(x)', 'sin'],
    ['x', 'variable'],
    ['pi', 'constant'],
    ['5', 'integer'],
    ['2/3', 'rational'],
    ['x == 2', 'eq'],
    ['x != 2', 'ne'],
    ['x < 2', 'lt'],
    ['x > 2', 'lt'],
    ['x >= 2', 'le'],
    ['x > 0 && y > 0', 'and'],
    ['x > 0 || y > 0', 'or'],
  ])('symFunType(%s) is %s', (text, type) => {
    expect(symFunType(text)).toBe(type);
  });

  it('symFunType keeps the shape and rejects empty text', () => {
    expect(
      symFunType([
        ['x', 'x + 1'],
        ['7', 'cos(x)'],
      ])
    ).toEqual([
      ['variable', 'plus'],
      ['integer', 'cos'],
    ]);
    expect(symFunType(symtrue)).toBe('logicalconstant');
    expect(() => symFunType('')).toThrow(TypeError);
  });
});

describe('symbolic truth values and logical operators', () => {
  it('or, xor and not combine symbolic conditions', () => {
    const [p, q] = [sym('x > 1'), sym('y > 1')];
    const at = (v: unknown, x: number, y: number): unknown => {
      const text = (v as SymExpr).expr;
      return evaluate(text.replace(/!/g, 'not ').replace(/\|\|/g, 'or'), { x, y });
    };
    for (const x of [0, 2]) {
      for (const y of [0, 2]) {
        expect(at(or(p, q), x, y)).toBe(x > 1 || y > 1);
        expect(at(xor(p, q), x, y)).toBe(x > 1 !== y > 1);
        expect(at(not(p), x, y)).toBe(x <= 1);
        // The operand of xor is a disjunction: it needs parentheses.
        expect(at(xor(or(p, q), q), x, y)).toBe((x > 1 || y > 1) !== y > 1);
      }
    }
  });

  it('constants simplify and numbers keep their result', () => {
    expect(or(symtrue, sym('x > 1'))).toBe(true);
    expect(not(symfalse)).toBe(true);
    expect(or(0, 2)).toBe(true);
    expect(xor(1, 1)).toBe(false);
    expect(not(0)).toBe(true);
  });
});

describe('matrix variables', () => {
  const A = symmatrix('A', [2, 3]);
  const B = symmatrix('B', [3, 2]);

  it('operations check sizes and keep the variables whole', () => {
    const C = A.mul(B).add([
      [1, 0],
      [0, 1],
    ]);
    expect(C).toBeInstanceOf(SymMatrixExpr);
    expect(C.size).toEqual([2, 2]);
    expect(C.toString()).toBe('A*B + [[1, 0], [0, 1]]');
    expect(() => A.mul(A)).toThrow(RangeError);
    expect(() => A.add(B)).toThrow(RangeError);
    expect(() => A.det()).toThrow(RangeError);
    expect(() => symmatrix('A', [2, -1])).toThrow(RangeError);
    expect(() => symmatrix('1A', 2)).toThrow();
    expect(() => symmatrix2sym(wrongType<SymMatrixExpr>('A'))).toThrow(TypeError);
  });

  it('symmatrix2sym writes the entries', () => {
    const M = symmatrix2sym(A.mul(B)).toArray();
    const scope = {
      A1_1: 1,
      A1_2: 2,
      A1_3: 3,
      A2_1: 4,
      A2_2: 5,
      A2_3: 6,
      B1_1: 1,
      B1_2: 0,
      B2_1: 2,
      B2_2: 1,
      B3_1: 0,
      B3_2: 3,
    };
    // [1 2 3; 4 5 6]*[1 0; 2 1; 0 3] = [5 11; 14 23]
    expect(M.map((r) => r.map((v) => pairOf(v, scope)[0]))).toEqual([
      [5, 11],
      [14, 23],
    ]);
    const S = symmatrix('S', 2);
    const inv = symmatrix2sym(S.inv().mul(S)).toArray();
    const at = { S1_1: 2, S1_2: 1, S2_1: 7, S2_2: 5 };
    inv.forEach((r, i) =>
      r.forEach((v, j) => expect(pairOf(v, at)[0]).toBeCloseTo(i === j ? 1 : 0, 12))
    );
    expect(pairOf(symmatrix2sym(S.det()).toArray()[0][0], at)[0]).toBe(3);
    expect(pairOf(symmatrix2sym(S.pow(2).trace()).toArray()[0][0], at)[0]).toBe(43);
  });

  it('symfunmatrix and symfunmatrix2symfun', () => {
    const [P, Q] = [symmatrix('P', 2), symmatrix('Q', 2)];
    const f = symfunmatrix(P.mul(Q).sub(Q.mul(P)), [P, Q]);
    expect(
      f
        .call(
          [
            [0, 1],
            [0, 0],
          ],
          [
            [0, 0],
            [1, 0],
          ]
        )
        .toArray()
    ).toEqual([
      ['1', '0'],
      ['0', '-1'],
    ]);
    expect(f.toString()).toBe('f(P, Q) = P*Q - Q*P');
    const g = symfunmatrix2symfun(symfunmatrix(P.det(), P));
    expect(argnames(g[0][0])).toEqual(['P1_1', 'P1_2', 'P2_1', 'P2_2']);
    expect(g[0][0].call(1, 2, 3, 4).expr).toBe('-2');
    expect(() =>
      f.call([
        [1, 0],
        [0, 1],
      ])
    ).toThrow(RangeError);
    expect(() => symfunmatrix(P, wrongType<SymMatrixExpr>('P'))).toThrow(TypeError);
  });
});

describe('sympref', () => {
  afterEach(() => void sympref('default'));

  it('reads, changes and resets preferences', () => {
    expect(sympref('HeavisideAtOrigin')).toBe(0.5);
    expect(sympref('HeavisideAtOrigin', 1)).toBe(0.5);
    expect(sympref().HeavisideAtOrigin).toBe(1);
    sympref('HeavisideAtOrigin', 'default');
    expect(sympref('HeavisideAtOrigin')).toBe(0.5);
    // The sum over k >= 0 of heaviside(k)/2^k is h + 1 with h the value at the origin.
    expect(asPair(symsum('heaviside(k)*(1/2)^k', 'k', 0, 'Infinity'))[0]).toBe(1.5);
    sympref('HeavisideAtOrigin', 1);
    expect(asPair(symsum('heaviside(k)*(1/2)^k', 'k', 0, 'Infinity'))[0]).toBe(2);
    expect(heaviside(0)).toBe(0.5); // the numeric function does not change
  });

  it('FloatingPointOutput changes the text only', () => {
    const e = sym('x/4');
    sympref('FloatingPointOutput', true);
    expect(e.toString()).toContain('0.25');
    expect(e.expr).not.toContain('0.25');
  });

  it('rejects unknown names and values', () => {
    expect(() => sympref(wrongType<'HeavisideAtOrigin'>('NoSuchName'))).toThrow(RangeError);
    expect(() => sympref('HeavisideAtOrigin', NaN)).toThrow();
    expect(() => sympref('FourierParameters', wrongType<[number, number]>([0, 1]))).toThrow();
  });
});

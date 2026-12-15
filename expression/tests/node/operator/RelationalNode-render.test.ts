/**
 * Sprint 2R clone-merge (RelationalNode._toString / _toTex) — independent string
 * oracles. Expected literals are built from operatorMap / latexOperators and the
 * documented wrap rules, not by round-tripping the renderer.
 *
 * Parser note: a two-operand comparison is OperatorNode, not RelationalNode.
 * Every case below is a chain (params.length >= 3) so it hits renderRelational.
 */
import { describe, it, expect } from 'vitest';
import { parse } from '../../helpers/bootstrap.js';

function relational(expr: string): {
  isRelationalNode?: boolean;
  toString: (options?: { parenthesis?: 'keep' | 'auto' | 'all' }) => string;
  toHTML: (options?: { parenthesis?: 'keep' | 'auto' | 'all' }) => string;
  toTex: (options?: { parenthesis?: 'keep' | 'auto' | 'all' }) => string;
} {
  const node = parse(expr) as {
    isRelationalNode?: boolean;
    toString: (options?: { parenthesis?: 'keep' | 'auto' | 'all' }) => string;
    toHTML: (options?: { parenthesis?: 'keep' | 'auto' | 'all' }) => string;
    toTex: (options?: { parenthesis?: 'keep' | 'auto' | 'all' }) => string;
  };
  expect(node.isRelationalNode).toBe(true);
  return node;
}

describe('RelationalNode render oracle — chained comparisons', () => {
  it('toString keep: a < x <= y', () => {
    expect(relational('a < x <= y').toString()).toBe('a < x <= y');
    expect(relational('a < x <= y').toString({ parenthesis: 'keep' })).toBe('a < x <= y');
  });

  it('toString auto matches keep when the source has no ParenthesisNodes', () => {
    expect(relational('a < x <= y').toString({ parenthesis: 'auto' })).toBe('a < x <= y');
  });

  it('toTex keep: SymbolNode leading space + latexOperators.smaller / smallerEq', () => {
    // SymbolNode TeX is " a"; latexOperators.smaller is "<"; smallerEq is "\\leq".
    expect(relational('a < x <= y').toTex()).toBe(' a< x\\leq y');
    expect(relational('a < x <= y').toTex({ parenthesis: 'keep' })).toBe(' a< x\\leq y');
  });

  it('toTex auto matches keep when the source has no ParenthesisNodes', () => {
    expect(relational('a < x <= y').toTex({ parenthesis: 'auto' })).toBe(' a< x\\leq y');
  });

  it('toString all wraps every operand including symbols', () => {
    expect(relational('a < x <= y').toString({ parenthesis: 'all' })).toBe('(a) < (x) <= (y)');
  });

  it('toTex all wraps every operand with \\left( \\right)', () => {
    expect(relational('a < x <= y').toTex({ parenthesis: 'all' })).toBe(
      '\\left( a\\right)<\\left( x\\right)\\leq\\left( y\\right)'
    );
  });

  it('toString / toTex use operatorMap and latexOperators for == / !=', () => {
    expect(relational('a == x != y').toString()).toBe('a == x != y');
    expect(relational('a == x != y').toTex()).toBe(' a= x\\neq y');
  });
});

describe('RelationalNode render oracle — precedence wrapping', () => {
  it('toString keep: add binds tighter than relational, so 1 + 2 is not wrapped', () => {
    expect(relational('1 + 2 < 3 < 4').toString()).toBe('1 + 2 < 3 < 4');
  });

  it('toString all wraps every RelationalNode operand, including constants', () => {
    expect(relational('1 + 2 < 3 < 4').toString({ parenthesis: 'all' })).toBe(
      '(1 + 2) < (3) < (4)'
    );
  });

  it('toTex keep: add TeX is "1+2", joins are latexOperators.smaller with no extra spaces', () => {
    expect(relational('1 + 2 < 3 < 4').toTex()).toBe('1+2<3<4');
  });

  it('toTex all wraps every operand with \\left( \\right)', () => {
    expect(relational('1 + 2 < 3 < 4').toTex({ parenthesis: 'all' })).toBe(
      '\\left(1+2\\right)<\\left(3\\right)<\\left(4\\right)'
    );
  });
});

describe('RelationalNode render oracle — parenthesis keep vs auto', () => {
  it('toString keep preserves source parentheses on an additive operand', () => {
    expect(relational('(a + x) < y < z').toString({ parenthesis: 'keep' })).toBe('(a + x) < y < z');
  });

  it('toString auto drops source parentheses when add already binds tighter', () => {
    expect(relational('(a + x) < y < z').toString({ parenthesis: 'auto' })).toBe('a + x < y < z');
  });

  it('toTex keep wraps the ParenthesisNode with \\left( \\right)', () => {
    expect(relational('(a + x) < y < z').toTex({ parenthesis: 'keep' })).toBe(
      '\\left( a+ x\\right)< y< z'
    );
  });

  it('toTex auto drops the ParenthesisNode wrapper', () => {
    expect(relational('(a + x) < y < z').toTex({ parenthesis: 'auto' })).toBe(' a+ x< y< z');
  });
});

describe('RelationalNode render oracle — HTML chain', () => {
  const op = (glyph: string): string =>
    '<span class="math-operator math-binary-operator math-explicit-binary-operator">' +
    glyph +
    '</span>';
  const wrap = (inner: string): string =>
    '<span class="math-parenthesis math-round-parenthesis">(</span>' +
    inner +
    '<span class="math-parenthesis math-round-parenthesis">)</span>';
  const sym = (name: string): string => '<span class="math-symbol">' + name + '</span>';
  const num = (value: string): string => '<span class="math-number">' + value + '</span>';

  it('toHTML keep: a < x <= y', () => {
    expect(relational('a < x <= y').toHTML()).toBe(
      sym('a') + op('&lt;') + sym('x') + op('&lt;=') + sym('y')
    );
  });

  it('toHTML all wraps every operand including symbols', () => {
    expect(relational('a < x <= y').toHTML({ parenthesis: 'all' })).toBe(
      wrap(sym('a')) + op('&lt;') + wrap(sym('x')) + op('&lt;=') + wrap(sym('y'))
    );
  });

  it('toHTML keep: add binds tighter than relational, so 1 + 2 is not wrapped', () => {
    const addHtml = num('1') + op('+') + num('2');
    expect(relational('1 + 2 < 3 < 4').toHTML()).toBe(
      addHtml + op('&lt;') + num('3') + op('&lt;') + num('4')
    );
  });

  it('toHTML all wraps every RelationalNode operand, including the add subtree', () => {
    const addHtml = num('1') + op('+') + num('2');
    expect(relational('1 + 2 < 3 < 4').toHTML({ parenthesis: 'all' })).toBe(
      wrap(addHtml) + op('&lt;') + wrap(num('3')) + op('&lt;') + wrap(num('4'))
    );
  });
});

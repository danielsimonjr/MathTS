import { field, invoke } from '../helpers/runtime.js';
/**
 * Direct unit tests for expression/src/parsing/parse.ts.
 *
 * This file imports `createParse` from `'../../src/parsing/parse.js'` so that the CDG
 * tool counts `parse.ts` as directly tested.  The tests exercise the full
 * grammar surface produced by the factory's returned `parse` function.
 */
import { describe, it, expect } from 'vitest';

// ── The target symbol that must be imported directly from parse.ts ────────────
import { createParse } from '../../src/parsing/parse.js';
import { parse } from '../helpers/wired-parse.js';

// ─────────────────────────────────────────────────────────────────────────────
// Helpers
// ─────────────────────────────────────────────────────────────────────────────

function propertiesOf(node: unknown) {
  const properties = field(node, 'properties');
  if (!properties || typeof properties !== 'object') throw new Error('Expected properties');
  return properties;
}
function nodeType(node: unknown) {
  return field(node, 'type');
}
// ═════════════════════════════════════════════════════════════════════════════
// Tests
// ═════════════════════════════════════════════════════════════════════════════

// ─── Factory metadata ─────────────────────────────────────────────────────────

describe('createParse – factory metadata', () => {
  it('createParse is a function', () => {
    expect(typeof createParse).toBe('function');
  });

  it('createParse.fn is "parse"', () => {
    expect(createParse.fn).toBe('parse');
  });

  it('createParse.isFactory is true', () => {
    expect(createParse.isFactory).toBe(true);
  });

  it('createParse.dependencies includes required deps', () => {
    const deps: string[] = createParse.dependencies;
    expect(deps).toContain('typed');
    expect(deps).toContain('numeric');
    expect(deps).toContain('ConstantNode');
    expect(deps).toContain('SymbolNode');
    expect(deps).toContain('OperatorNode');
  });

  it('parse function is callable', () => {
    expect(typeof parse).toBe('function');
  });
});

// ─── Numeric literals ─────────────────────────────────────────────────────────

describe('parse – numeric literals', () => {
  it('parses integer into ConstantNode', () => {
    const node = parse('42');
    expect(nodeType(node)).toBe('ConstantNode');
    expect(field(node, 'value')).toBe(42);
  });

  it('parses zero', () => {
    const node = parse('0');
    expect(nodeType(node)).toBe('ConstantNode');
    expect(field(node, 'value')).toBe(0);
  });

  it('parses a floating-point number', () => {
    const node = parse('3.14');
    expect(nodeType(node)).toBe('ConstantNode');
    expect(field(node, 'value')).toBeCloseTo(3.14);
  });

  it('parses scientific notation 1.5e3', () => {
    const node = parse('1.5e3');
    expect(nodeType(node)).toBe('ConstantNode');
    expect(field(node, 'value')).toBe(1500);
  });

  it('parses scientific notation with negative exponent 2.5e-2', () => {
    const node = parse('2.5e-2');
    expect(nodeType(node)).toBe('ConstantNode');
    expect(field(node, 'value')).toBeCloseTo(0.025);
  });

  it('parses negative number -5 via unary minus', () => {
    const node = parse('-5');
    expect(nodeType(node)).toBe('OperatorNode');
    expect(field(node, 'fn')).toBe('unaryMinus');
    expect(nodeType(field(node, 'args', 0))).toBe('ConstantNode');
    expect(field(node, 'args', 0, 'value')).toBe(5);
  });

  it('parses unary plus +3', () => {
    const node = parse('+3');
    expect(nodeType(node)).toBe('OperatorNode');
    expect(field(node, 'fn')).toBe('unaryPlus');
  });
});

// ─── Boolean and special constants ────────────────────────────────────────────

describe('parse – boolean and special constants', () => {
  it('parses true into ConstantNode(true)', () => {
    const node = parse('true');
    expect(nodeType(node)).toBe('ConstantNode');
    expect(field(node, 'value')).toBe(true);
  });

  it('parses false into ConstantNode(false)', () => {
    const node = parse('false');
    expect(nodeType(node)).toBe('ConstantNode');
    expect(field(node, 'value')).toBe(false);
  });

  it('parses null into ConstantNode(null)', () => {
    const node = parse('null');
    expect(nodeType(node)).toBe('ConstantNode');
    expect(field(node, 'value')).toBeNull();
  });

  it('parses undefined into ConstantNode(undefined)', () => {
    const node = parse('undefined');
    expect(nodeType(node)).toBe('ConstantNode');
    expect(field(node, 'value')).toBeUndefined();
  });

  it('parses empty string into ConstantNode(undefined)', () => {
    const node = parse('');
    expect(nodeType(node)).toBe('ConstantNode');
    expect(field(node, 'value')).toBeUndefined();
  });
});

// ─── String literals ──────────────────────────────────────────────────────────

describe('parse – string literals', () => {
  it('parses double-quoted string into ConstantNode', () => {
    const node = parse('"hello"');
    expect(nodeType(node)).toBe('ConstantNode');
    expect(field(node, 'value')).toBe('hello');
  });

  it('parses single-quoted string into ConstantNode', () => {
    const node = parse("'world'");
    expect(nodeType(node)).toBe('ConstantNode');
    expect(field(node, 'value')).toBe('world');
  });

  it('parses escaped newline in string', () => {
    const node = parse('"line1\\nline2"');
    expect(field(node, 'value')).toBe('line1\nline2');
  });

  it('parses escaped tab in string', () => {
    const node = parse('"a\\tb"');
    expect(field(node, 'value')).toBe('a\tb');
  });

  it('parses unicode escape sequence in string', () => {
    const node = parse('"\\u0041"');
    expect(field(node, 'value')).toBe('A');
  });
});

// ─── Symbol nodes ─────────────────────────────────────────────────────────────

describe('parse – symbol nodes', () => {
  it('parses variable name x into SymbolNode', () => {
    const node = parse('x');
    expect(nodeType(node)).toBe('SymbolNode');
    expect(field(node, 'name')).toBe('x');
  });

  it('parses underscore-prefixed variable', () => {
    const node = parse('_myVar');
    expect(nodeType(node)).toBe('SymbolNode');
    expect(field(node, 'name')).toBe('_myVar');
  });

  it('parses dollar-prefixed variable', () => {
    const node = parse('$val');
    expect(nodeType(node)).toBe('SymbolNode');
    expect(field(node, 'name')).toBe('$val');
  });

  it('parses multi-character identifier', () => {
    const node = parse('alpha123');
    expect(nodeType(node)).toBe('SymbolNode');
    expect(field(node, 'name')).toBe('alpha123');
  });
});

// ─── Arithmetic operators ─────────────────────────────────────────────────────

describe('parse – arithmetic operators', () => {
  it('parses addition "1 + 2"', () => {
    const node = parse('1 + 2');
    expect(nodeType(node)).toBe('OperatorNode');
    expect(field(node, 'op')).toBe('+');
    expect(field(node, 'fn')).toBe('add');
    expect(field(node, 'args', 0, 'value')).toBe(1);
    expect(field(node, 'args', 1, 'value')).toBe(2);
  });

  it('parses subtraction "5 - 3"', () => {
    const node = parse('5 - 3');
    expect(nodeType(node)).toBe('OperatorNode');
    expect(field(node, 'fn')).toBe('subtract');
    expect(field(node, 'args', 0, 'value')).toBe(5);
    expect(field(node, 'args', 1, 'value')).toBe(3);
  });

  it('parses multiplication "4 * 7"', () => {
    const node = parse('4 * 7');
    expect(nodeType(node)).toBe('OperatorNode');
    expect(field(node, 'fn')).toBe('multiply');
  });

  it('parses division "10 / 2"', () => {
    const node = parse('10 / 2');
    expect(nodeType(node)).toBe('OperatorNode');
    expect(field(node, 'fn')).toBe('divide');
  });

  it('parses power "2 ^ 3"', () => {
    const node = parse('2 ^ 3');
    expect(nodeType(node)).toBe('OperatorNode');
    expect(field(node, 'fn')).toBe('pow');
    expect(field(node, 'args', 0, 'value')).toBe(2);
    expect(field(node, 'args', 1, 'value')).toBe(3);
  });

  it('parses modulo "10 mod 3"', () => {
    const node = parse('10 mod 3');
    expect(nodeType(node)).toBe('OperatorNode');
    expect(field(node, 'fn')).toBe('mod');
  });

  it('parses percent operator "50 %"', () => {
    // Unary %, which is parsed as 50 / 100
    const node = parse('50%');
    expect(nodeType(node)).toBe('OperatorNode');
    expect(field(node, 'fn')).toBe('divide');
  });
});

// ─── Operator precedence ──────────────────────────────────────────────────────

describe('parse – operator precedence', () => {
  it('"2 + 3 * 4" respects multiplication before addition', () => {
    const node = parse('2 + 3 * 4');
    expect(field(node, 'fn')).toBe('add');
    // Right operand must be the multiply node
    expect(field(node, 'args', 1, 'fn')).toBe('multiply');
  });

  it('"2 ^ 3 ^ 2" is right-associative for power', () => {
    // Should parse as 2 ^ (3 ^ 2)
    const node = parse('2 ^ 3 ^ 2');
    expect(field(node, 'fn')).toBe('pow');
    expect(field(node, 'args', 1, 'fn')).toBe('pow');
  });

  it('unary minus binds tighter than addition: -3 + 4', () => {
    const node = parse('-3 + 4');
    expect(field(node, 'fn')).toBe('add');
    expect(field(node, 'args', 0, 'fn')).toBe('unaryMinus');
  });

  it('"1 - 2 + 3" is left-associative', () => {
    // Should parse as (1 - 2) + 3
    const node = parse('1 - 2 + 3');
    expect(field(node, 'fn')).toBe('add');
    expect(field(node, 'args', 0, 'fn')).toBe('subtract');
  });
});

// ─── Parentheses ──────────────────────────────────────────────────────────────

describe('parse – parentheses', () => {
  it('produces a ParenthesisNode for "(1 + 2)"', () => {
    const node = parse('(1 + 2)');
    expect(nodeType(node)).toBe('ParenthesisNode');
    expect(nodeType(field(node, 'content'))).toBe('OperatorNode');
  });

  it('parentheses change precedence: "(2 + 3) * 4"', () => {
    const node = parse('(2 + 3) * 4');
    expect(field(node, 'fn')).toBe('multiply');
    expect(nodeType(field(node, 'args', 0))).toBe('ParenthesisNode');
    expect(field(node, 'args', 0, 'content', 'fn')).toBe('add');
  });

  it('nested parentheses', () => {
    const node = parse('((7))');
    expect(nodeType(node)).toBe('ParenthesisNode');
    expect(nodeType(field(node, 'content'))).toBe('ParenthesisNode');
  });
});

// ─── Function calls ───────────────────────────────────────────────────────────

describe('parse – function calls', () => {
  it('parses "sin(x)" into a FunctionNode', () => {
    const node = parse('sin(x)');
    expect(nodeType(node)).toBe('FunctionNode');
    expect(field(node, 'fn', 'name')).toBe('sin');
    expect(field(node, 'args', 'length')).toBe(1);
    expect(nodeType(field(node, 'args', 0))).toBe('SymbolNode');
    expect(field(node, 'args', 0, 'name')).toBe('x');
  });

  it('parses zero-argument call "f()"', () => {
    const node = parse('f()');
    expect(nodeType(node)).toBe('FunctionNode');
    expect(field(node, 'args', 'length')).toBe(0);
  });

  it('parses multi-argument call "max(1, 2, 3)"', () => {
    const node = parse('max(1, 2, 3)');
    expect(nodeType(node)).toBe('FunctionNode');
    expect(field(node, 'fn', 'name')).toBe('max');
    expect(field(node, 'args', 'length')).toBe(3);
  });

  it('parses nested function calls "sqrt(abs(x))"', () => {
    const node = parse('sqrt(abs(x))');
    expect(nodeType(node)).toBe('FunctionNode');
    expect(field(node, 'fn', 'name')).toBe('sqrt');
    expect(nodeType(field(node, 'args', 0))).toBe('FunctionNode');
    expect(field(node, 'args', 0, 'fn', 'name')).toBe('abs');
  });
});

// ─── Variable assignment ──────────────────────────────────────────────────────

describe('parse – variable assignment', () => {
  it('parses "x = 5" into AssignmentNode', () => {
    const node = parse('x = 5');
    expect(nodeType(node)).toBe('AssignmentNode');
    expect(field(node, 'object', 'name')).toBe('x');
    expect(field(node, 'value', 'value')).toBe(5);
  });

  it('parses "a = b + 1"', () => {
    const node = parse('a = b + 1');
    expect(nodeType(node)).toBe('AssignmentNode');
    expect(field(node, 'object', 'name')).toBe('a');
    expect(nodeType(field(node, 'value'))).toBe('OperatorNode');
  });
});

// ─── Function assignment ──────────────────────────────────────────────────────

describe('parse – function assignment', () => {
  it('parses "f(x) = x^2" into FunctionAssignmentNode', () => {
    const node = parse('f(x) = x^2');
    expect(nodeType(node)).toBe('FunctionAssignmentNode');
    expect(field(node, 'name')).toBe('f');
    expect(field(node, 'params')).toEqual(['x']);
    expect(nodeType(field(node, 'expr'))).toBe('OperatorNode');
    expect(field(node, 'expr', 'fn')).toBe('pow');
  });

  it('parses multi-param function assignment "g(a, b) = a + b"', () => {
    const node = parse('g(a, b) = a + b');
    expect(nodeType(node)).toBe('FunctionAssignmentNode');
    expect(field(node, 'name')).toBe('g');
    expect(field(node, 'params')).toEqual(['a', 'b']);
  });
});

// ─── Block and semicolon sequences ───────────────────────────────────────────

describe('parse – block sequences', () => {
  it('parses "a; b" into BlockNode with two entries', () => {
    const node = parse('a; b');
    expect(nodeType(node)).toBe('BlockNode');
    expect(field(node, 'blocks', 'length')).toBe(2);
    expect(field(node, 'blocks', 0, 'visible')).toBe(false);
    expect(field(node, 'blocks', 1, 'visible')).toBe(true);
  });

  it('parses newline-separated "a\\nb" into BlockNode', () => {
    const node = parse('a\nb');
    expect(nodeType(node)).toBe('BlockNode');
    expect(field(node, 'blocks', 'length')).toBe(2);
    // newline: both blocks visible
    expect(field(node, 'blocks', 0, 'visible')).toBe(true);
    expect(field(node, 'blocks', 1, 'visible')).toBe(true);
  });

  it('parses three expressions separated by semicolons', () => {
    const node = parse('a; b; c');
    expect(nodeType(node)).toBe('BlockNode');
    expect(field(node, 'blocks', 'length')).toBe(3);
  });
});

// ─── Conditional (ternary) ────────────────────────────────────────────────────

describe('parse – conditional operator', () => {
  it('parses "x > 0 ? 1 : -1" into ConditionalNode', () => {
    const node = parse('x > 0 ? 1 : -1');
    expect(nodeType(node)).toBe('ConditionalNode');
    expect(nodeType(field(node, 'condition'))).toBe('OperatorNode');
    expect(field(node, 'condition', 'fn')).toBe('larger');
    expect(nodeType(field(node, 'trueExpr'))).toBe('ConstantNode');
    expect(field(node, 'trueExpr', 'value')).toBe(1);
  });

  it('parses nested ternary (right-associative)', () => {
    const node = parse('a ? b : c ? d : e');
    expect(nodeType(node)).toBe('ConditionalNode');
    // The false branch should be another ConditionalNode
    expect(nodeType(field(node, 'falseExpr'))).toBe('ConditionalNode');
  });
});

// ─── Comparison operators ─────────────────────────────────────────────────────

describe('parse – comparison operators', () => {
  it('parses "a == b" with fn "equal"', () => {
    const node = parse('a == b');
    expect(nodeType(node)).toBe('OperatorNode');
    expect(field(node, 'fn')).toBe('equal');
  });

  it('parses "a != b" with fn "unequal"', () => {
    const node = parse('a != b');
    expect(field(node, 'fn')).toBe('unequal');
  });

  it('parses "a < b" with fn "smaller"', () => {
    const node = parse('a < b');
    expect(field(node, 'fn')).toBe('smaller');
  });

  it('parses "a > b" with fn "larger"', () => {
    const node = parse('a > b');
    expect(field(node, 'fn')).toBe('larger');
  });

  it('parses "a <= b" with fn "smallerEq"', () => {
    const node = parse('a <= b');
    expect(field(node, 'fn')).toBe('smallerEq');
  });

  it('parses "a >= b" with fn "largerEq"', () => {
    const node = parse('a >= b');
    expect(field(node, 'fn')).toBe('largerEq');
  });

  it('parses chained comparison "1 < x < 10" into RelationalNode', () => {
    const node = parse('1 < x < 10');
    expect(nodeType(node)).toBe('RelationalNode');
    expect(field(node, 'conditionals')).toEqual(['smaller', 'smaller']);
    expect(field(node, 'params', 'length')).toBe(3);
  });
});

// ─── Logical operators ────────────────────────────────────────────────────────

describe('parse – logical operators', () => {
  it('parses "a and b" into OperatorNode:and', () => {
    const node = parse('a and b');
    expect(nodeType(node)).toBe('OperatorNode');
    expect(field(node, 'fn')).toBe('and');
    expect(field(node, 'args', 'length')).toBe(2);
  });

  it('parses "a or b" into OperatorNode:or', () => {
    const node = parse('a or b');
    expect(nodeType(node)).toBe('OperatorNode');
    expect(field(node, 'fn')).toBe('or');
  });

  it('parses "a xor b" into OperatorNode:xor', () => {
    const node = parse('a xor b');
    expect(nodeType(node)).toBe('OperatorNode');
    expect(field(node, 'fn')).toBe('xor');
  });

  it('parses "not a" into OperatorNode:not', () => {
    const node = parse('not a');
    expect(nodeType(node)).toBe('OperatorNode');
    expect(field(node, 'fn')).toBe('not');
    expect(field(node, 'args', 'length')).toBe(1);
  });
});

// ─── Bitwise operators ────────────────────────────────────────────────────────

describe('parse – bitwise operators', () => {
  it('parses "a & b" into OperatorNode:bitAnd', () => {
    const node = parse('a & b');
    expect(nodeType(node)).toBe('OperatorNode');
    expect(field(node, 'fn')).toBe('bitAnd');
  });

  it('parses "a | b" into OperatorNode:bitOr', () => {
    const node = parse('a | b');
    expect(nodeType(node)).toBe('OperatorNode');
    expect(field(node, 'fn')).toBe('bitOr');
  });

  it('parses "~a" into OperatorNode:bitNot', () => {
    const node = parse('~a');
    expect(nodeType(node)).toBe('OperatorNode');
    expect(field(node, 'fn')).toBe('bitNot');
  });

  it('parses "a << 2" into OperatorNode:leftShift', () => {
    const node = parse('a << 2');
    expect(nodeType(node)).toBe('OperatorNode');
    expect(field(node, 'fn')).toBe('leftShift');
  });

  it('parses "a >> 2" into OperatorNode:rightArithShift', () => {
    const node = parse('a >> 2');
    expect(nodeType(node)).toBe('OperatorNode');
    expect(field(node, 'fn')).toBe('rightArithShift');
  });
});

// ─── Range expressions ────────────────────────────────────────────────────────

describe('parse – range expressions', () => {
  it('parses "1:5" into RangeNode', () => {
    const node = parse('1:5');
    expect(nodeType(node)).toBe('RangeNode');
    expect(field(node, 'start', 'value')).toBe(1);
    expect(field(node, 'end', 'value')).toBe(5);
  });

  it('parses "1:2:10" (start:step:end) into RangeNode with step', () => {
    const node = parse('1:2:10');
    expect(nodeType(node)).toBe('RangeNode');
    expect(field(node, 'start', 'value')).toBe(1);
    expect(field(node, 'step', 'value')).toBe(2);
    expect(field(node, 'end', 'value')).toBe(10);
  });
});

// ─── Array literals ───────────────────────────────────────────────────────────

describe('parse – array literals', () => {
  it('parses empty array "[]" into ArrayNode', () => {
    const node = parse('[]');
    expect(nodeType(node)).toBe('ArrayNode');
    expect(field(node, 'items', 'length')).toBe(0);
  });

  it('parses "[1, 2, 3]" into ArrayNode with 3 items', () => {
    const node = parse('[1, 2, 3]');
    expect(nodeType(node)).toBe('ArrayNode');
    expect(field(node, 'items', 'length')).toBe(3);
    expect(field(node, 'items', 0, 'value')).toBe(1);
    expect(field(node, 'items', 2, 'value')).toBe(3);
  });

  it('parses 2D matrix "[1, 2; 3, 4]"', () => {
    const node = parse('[1, 2; 3, 4]');
    expect(nodeType(node)).toBe('ArrayNode');
    // Outer array has 2 rows
    expect(field(node, 'items', 'length')).toBe(2);
    expect(nodeType(field(node, 'items', 0))).toBe('ArrayNode');
    expect(field(node, 'items', 0, 'items', 'length')).toBe(2);
  });
});

// ─── Object literals ──────────────────────────────────────────────────────────

describe('parse – object literals', () => {
  it('parses "{a: 1, b: 2}" into ObjectNode', () => {
    const node = parse('{a: 1, b: 2}');
    expect(nodeType(node)).toBe('ObjectNode');
    expect(Object.keys(propertiesOf(node))).toContain('a');
    expect(Object.keys(propertiesOf(node))).toContain('b');
    expect(field(node, 'properties', 'a', 'value')).toBe(1);
    expect(field(node, 'properties', 'b', 'value')).toBe(2);
  });

  it('parses object with string key', () => {
    const node = parse('{"key": 42}');
    expect(nodeType(node)).toBe('ObjectNode');
    expect(field(node, 'properties', 'key', 'value')).toBe(42);
  });

  it('skips unsafe keys in {__proto__: 1} at parse time', () => {
    const node = parse('{safe: 1, __proto__: 1}');
    expect(field(node, 'properties', 'safe')).toBeDefined();
    expect(Object.hasOwn(propertiesOf(node), '__proto__')).toBe(false);
    expect(({} as { polluted?: unknown }).polluted).toBeUndefined();
  });
});

// ─── Index / property access ──────────────────────────────────────────────────

describe('parse – index access', () => {
  it('parses "a[1]" into AccessorNode', () => {
    const node = parse('a[1]');
    expect(nodeType(node)).toBe('AccessorNode');
    expect(field(node, 'object', 'name')).toBe('a');
  });

  it('parses dot access "obj.prop" into AccessorNode', () => {
    const node = parse('obj.prop');
    expect(nodeType(node)).toBe('AccessorNode');
    expect(field(node, 'object', 'name')).toBe('obj');
  });

  it('parses chained access "a.b.c"', () => {
    const node = parse('a.b.c');
    expect(nodeType(node)).toBe('AccessorNode');
    // The innermost accessor wraps the outermost one
    expect(nodeType(field(node, 'object'))).toBe('AccessorNode');
  });
});

// ─── Whitespace tolerance ─────────────────────────────────────────────────────

describe('parse – whitespace tolerance', () => {
  it('handles leading/trailing spaces', () => {
    const node = parse('  42  ');
    expect(nodeType(node)).toBe('ConstantNode');
    expect(field(node, 'value')).toBe(42);
  });

  it('handles tabs around operator', () => {
    const node = parse('1\t+\t2');
    expect(nodeType(node)).toBe('OperatorNode');
    expect(field(node, 'fn')).toBe('add');
  });

  it('handles multiple spaces between tokens', () => {
    const node = parse('x   *   y');
    expect(nodeType(node)).toBe('OperatorNode');
    expect(field(node, 'fn')).toBe('multiply');
  });
});

// ─── Array of expressions (parseMultiple) ────────────────────────────────────

describe('parse – array of expressions', () => {
  it('parses an array of expression strings into an array of nodes', () => {
    const nodes = parse(['1 + 2', 'x', 'sin(a)']);
    expect(Array.isArray(nodes)).toBe(true);
    expect(nodes.length).toBe(3);
    expect(nodeType(nodes[0])).toBe('OperatorNode');
    expect(nodeType(nodes[1])).toBe('SymbolNode');
    expect(nodeType(nodes[2])).toBe('FunctionNode');
  });

  it('throws if an array element is not a string', () => {
    expect(() => invoke(parse, undefined, [42])).toThrow();
  });
});

// ─── Error handling ───────────────────────────────────────────────────────────

describe('parse – error handling', () => {
  it('throws SyntaxError for unexpected end of expression "1 +"', () => {
    expect(() => parse('1 +')).toThrow(SyntaxError);
  });

  it('throws SyntaxError for unmatched parenthesis "(1 + 2"', () => {
    expect(() => parse('(1 + 2')).toThrow(SyntaxError);
  });

  it('treats // as a line comment (#817)', () => {
    const node = parse('1 // trailing comment');
    expect(nodeType(node)).toBe('ConstantNode');
    expect(field(node, 'value')).toBe(1);
  });

  it('throws for bad assignment LHS "1 + 2 = 3"', () => {
    expect(() => parse('1 + 2 = 3')).toThrow(SyntaxError);
  });

  it('throws for unmatched bracket "[1, 2"', () => {
    expect(() => parse('[1, 2')).toThrow(SyntaxError);
  });

  it('throws for bad escape character in string', () => {
    expect(() => parse('"\\q"')).toThrow(SyntaxError);
  });

  it('throws for bad invalid unicode escape', () => {
    expect(() => parse('"\\uXXXX"')).toThrow(SyntaxError);
  });
});

// ─── parse static helpers ─────────────────────────────────────────────────────

describe('parse – static helpers', () => {
  it('parse.isDigit identifies digits 0-9', () => {
    expect(parse.isDigit('0')).toBe(true);
    expect(parse.isDigit('9')).toBe(true);
    expect(parse.isDigit('a')).toBe(false);
  });

  it('parse.isDigitDot identifies digits and dots', () => {
    expect(parse.isDigitDot('5')).toBe(true);
    expect(parse.isDigitDot('.')).toBe(true);
    expect(parse.isDigitDot('x')).toBe(false);
  });

  it('parse.isWhitespace: space and tab are whitespace', () => {
    expect(parse.isWhitespace(' ', 0)).toBe(true);
    expect(parse.isWhitespace('\t', 0)).toBe(true);
  });

  it('parse.isWhitespace: newline at nesting 0 is NOT whitespace', () => {
    expect(parse.isWhitespace('\n', 0)).toBe(false);
  });

  it('parse.isWhitespace: newline inside params (nesting>0) IS whitespace', () => {
    expect(parse.isWhitespace('\n', 1)).toBe(true);
  });

  it('parse.isWhitespace: carriage return inside params (nesting>0) IS whitespace', () => {
    expect(parse.isWhitespace('\r', 1)).toBe(true);
  });

  it('parse.isDecimalMark: dot before digit is decimal', () => {
    expect(parse.isDecimalMark('.', '5')).toBe(true);
  });

  it('parse.isDecimalMark: dot before * / ^ is NOT decimal', () => {
    expect(parse.isDecimalMark('.', '*')).toBe(false);
    expect(parse.isDecimalMark('.', '/')).toBe(false);
    expect(parse.isDecimalMark('.', '^')).toBe(false);
  });

  it('parse.isValidLatinOrGreek: letters, underscore, dollar', () => {
    expect(parse.isValidLatinOrGreek('a')).toBe(true);
    expect(parse.isValidLatinOrGreek('Z')).toBe(true);
    expect(parse.isValidLatinOrGreek('_')).toBe(true);
    expect(parse.isValidLatinOrGreek('$')).toBe(true);
    expect(parse.isValidLatinOrGreek('1')).toBe(false);
    expect(parse.isValidLatinOrGreek(' ')).toBe(false);
  });

  it('parse.isAlpha: delegates to isValidLatinOrGreek for simple chars', () => {
    expect(parse.isAlpha('x', '', '')).toBe(true);
    expect(parse.isAlpha('1', '', '')).toBe(false);
  });

  it('parse.isValidMathSymbol: rejects non-surrogate characters', () => {
    expect(parse.isValidMathSymbol('a', 'b')).toBe(false);
  });
});

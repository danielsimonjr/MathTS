/**
 * Definitions, scopes, errors, includes, limits and the text forms of a worksheet (#1711). There
 * is no engine for these; each test states the rule it checks, from the Mathcad help pages.
 */
import { describe, expect, it } from 'vitest';
import {
  RangeVariable,
  Worksheet,
  WorksheetError,
  createWorksheet,
  evaluate,
  isWorksheetNode,
  parse,
  vectorize,
  type WorksheetHost,
} from '../../src/index.js';

const run = (text: string, options = {}): unknown => createWorksheet(options).evaluate(text);

describe('definitions (rows 7, 10)', () => {
  it(':= and = define, and a global definition holds before its place', () => {
    expect(run('a := 2; b = a + 1; b')).toBe(3);
    expect(run('y := 2*k; k ≡ 5; y')).toBe(10);
    expect(run('y := 2*k; global k := 5; y')).toBe(10);
    expect(run('y := k; k ≡ 5; k := 7; y + k')).toBe(12);
  });

  it('`x =` shows a value and `;` hides a region', () => {
    const { regions, ok } = createWorksheet().run('x := 3; x =\nx^2');
    expect(ok).toBe(true);
    expect(regions.map(({ kind, visible, value }) => [kind, visible, value])).toEqual([
      ['definition', false, 3],
      ['value', true, 3],
      ['value', true, 9],
    ]);
  });

  it('a program keeps its variables to itself', () => {
    expect(() => run('program { t := 1; t }; t')).toThrow(/Undefined symbol "t"/);
    expect(run('s := 0; program { s := 5 }; s')).toBe(0);
  });

  it('state stays between two runs until clear', () => {
    const sheet = new Worksheet({ variables: { a: 1 } });
    sheet.run('b := a + 1');
    expect(sheet.evaluate('b')).toBe(2);
    expect(sheet.get('b')).toBe(2);
    sheet.set('b', 10);
    expect(sheet.evaluate('a + b')).toBe(11);
    expect(sheet.names()).toEqual(expect.arrayContaining(['a', 'b']));
    sheet.clear();
    expect(() => sheet.evaluate('b')).toThrow();
    expect(sheet.evaluate('a')).toBe(1);
  });
});

describe('range variables (rows 2, 6)', () => {
  it('tabulate an expression, and reject a definition with one value per step', () => {
    const { regions } = createWorksheet().run('i := 1..2; j := 1..2; i + 10*j');
    expect(regions[2]?.table).toEqual({
      variables: ['i', 'j'],
      rows: [
        [1, 1, 11],
        [1, 2, 21],
        [2, 1, 12],
        [2, 2, 22],
      ],
    });
    expect(() => run('i := 1..3; y := i^2')).toThrow(/define y\[i\] := \.\.\. instead/);
  });

  it('refuse a step that cannot reach the end, and a range that is too long', () => {
    expect(() => run('0, 0..1')).toThrow(WorksheetError);
    expect(() => run('0, -1..1')).toThrow();
    expect(() => run('1..NaN')).toThrow();
    expect(() => run('i := 1..1e12; i')).toThrow();
    expect(new RangeVariable(1, 4, 2.5, {}).values()).toEqual([1, 2.5, 4]);
  });

  it('fill an array of ten thousand elements in a moment', () => {
    const list = run('i := 1..10000; x[i] := i; x') as number[];
    expect(list).toHaveLength(10000);
    expect(list[9999]).toBe(10000);
  });
});

describe('the index origin (rows 8, 21)', () => {
  it('holds for reading, writing and slices', () => {
    const system = { ORIGIN: 0 };
    expect(run('v := [10, 20, 30]; v[0] + v[2]', { system })).toBe(40);
    expect(run('v := [10, 20, 30]; v[:1]', { system })).toEqual([10, 20]);
    expect(run('v[2] := 7; v', { system })).toEqual([0, 0, 7]);
    expect(() => run('v := [10]; v[1]', { system })).toThrow(/out of range/);
    expect(run('v := [10, 20]; v[1]')).toBe(10);
  });

  it('is a whole number that a program cannot change', () => {
    expect(() => run('ORIGIN := 0.5')).toThrow(/integer/);
    expect(() => run('program { ORIGIN := 0 }')).toThrow(/cannot change ORIGIN/);
  });
});

describe('errors (rows 19, 24)', () => {
  it('trace a failure back to its origin, and go on with the rest', () => {
    const { ok, regions } = createWorksheet().run('a := b + 1\nc := a*2\nd := 4\nc + d\nd');
    expect(ok).toBe(false);
    expect(regions.map(({ error }) => error !== undefined)).toEqual([
      true,
      true,
      false,
      true,
      false,
    ]);
    const last = regions[3];
    expect(last?.error).toBeInstanceOf(WorksheetError);
    expect(last?.trace?.map(({ name, source }) => [name, source])).toEqual([
      [undefined, 'c + d'],
      ['c', 'c = a * 2'],
      ['a', 'a = b + 1'],
    ]);
  });

  it('try / on error gives the fallback for any failure but the iteration limit', () => {
    expect(run('try missing on error 5')).toBe(5);
    const { regions } = createWorksheet().run('a := missing; try a on error 5');
    expect(regions[1]?.value).toBe(5);
    expect(run('try { 1; 2 } on error { 3 }')).toBe(2);
    expect(() => run('try program { while true { } } on error 1', { maxIterations: 50 })).toThrow(
      /more than 50 iterations/
    );
  });

  it('a syntax error stays in its own region', () => {
    const { regions } = createWorksheet().run('(1 + ; 2)\n1 + 1');
    expect(regions[0]?.kind).toBe('syntax');
    expect(regions.at(-1)?.value).toBe(2);
  });

  it.each(['break', 'return 1', 'program { break }', 'for i ∈ 1..3', '1 := 2', 'if 1 { 2'])(
    'refuses %s',
    (text) => {
      expect(() => run(text)).toThrow();
    }
  );
});

describe('include (row 25)', () => {
  const files: Record<string, string> = {
    units: 'g := 9.81; twice(x) := 2*x',
    loop: 'include("loop")',
    bad: 'q := missing',
  };
  const include = (name: string): string => {
    const text = files[name];
    if (text === undefined) throw new Error(`no worksheet ${name}`);
    return text;
  };

  it('runs another worksheet in place', () => {
    expect(run('include("units"); twice(g)', { include })).toBe(19.62);
  });

  it('reports a cycle, a missing file, a bad argument and no resolver', () => {
    expect(() => run('include("loop")', { include })).toThrow(/include each other/);
    expect(() => run('include("none")', { include })).toThrow(/no worksheet none/);
    expect(() => run('include(3)', { include })).toThrow(/include takes/);
    expect(() => run('include("units")')).toThrow(/needs the option include/);
    expect(() => run('include("bad")', { include })).toThrow(/Undefined symbol "missing"/);
    expect(createWorksheet().run('include("units")').regions[0]?.kind).toBe('include');
  });
});

describe('operators', () => {
  it('vectorize makes a function elementwise', () => {
    const max = vectorize((a, b) => Math.max(a as number, b as number));
    expect(max([1, 5], [3, 4])).toEqual([3, 5]);
    expect(max([1, 5], 2)).toEqual([2, 5]);
    expect(() => max([1, 5], [1, 2, 3])).toThrow(RangeError);
  });

  it('∈ tests lists, ranges and the number sets (row 20)', () => {
    expect(run('2 ∈ [1, 2]')).toBe(true);
    expect(run('4 ∈ 1..3')).toBe(false);
    expect(run('2.5 ∈ ℤ')).toBe(false);
    expect(run('-2 ∈ ℕ')).toBe(false);
    expect(run('(1 + 2i) ∈ ℂ')).toBe(true);
    expect(run('(1 + 2i) ∈ ℝ')).toBe(false);
  });

  it('`to` scales by a function (row 17)', () => {
    expect(run('half(x) := x/2; 10 to half')).toBe(5);
  });

  it('calculus comes from the host, with the definitions filled in for →', () => {
    const calls: unknown[] = [];
    const host: WorksheetHost = {
      differentiate: (f, x, order) => [f(x), order],
      integrate: (f, a, b, method) => [f(a), f(b), method],
      limit: (...args) => args.join('|'),
      symbolic: (text, steps) => {
        calls.push([text, steps]);
        return text;
      },
    };
    expect(run("f(x) := x^3; f''(2)", { host })).toEqual([8, 2]);
    expect(run('∫(x^2, x, 1, 3, "Simpson")', { host })).toEqual([1, 9, 'Simpson']);
    expect(run('a := 2; lim(a*x, x, 0, "left")', { host })).toBe('2 * x|x|0|left');
    run('a := 3; f(x) := x^2 + a; f(t) → factor → substitute(t = a)', { host });
    expect(calls).toEqual([
      [
        '(t ^ 2 + 3)',
        [
          { name: 'factor', args: [] },
          { name: 'substitute', args: ['t = 3'] },
        ],
      ],
    ]);
    expect(() => run('∫(x, x, 0, 1)')).toThrow(/this worksheet has no numeric integral/);
    expect(() => run("A := [1, 2]; A'(3)")).toThrow(/needs ctranspose and multiply/);
  });
});

describe('the syntax tree', () => {
  const texts = [
    'x := a..b',
    'r := 0, 0.1..1',
    'k ≡ 5',
    'x[i] := i ^ 2',
    'program { s := 0; for i ∈ 1..3 { s := s + i }; return s }',
    'program { while true { if x > 1 { break } else { continue } } }',
    'try 1 / x on error 0',
    "f''(x)",
    'x + 1 → expand → substitute(x = 3)',
    '2∠(pi / 4)',
    '2 ∈ [1, 2]',
  ];

  it.each(texts)('%s reads back from its own text', (text) => {
    const node = parse(text, { worksheet: true });
    const again = parse(node.toString(), { worksheet: true });
    expect(again.toString()).toBe(node.toString());
    expect(JSON.stringify(again)).toBe(JSON.stringify(node));
    expect(node.toTex()).not.toMatch(/undefined|\[object/);
    expect(node.toHTML()).not.toMatch(/undefined|\[object/);
    expect(node.cloneDeep().toString()).toBe(node.toString());
  });

  it('is a worksheet node only with the option; the other grammars do not change', () => {
    expect(isWorksheetNode(parse('1..3', { worksheet: true }))).toBe(true);
    for (const text of ['x := 1', 'a → b', '1 ∈ [1]', '2∠3', 'program { 1 }', 'k ≡ 5']) {
      expect(() => parse(text), text).toThrow(/Syntax error|Value expected|Unexpected/);
    }
    // The keywords are plain names there.
    expect(evaluate('program + while', { program: 1, while: 2 })).toBe(3);
  });
});

describe('limits and the sandbox', () => {
  it('stops an endless loop, a runaway sum and an endless recursion', () => {
    const options = { maxIterations: 1000 };
    expect(() => run('program { while true { } }', options)).toThrow(/more than 1000 iterations/);
    expect(() => run('∑(k, k, 1, 5000)', options)).toThrow(/iterations/);
    expect(() => run('f(x) := f(x); f(1)')).toThrow();
    expect(() => createWorksheet({ maxIterations: 0 })).toThrow(RangeError);
  });

  it.each([
    'constructor',
    '"a".constructor',
    'sin.constructor("return 1")',
    'toString',
    'a.b := 3',
    'v := [1]; v.push(2)',
    'v := [1]; v["constructor"]',
    'f(__proto__) := __proto__; f(3)',
    '{a: 1}.__proto__',
    'f(x) := x.constructor; f(1)',
    'f(x) := x; f.call(1, 2)',
  ])('refuses %s', (text) => {
    expect(() => run(text)).toThrow();
  });

  it('a definition cannot reach the prototype of anything', () => {
    createWorksheet().run('__proto__ := {polluted: 1}; __proto__[1] := 2; constructor := 3');
    expect(({} as { polluted?: unknown }).polluted).toBeUndefined();
    expect(([] as unknown[])[1]).toBeUndefined();
    expect({}.constructor).toBe(Object);
  });

  it('`definitions` allows names and functions, and nothing else', () => {
    const definitions = { definitions: true };
    const scope: Record<string, unknown> = {};
    const text = 'x = 2; f(t) = t + x; f(1)';
    expect(evaluate(text, scope, definitions)).toEqual(evaluate(text, {}, { unsafe: true }));
    expect(scope.x).toBe(2);
    expect(() => evaluate('x = 2')).toThrow(/Security/);
    for (const text of [
      'x = {}; x.a = 1',
      'x = [1]; x.push(2)',
      'constructor = 1',
      '__proto__ = 1',
    ]) {
      expect(() => evaluate(text, {}, definitions), text).toThrow();
    }
  });
});

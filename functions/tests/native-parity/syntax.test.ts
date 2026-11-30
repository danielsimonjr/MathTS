/**
 * Native parity, pass 2: the expression language beyond the 103 feature checks of pass 1.
 *
 * The list is mathjs 15.3.0's own syntax documentation (`docs/expressions/syntax.md` of the
 * mathjs repository at tag v15.3.0: every `math.evaluate(...)` / `parser.evaluate(...)`
 * example, the operator table and the implicit-multiplication table), plus generated
 * precedence and associativity probes: `6 op1 3 op2 2` for every ordered pair of binary
 * operators, whose PARSE TREE (`toString({ parenthesis: 'all', implicit: 'show' })`) and
 * value are compared.
 *
 * Keys: `doc|<group>#<i>: <expr>` (one parser per group on both sides), `prec|<expr>`
 * (value) and `tree|<expr>` (parse tree shape). A native refusal by the default sandbox is
 * retried on the unsafe runner (`{ unsafe: true }`); an example that needs it is `ok-unsafe`
 * (by design, #1824 / plan S3) when the value then matches.
 */
import {
  attempt,
  classifyPair,
  defaultVerdict,
  defineGate,
  fnOf,
  isSandboxRefusal,
  mathjsWith,
  nativeWith,
  verdictFor,
  type AuditEntry,
  type Outcome,
  type Rec,
} from './audit2.js';
import { native, oracle } from './harness.js';
import { SYNTAX_PATTERNS, SYNTAX_VERDICTS } from './verdicts-2.js';

/** Example groups of mathjs's syntax.md (one parser per group); `config` runs it under one. */
const DOC_GROUPS: ReadonlyArray<{
  name: string;
  config?: string;
  scope?: () => Rec;
  lines: string[];
}> = [
  { name: 'operators', lines: ['2 + 3', '2 * 3', '2 + 3 * 4', '(2 + 3) * 4'] },
  { name: 'lazy', lines: ['false and x', 'true or x'] },
  { name: 'functions', lines: ['sqrt(25)', 'log(10000, 3 + 7)', 'sin(pi / 4)'] },
  { name: 'fndef', lines: ['f(x) = x ^ 2 - 5', 'f(2)', 'f(3)', 'g(x, y) = x ^ y', 'g(2, 3)'] },
  { name: 'closure', lines: ['x = 7', 'h(y) = x + y', 'h(3)', 'x = 3', 'h(3)'] },
  {
    name: 'higher-order',
    lines: [
      'square(x) = x ^ 2',
      'twice(func, x) = func(func(x))',
      'twice(square, 2)',
      'f(x) = 3*x',
      'twice(f, 2)',
      'eps = 1e-10',
      'nd(f, x) = (f(x+eps) - f(x-eps))/(2*eps)',
      'nd(square,2)',
    ],
  },
  { name: 'typed', lines: ['f = typed({"number": f(x) = x ^ 2 - 5})', 'f(2)'] },
  { name: 'methods', lines: ['a = 1 m', 'a.toNumber("mm")', 'M = [4, 9, 25]', 'M.map(sqrt)'] },
  {
    name: 'map',
    lines: [
      'square(x) = x ^ 2',
      'result = map([1, 2, 3, 4], square)',
      'result = map([1, 2, 3, 4], f(x) = x ^ 2)',
      'result = map([1, 2, 3, 4], x ^ 2)',
      'forEach([1, 2, 3, 4], f(x) = x ^ 2)',
    ],
  },
  { name: 'constants', lines: ['pi', 'e ^ 2', 'log(e)', 'e ^ (pi * i) + 1'] },
  { name: 'variables', lines: ['a = 3.4', 'b = 5 / 2', 'a * b'] },
  {
    name: 'booleans',
    lines: [
      'true',
      'false',
      '(2 == 3) == false',
      'number(true)',
      'string(false)',
      'boolean(1)',
      'boolean("false")',
    ],
  },
  {
    name: 'numbers',
    lines: [
      '2',
      '3.14',
      '1.4e3',
      '22e-3',
      'number("2.3")',
      'string(2.3)',
      '1e-325',
      '1e309',
      '-1e309',
      '0.1 + 0.2',
    ],
  },
  {
    name: 'radix',
    lines: [
      '0b11',
      '0o77',
      '0xff',
      '0xffi8',
      '0xffffffffi32',
      '0b1.1',
      '0o1.4',
      '0x1.8',
      'format(3, {notation: "bin"})',
      'format(63, {notation: "oct"})',
      'format(255, {notation: "hex"})',
      'format(-1, {notation: "hex"})',
      'format(2.3, {notation: "hex"})',
      'format(-1, {notation: "hex", wordSize: 8})',
      'bin(-1)',
      'bin(-1, 8)',
    ],
  },
  { name: 'bignumber', lines: ['bignumber(0.1) + bignumber(0.2)'] },
  { name: 'bignumber-config', config: 'BigNumber', lines: ['0.1 + 0.2', '1/3', '2^0.5'] },
  {
    name: 'bigint-config',
    config: 'bigint',
    lines: ['2^70', '123456789012345678901234567890', '7 / 2', '0xffn'],
  },
  {
    name: 'complex',
    lines: ['a = 2 + 3i', 'b = 4 - i', 're(a)', 'im(a)', 'a + b', 'a * b', 'i * i', 'sqrt(-4)'],
  },
  {
    name: 'units',
    lines: [
      '5.4 kg',
      '2 inch to cm',
      '20 celsius in fahrenheit',
      '90 km/h to m/s',
      'number(5 cm, mm)',
      '0.5kg + 33g',
      '3 inch + 2 cm',
      '12 seconds * 2',
      'sin(45 deg)',
      '9.81 m/s^2 * 5 s to mi/h',
      '5 cm to inch to mm',
      '1 m in cm',
      '(2 m) ^ 2',
      '2 m ^ 2',
    ],
  },
  {
    name: 'strings',
    lines: [
      '"hello"',
      'a = concat("hello", " world")',
      'size(a)',
      'a[1:5]',
      'a[1] = "H"',
      'a[7:12] = "there!"',
      'a',
      'number("300")',
      'string(300)',
      "'single'",
      '"esc\\"aped"',
      '"tab\\tnew\\nline"',
      '"\\u00e9"',
      '"a" + "b"',
      '"ab"[2]',
    ],
  },
  { name: 'evaluate-in-expr', lines: ['evaluate("2 + 3")'] },
  {
    name: 'matrices',
    lines: [
      '[1, 2, 3]',
      '[[1, 2, 3], [4, 5, 6]]',
      '[[[1, 2], [3, 4]], [[5, 6], [7, 8]]]',
      '[1, 2, 3; 4, 5, 6]',
      'zeros(3, 2)',
      'ones(3)',
      '5 * ones(2, 2)',
      'identity(2)',
      '1:4',
      '0:2:10',
      '[]',
      '[[]]',
      '[1; 2]',
    ],
  },
  {
    name: 'indexing',
    lines: [
      'a = [1, 2; 3, 4]',
      'b = zeros(2, 2)',
      'c = 5:9',
      'b[1, 1:2] = [5, 6]',
      'b[2, :] = [7, 8]',
      'b',
      'd = a * b',
      'd[2, 1]',
      'd[2, 1:end]',
      'c[end - 1 : -1 : 2]',
      'c[end]',
      'c[[true, false, true, false, true]]',
      'm = [1, 2, 3; 4, 5, 6]',
      'm[2, 2:3]',
      'm[:, 1]',
      'm[end, end]',
    ],
  },
  {
    name: 'objects',
    scope: () => ({ obj: { prop: 42 } }),
    lines: [
      '{a: 2 + 1, b: 4}',
      '{"a": 2 + 1, "b": 4}',
      '{a: 2, b: {c: 3, d: 4}}',
      'obj.prop',
      'obj["prop"]',
      'obj.prop = 43',
      'obj["prop"] = 43',
      'obj?.prop',
      'obj?.missing',
      'null ?? 2',
      '{a: 1}.a',
    ],
  },
  {
    name: 'blocks',
    lines: [
      '1 * 3 \n 2 * 3 \n 3 * 3',
      'a=3; b=4; a + b \n a * b',
      'a = 2 +\n  3',
      '[\n  1, 2;\n  3, 4\n]',
      '',
      '  ',
      'x = 1;',
      '1; 2',
      'width = 3',
      'height = 4',
      'width * height   # calculate the area',
      '# only a comment',
    ],
  },
  {
    name: 'implicit',
    lines: [
      '2 pi',
      '(1+2)(3+4)',
      '20 kg / 4 kg',
      '20 / 4 kg',
      '(1 + 3) pi',
      '(4 - 1) 2',
      '3 / 4 mm',
      '2 + 3 i',
      '(1 + 2) (4 - 2)',
      'sqrt(4) (1 + 2)',
      '8 pi / 2 pi',
      'pi / 2 pi',
      '1 / 2i',
      '8.314 J / mol K',
      '-2 / 4 pi',
      '2 / 3 (4)',
    ],
  },
  {
    name: 'operator-table',
    lines: [
      '2 * (3 + 4)',
      'max(2, 1, 5)',
      'obj={a: 12}; obj.a',
      'a=2; b=3; a*b',
      '[1,2;3,4]',
      'a=2 \n b=3 \n a*b',
      '+4',
      '-4',
      '[1,2,3] .* [1,2,3]',
      '[9,6,4] ./ [3,2,2]',
      '8%',
      '100 + 3%',
      '100 - 3%',
      '8 % 3',
      '8 mod 3',
      '2 ^ 3',
      '[2,3] .^ [3,3]',
      "[[1,2],[3,4]]'",
      '5!',
      '5 & 3',
      '~2',
      '5 | 3',
      '5 ^| 2',
      '4 << 1',
      '8 >> 1',
      '-8 >>> 1',
      'true and false',
      'not true',
      'true or false',
      'true xor true',
      'a = 5',
      '15 > 100 ? 1 : -1',
      'null ?? 2',
      'obj={}; obj?.a',
      '1:4',
      '2 inch to cm',
      '2 == 4 - 2',
      '2 != 3',
      '2 < 3',
      '2 > 3',
      '4 <= 3',
      '2 + 4 >= 6',
      '1 < 2 < 3',
      '3 > 2 > 1',
      '1 < 3 > 2',
      '1 == 1 == 1',
    ],
  },
  {
    name: 'precedence-special',
    lines: [
      '-2^2',
      '2^-2',
      '2^3^2',
      '-3!',
      '3!^2',
      "[1,2]'*[1,2]",
      '2^3!',
      'not 1 == 2',
      '~5 & 3',
      '-2 ^ 0.5',
      '2^2%',
      '50% * 4',
      '10 - 5%',
      '1:2:7',
      '1:3 + 1',
      '2 * 3:6',
      '1 ? 2 : 3 ? 4 : 5',
      '0 ? 1 : 0 ? 2 : 3',
      'true ? 1 : 2 + 3',
      '1 + 2 to m',
      '5 cm + 2 cm to mm',
      'x = y = 3',
      'f(x) = x + 1; f(f(1))',
      '(x) = 2',
      '2 x y',
      'x = 2; 3x^2',
      'x = 2; 2(x+1)',
      'x = 2; (x+1)2',
      '1e3',
      '1E-3',
      '.5',
      '5.',
      '0x1p3',
      'null',
      'undefined',
      'Infinity',
      '-Infinity',
      'NaN',
      'e',
      'E',
      'PI',
      'tau',
      'phi',
      'i^2',
    ],
  },
];

/** Binary operators of the precedence table (`to` needs units and has its own lines above). */
const BINARY = [
  '^',
  '.^',
  '*',
  '/',
  '.*',
  './',
  '%',
  'mod',
  '+',
  '-',
  '<<',
  '>>',
  '>>>',
  '==',
  '!=',
  '<',
  '>',
  '<=',
  '>=',
  '&',
  '^|',
  '|',
  'and',
  'xor',
  'or',
] as const;

const nativeEvaluate = fnOf(native, 'evaluate');
const nativeParse = fnOf(native, 'parse');

function runNative(
  expr: string,
  scope: Rec,
  config: string
): { outcome: Outcome; unsafe: boolean } {
  const safe = attempt(() => nativeWith(config, () => nativeEvaluate(expr, scope)));
  if (safe.ok) return { outcome: safe, unsafe: false };
  const unsafe = attempt(() =>
    nativeWith(config, () => nativeEvaluate(expr, scope, { unsafe: true }))
  );
  if (unsafe.ok) return { outcome: unsafe, unsafe: true };
  // A sandbox refusal hides the real failure of the unsafe runner: report that one.
  const real = isSandboxRefusal(safe.error) && !isSandboxRefusal(unsafe.error);
  return { outcome: real ? unsafe : safe, unsafe: false };
}

const TREE = { parenthesis: 'all', implicit: 'show' };
const norm = (s: string): string => s.replace(/\s+/g, '');

function treeOf(ns: Rec, expr: string, parse: (e: string) => unknown): Outcome {
  void ns;
  return attempt(() =>
    norm(String((parse(expr) as { toString(o: unknown): string }).toString(TREE)))
  );
}

function entry(key: string, r: { cls: string; mathjs: string; native: string }): AuditEntry {
  const reviewed = verdictFor(key, r.cls, SYNTAX_VERDICTS, SYNTAX_PATTERNS);
  return {
    key,
    cls: r.cls,
    verdict: reviewed?.verdict ?? defaultVerdict(r.cls),
    note: reviewed?.note,
    sample: r.cls === 'ok' ? undefined : { mathjs: r.mathjs, native: r.native },
  };
}

function produce(): AuditEntry[] {
  const out: AuditEntry[] = [];
  for (const group of DOC_GROUPS) {
    const config = group.config ?? 'default';
    const m = mathjsWith(config);
    const p = fnOf(m, 'parser')() as {
      evaluate(e: string): unknown;
      set(k: string, v: unknown): void;
    };
    const scope = group.scope?.() ?? {};
    for (const [k, v] of Object.entries(group.scope?.() ?? {})) p.set(k, v);
    group.lines.forEach((expr, i) => {
      const left = attempt(() => p.evaluate(expr));
      const right = runNative(expr, scope, config);
      const r = classifyPair(left, right.outcome);
      const cls = r.cls === 'ok' && right.unsafe ? 'ok-unsafe' : r.cls;
      out.push(entry(`doc|${group.name}#${i}: ${JSON.stringify(expr)}`, { ...r, cls }));
    });
  }
  const mParse = fnOf(oracle, 'parse');
  for (const a of BINARY) {
    for (const b of BINARY) {
      const expr = `6 ${a} 3 ${b} 2`;
      const left = attempt(() => fnOf(mathjsWith('default'), 'evaluate')(expr));
      const right = runNative(expr, {}, 'default').outcome;
      out.push(entry(`prec|${expr}`, classifyPair(left, right)));
      const tl = treeOf(oracle, expr, (e) => mParse(e));
      const tr = treeOf(native, expr, (e) => nativeParse(e));
      const t = classifyPair(tl, tr);
      out.push(
        entry(`tree|${expr}`, { ...t, cls: t.cls === 'value-differs' ? 'tree-differs' : t.cls })
      );
    }
  }
  return out;
}

defineGate(
  'syntax',
  'Native parity pass 2: the expression language (mathjs 15.3.0 docs/expressions/syntax.md ' +
    'examples, operator table, implicit multiplication, and generated precedence/associativity ' +
    'pairs compared by value and parse-tree shape). functions/tests/native-parity/syntax.test.ts.',
  produce,
  ['ok'],
  { exact: SYNTAX_VERDICTS, patterns: SYNTAX_PATTERNS }
);

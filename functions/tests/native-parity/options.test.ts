/**
 * Native parity, pass 2: option objects and argument forms the type-based signature generator
 * of pass 1 cannot produce (an options object of a given shape, a string-valued option, a
 * callback of a given arity, a dimension, a word size, ...). Each documented option value of
 * the mathjs function is exercised once on both sides, with the same call.
 *
 * Keys: `<function>|<label>`. Classes are those of the first harness.
 */
import { expect, it } from 'vitest';
import {
  attempt,
  classifyPair,
  defaultVerdict,
  defineGate,
  fnOf,
  verdictFor,
  type AuditEntry,
  type Rec,
} from './audit2.js';
import { mathjsLib, native, nativeLib, oracle, type Lib } from './harness.js';
import { OPTION_PATTERNS, OPTION_VERDICTS } from './verdicts-2.js';

/** The calls of one side. */
interface L {
  f(name: string, ...args: unknown[]): unknown;
  readonly lib: Lib;
  readonly ns: Rec;
  u(text: string): unknown;
  bn(v: string): unknown;
  fr(n: number, d?: number): unknown;
  cx(re: number, im: number): unknown;
  m(data: unknown[]): unknown;
  sp(data: unknown[][]): unknown;
  p(text: string): unknown;
}

function side(lib: Lib, ns: Rec): L {
  return {
    f: (name, ...args) => fnOf(ns, name)(...args),
    lib,
    ns,
    u: (t) => lib.unit(t),
    bn: (v) => lib.bignumber(v),
    fr: (n, d) => lib.fraction(n, d),
    cx: (re, im) => lib.complex(re, im),
    m: (d) => lib.dense(d),
    sp: (d) => lib.sparse(d),
    p: (t) => lib.parse(t),
  };
}

const MJ = side(mathjsLib, oracle);
const NT = side(nativeLib, native);

interface Case {
  readonly key: string;
  run(l: L): unknown;
  readonly shapeOnly?: boolean;
}
const cases: Case[] = [];
const c = (key: string, run: (l: L) => unknown, shapeOnly = false): void => {
  cases.push({ key, run, shapeOnly });
};

// --- format ---------------------------------------------------------------------------------
{
  const values: ReadonlyArray<readonly [string, (l: L) => unknown]> = [
    ['1234.5678', () => 1234.5678],
    ['0.000012345', () => 0.000012345],
    ['-255', () => -255],
    ['bn(1234.5678)', (l) => l.bn('1234.5678')],
    ['frac(1,3)', (l) => l.fr(1, 3)],
    ['cx(1/3,-2)', (l) => l.cx(1 / 3, -2)],
    ['unit(1234.5 m)', (l) => l.u('1234.5 m')],
    ['[1/3,2]', () => [1 / 3, 2]],
  ];
  const opts: ReadonlyArray<readonly [string, unknown]> = [
    ['3', 3],
    ['{notation:fixed}', { notation: 'fixed' }],
    ['{notation:fixed,precision:2}', { notation: 'fixed', precision: 2 }],
    ['{notation:exponential}', { notation: 'exponential' }],
    ['{notation:exponential,precision:3}', { notation: 'exponential', precision: 3 }],
    ['{notation:engineering}', { notation: 'engineering' }],
    ['{notation:engineering,precision:4}', { notation: 'engineering', precision: 4 }],
    ['{notation:auto,lowerExp:-2,upperExp:2}', { notation: 'auto', lowerExp: -2, upperExp: 2 }],
    ['{notation:auto,precision:4}', { notation: 'auto', precision: 4 }],
    ['{notation:bin}', { notation: 'bin' }],
    ['{notation:oct}', { notation: 'oct' }],
    ['{notation:hex}', { notation: 'hex' }],
    ['{notation:hex,wordSize:16}', { notation: 'hex', wordSize: 16 }],
    ['{notation:bin,wordSize:8}', { notation: 'bin', wordSize: 8 }],
    ['{fraction:decimal}', { fraction: 'decimal' }],
    ['{fraction:ratio}', { fraction: 'ratio' }],
  ];
  for (const [vl, v] of values) {
    for (const [ol, o] of opts) c(`format|${vl},${ol}`, (l) => l.f('format', v(l), o));
  }
  c('format|callback', (l) => l.f('format', 1 / 3, (x: number) => x.toFixed(2)));
  c('format|string', (l) => l.f('format', 'he"llo'));
  c('format|object', (l) => l.f('format', { a: 1 / 3, b: [1, 2] }, 3));
  c('format|matrix', (l) => l.f('format', l.m([[1 / 3, 2]]), 3));
  c('format|bigint', (l) => l.f('format', 12345678901234567890n));
  c('format|bigint,hex', (l) => l.f('format', 255n, { notation: 'hex' }));
  c('format|Infinity', (l) => l.f('format', -Infinity));
  c('format|NaN', (l) => l.f('format', NaN));
}

// --- print ------------------------------------------------------------------------------------
{
  c('print|$name', (l) => l.f('print', 'Hello, $name!', { name: 'Ada' }));
  c('print|nested', (l) =>
    l.f('print', '$user.name is $user.age', { user: { name: 'Ada', age: 36 } })
  );
  c('print|array index', (l) => l.f('print', 'first $0, second $1', ['a', 'b']));
  c('print|matrix index', (l) => l.f('print', 'v: $0', l.m([1 / 3])));
  c('print|precision', (l) => l.f('print', 'pi = $pi', { pi: Math.PI }, 4));
  c('print|options', (l) => l.f('print', 'x = $x', { x: 1234.5 }, { notation: 'exponential' }));
  c('print|nested array', (l) => l.f('print', '$a.b.0', { a: { b: [7, 8] } }));
  c('print|unit', (l) => l.f('print', 'd = $d', { d: l.u('5.123456 m') }, 3));
}

// --- simplify / derivative / rationalize ----------------------------------------------------------
{
  const s = (l: L, ...args: unknown[]): string => String(l.f('simplify', ...args));
  c('simplify|default', (l) => s(l, '2x + 3x'));
  c('simplify|rules string', (l) => s(l, 'n + n', ['n + n -> 2 * n']));
  c('simplify|rules object', (l) => s(l, 'log(e^x)', [{ l: 'log(e^n)', r: 'n' }]));
  c('simplify|rules function', (l) => s(l, 'x + 0', [(node: { toString(): string }) => node]));
  c('simplify|rules + default', (l) =>
    s(l, 'x^2 + x^2 + 1', [
      ...((l.ns.simplify as { rules?: unknown[] }).rules ?? []),
      'n^2 + n^2 -> 2 n^2',
    ])
  );
  c('simplify|scope', (l) => s(l, 'x * y', { x: 2 }));
  c('simplify|scope Map', (l) => s(l, 'x * y', new Map([['y', 3]])));
  c('simplify|exactFractions:false', (l) => s(l, 'x / 3 + 1/3', {}, { exactFractions: false }));
  c('simplify|fractionsLimit', (l) =>
    s(l, '1000000 / 3', {}, { exactFractions: true, fractionsLimit: 100 })
  );
  c('simplify|context', (l) =>
    s(
      l,
      'x - (x - y)',
      {},
      {
        context: {
          subtract: { trivial: true, total: true, commutative: false, associative: false },
        },
      }
    )
  );
  c('simplify|consoleDebug', (l) => {
    const saved = console.log;
    console.log = (): void => undefined;
    try {
      return s(l, '2x + x', {}, { consoleDebug: true });
    } finally {
      console.log = saved;
    }
  });
  c('simplify|node arg', (l) => s(l, l.p('3 + 4 * x + 2 * x')));
  c('simplifyConstant|string', (l) => String(l.f('simplifyConstant', '1 + 2 * x + 3')));
  c('simplifyCore|string', (l) => String(l.f('simplifyCore', '0 + 1 * x')));
  c('derivative|default', (l) => String(l.f('derivative', 'x^2 + sin(x)', 'x')));
  c('derivative|simplify:false', (l) => String(l.f('derivative', 'x^2', 'x', { simplify: false })));
  c('derivative|node,symbol', (l) => String(l.f('derivative', l.p('x^3'), l.p('x'))));
  c('derivative|evaluate', (l) =>
    (l.f('derivative', 'x^3', 'x') as { evaluate(s: Rec): unknown }).evaluate({ x: 2 })
  );
  c('derivative|multi', (l) => String(l.f('derivative', 'x*y + y^2', 'y')));
  c('rationalize|default', (l) => String(l.f('rationalize', '2x/y - y/(x+1)')));
  c('rationalize|scope', (l) => String(l.f('rationalize', 'x / (x + a)', { a: 2 })));
  c('rationalize|detailed', (l) => {
    const r = l.f('rationalize', 'x^2 + 2x + 1', {}, true) as Rec;
    return [
      String(r.expression),
      String(r.numerator),
      String(r.denominator),
      (r.variables as string[]).join(','),
      (r.coefficients as unknown[]).length,
    ];
  });
  c('rationalize|detailed fraction', (l) => {
    const r = l.f('rationalize', '1/(x+1)', {}, true) as Rec;
    return [String(r.numerator), String(r.denominator)];
  });
  c('symbolicEqual|default', (l) => l.f('symbolicEqual', 'x*y', 'y*x'));
  c('leafCount', (l) => l.f('leafCount', 'x^2 + 3 * y'));
  c('resolve|nested scope', (l) => String(l.f('resolve', 'x + y', { x: 'y + 1', y: 2 })));
  c('polynomialRoot|cubic', (l) => l.f('polynomialRoot', -6, 11, -6, 1));
  c('polynomialRoot|complex', (l) => l.f('polynomialRoot', 1, 0, 1));
}

// --- rounding with units ----------------------------------------------------------------------
for (const fn of ['round', 'ceil', 'floor', 'fix']) {
  c(`${fn}|unit,valueless`, (l) => l.f(fn, l.u('3.14159 m'), l.u('cm')));
  c(`${fn}|unit,digits,valueless`, (l) => l.f(fn, l.u('3.14159 m'), 2, l.u('cm')));
  c(`${fn}|number,digits`, (l) => l.f(fn, -2.345, 2));
  c(`${fn}|bignumber,digits`, (l) => l.f(fn, l.bn('-2.345'), 2));
  c(`${fn}|complex,digits`, (l) => l.f(fn, l.cx(2.345, -1.555), 1));
  c(`${fn}|fraction,digits`, (l) => l.f(fn, l.fr(7, 3), 2));
  c(`${fn}|array,digits`, (l) => l.f(fn, [1.234, -5.678], 1));
  c(`${fn}|negative digits`, (l) => l.f(fn, 1234.5, -2));
}

// --- sort, partitionSelect --------------------------------------------------------------------
{
  const data = (): unknown[] => [3, -1, 2, 10];
  c('sort|asc', (l) => l.f('sort', data(), 'asc'));
  c('sort|desc', (l) => l.f('sort', data(), 'desc'));
  c('sort|natural', (l) => l.f('sort', ['file10', 'file2', 'File1'], 'natural'));
  c('sort|function', (l) =>
    l.f('sort', data(), (a: number, b: number) => Math.abs(a) - Math.abs(b))
  );
  c('sort|matrix', (l) => l.f('sort', l.m([3, 1, 2])));
  c('sort|units', (l) => l.f('sort', [l.u('5 cm'), l.u('1 m'), l.u('2 mm')]));
  c('partitionSelect|asc', (l) => l.f('partitionSelect', data(), 1));
  c('partitionSelect|desc', (l) => l.f('partitionSelect', data(), 1, 'desc'));
  c('partitionSelect|function', (l) =>
    l.f('partitionSelect', data(), 1, (a: number, b: number) => b - a)
  );
  // Quickselect with a random pivot: the partial order is not deterministic; compare the shape.
  c(
    'partitionSelect|mutates the Array in place',
    (l) => {
      const a = data();
      l.f('partitionSelect', a, 1);
      return a;
    },
    true
  );
}

// --- eigs, solvers, norm ----------------------------------------------------------------------
{
  const A = (): number[][] => [
    [2, 1],
    [1, 3],
  ];
  const values = (r: unknown): unknown => (r as Rec).values;
  c('eigs|values', (l) => values(l.f('eigs', A())));
  c('eigs|precision', (l) => values(l.f('eigs', A(), { precision: 1e-6 })));
  c('eigs|eigenvectors:false', (l) =>
    Object.keys(l.f('eigs', A(), { eigenvectors: false }) as Rec).sort()
  );
  c('eigs|eigenvectors shape', (l) => ((l.f('eigs', A()) as Rec).eigenvectors as unknown[]).length);
  c('eigs|number precision', (l) => values(l.f('eigs', A(), 1e-6)));
  c('eigs|complex', (l) =>
    values(
      l.f('eigs', [
        [0, -1],
        [1, 0],
      ])
    )
  );
  c('eigs|matrix', (l) => values(l.f('eigs', l.m(A()))));
  c('eigs|bignumber', (l) =>
    values(
      l.f('eigs', [
        [l.bn('2'), l.bn('1')],
        [l.bn('1'), l.bn('3')],
      ])
    )
  );
  c('lsolve|array', (l) =>
    l.f(
      'lsolve',
      [
        [2, 0],
        [1, 2],
      ],
      [2, 5]
    )
  );
  c('lsolve|column', (l) =>
    l.f(
      'lsolve',
      [
        [2, 0],
        [1, 2],
      ],
      [[2], [5]]
    )
  );
  c('usolve|matrix', (l) =>
    l.f(
      'usolve',
      l.m([
        [2, 1],
        [0, 2],
      ]),
      [3, 4]
    )
  );
  c('lusolve|array', (l) =>
    l.f(
      'lusolve',
      [
        [1, 2],
        [3, 4],
      ],
      [5, 6]
    )
  );
  c('lusolve|sparse', (l) =>
    l.f(
      'lusolve',
      l.sp([
        [4, 1],
        [1, 3],
      ]),
      [1, 2]
    )
  );
  c('lusolve|lup', (l) =>
    l.f(
      'lusolve',
      l.f('lup', [
        [1, 2],
        [3, 4],
      ]),
      [5, 6]
    )
  );
  c('lusolve|slu order,threshold', (l) =>
    l.f(
      'lusolve',
      l.sp([
        [4, 1],
        [1, 3],
      ]),
      [1, 2],
      1,
      0.001
    )
  );
  // mathjs attaches a toString() to decomposition results of an expression.
  c('decomposition|lup toString', (l) => String(l.f('evaluate', 'lup([[2, 1], [1, 4]])')));
  c('decomposition|qr toString', (l) => String(l.f('evaluate', 'qr([[1, 2], [3, 4]])')));
  c('decomposition|slu toString', (l) =>
    String(l.f('evaluate', 'slu(sparse([[4, 1], [1, 3]]), 1, 0.001)'))
  );
  c('lsolveAll|singular', (l) =>
    l.f(
      'lsolveAll',
      [
        [1, 0],
        [1, 0],
      ],
      [0, 0]
    )
  );
  c('usolveAll|singular', (l) =>
    l.f(
      'usolveAll',
      [
        [1, 1],
        [0, 0],
      ],
      [2, 0]
    )
  );
  for (const p of [1, 2, 3, 'Infinity', '-Infinity', 'fro', 'inf']) {
    const pv = p === 'Infinity' ? Infinity : p === '-Infinity' ? -Infinity : p;
    c(`norm|vector,${p}`, (l) => l.f('norm', [3, -4, 1], pv));
    c(`norm|matrix,${p}`, (l) =>
      l.f(
        'norm',
        [
          [1, -2],
          [3, 4],
        ],
        pv
      )
    );
  }
  c('norm|complex vector', (l) => l.f('norm', [l.cx(3, 4), 1]));
}

// --- statistics -------------------------------------------------------------------------------
{
  const X = (): number[] => [2, 4, 4, 5, 9];
  const M2 = (): number[][] => [
    [1, 2, 3],
    [4, 6, 8],
  ];
  for (const norm of ['unbiased', 'uncorrected', 'biased']) {
    c(`std|${norm}`, (l) => l.f('std', X(), norm));
    c(`variance|${norm}`, (l) => l.f('variance', X(), norm));
    c(`std|matrix,dim 1,${norm}`, (l) => l.f('std', M2(), 1, norm));
    c(`variance|matrix,dim 0,${norm}`, (l) => l.f('variance', M2(), 0, norm));
  }
  c('mad|array', (l) => l.f('mad', X()));
  c('mad|matrix', (l) => l.f('mad', l.m(X())));
  c('median|matrix', (l) => l.f('median', M2()));
  c('median|units', (l) => l.f('median', [l.u('1 m'), l.u('3 cm'), l.u('2 m')]));
  c('mean|dim 0', (l) => l.f('mean', M2(), 0));
  c('mean|dim 1', (l) => l.f('mean', M2(), 1));
  c('sum|dim 1', (l) => l.f('sum', M2(), 1));
  c('prod|dim 0', (l) => l.f('prod', M2(), 0));
  c('max|dim 1', (l) => l.f('max', M2(), 1));
  c('min|dim 0', (l) => l.f('min', M2(), 0));
  c('cumsum|dim 1', (l) => l.f('cumsum', M2(), 1));
  c('mode|array', (l) => l.f('mode', [1, 2, 2, 3, 3]));
  c('quantileSeq|0.5', (l) => l.f('quantileSeq', X(), 0.5));
  c('quantileSeq|[0.25,0.75]', (l) => l.f('quantileSeq', X(), [0.25, 0.75]));
  c('quantileSeq|sorted', (l) => l.f('quantileSeq', [1, 2, 3, 4], 0.3, true));
  c('quantileSeq|count 4', (l) => l.f('quantileSeq', X(), 4));
  c('quantileSeq|bignumber prob', (l) => l.f('quantileSeq', X(), l.bn('0.5')));
  c('quantileSeq|matrix dim', (l) => l.f('quantileSeq', M2(), 0.5, 1));
  c('corr|arrays', (l) => l.f('corr', [1, 2, 3, 4], [2, 4, 5, 9]));
  c('corr|matrices', (l) =>
    l.f(
      'corr',
      [
        [1, 2, 3],
        [4, 5, 7],
      ],
      [
        [3, 2, 1],
        [1, 1, 2],
      ]
    )
  );
}

// --- random ---------------------------------------------------------------------------------
{
  c('random|size', (l) => l.f('random', [2, 3]), true);
  c('random|size,min,max', (l) => l.f('random', [3], 10, 20), true);
  c('random|min,max', (l) => l.f('random', 10, 20), true);
  c('randomInt|size,min,max', (l) => l.f('randomInt', [2, 2], 1, 6), true);
  c('randomInt|max', (l) => l.f('randomInt', 6), true);
  c('randomInt|bigint', (l) => l.f('randomInt', 1n, 6n), true);
  c('pickRandom|number', (l) => l.f('pickRandom', [1, 2, 3, 4], 2), true);
  c('pickRandom|weights', (l) => l.f('pickRandom', [1, 2, 3, 4], 2, [1, 1, 1, 5]), true);
  c(
    'pickRandom|options',
    (l) =>
      l.f('pickRandom', [1, 2, 3, 4], { number: 3, weights: [1, 1, 1, 5], elementWise: false }),
    true
  );
  c(
    'pickRandom|matrix',
    (l) =>
      l.f(
        'pickRandom',
        l.m([
          [1, 2],
          [3, 4],
        ]),
        { number: 1 }
      ),
    true
  );
  c('random|range bounds', (l) => {
    const v = l.f('random', [200], 10, 20) as number[] | { toArray(): number[] };
    const a = Array.isArray(v) ? v : v.toArray();
    return a.every((x) => x >= 10 && x < 20);
  });
  c('randomInt|range bounds', (l) => {
    const v = l.f('randomInt', [200], 1, 3) as number[] | { toArray(): number[] };
    const a = Array.isArray(v) ? v : v.toArray();
    return a.every((x) => x === 1 || x === 2);
  });
}

// --- range ----------------------------------------------------------------------------------
{
  c('range|string', (l) => l.f('range', '2:5'));
  c('range|string step', (l) => l.f('range', '10:-3:0'));
  c('range|string includeEnd', (l) => l.f('range', '1:4', true));
  c('range|numbers includeEnd', (l) => l.f('range', 0, 2, 0.5, true));
  c('range|negative step', (l) => l.f('range', 5, 0, -2));
  c('range|fractional step', (l) => l.f('range', 0, 1, 0.25));
  c('range|bignumber', (l) => l.f('range', l.bn('0'), l.bn('1'), l.bn('0.25')));
  c('range|bigint', (l) => l.f('range', 1n, 5n, 2n));
  c('range|fraction', (l) => l.f('range', l.fr(0), l.fr(1), l.fr(1, 3)));
  c('range|unit', (l) => l.f('range', l.u('0 m'), l.u('3 m'), l.u('1 m')));
  c('range|unit includeEnd', (l) => l.f('range', l.u('0 cm'), l.u('1 m'), l.u('25 cm'), true));
  c('range|string bignumber', (l) => l.f('range', '1:0.5:3'));
}

// --- index, subset, concat ----------------------------------------------------------------------
{
  const A = (): number[][] => [
    [1, 2, 3],
    [4, 5, 6],
  ];
  c('subset|range', (l) => l.f('subset', A(), l.f('index', l.lib.range(0, 2, 1), 1)));
  c('subset|array', (l) => l.f('subset', A(), l.f('index', 1, [0, 2])));
  c('subset|boolean', (l) => l.f('subset', A(), l.f('index', [true, false], [false, true, true])));
  c('subset|matrix index', (l) => l.f('subset', l.m(A()), l.f('index', l.m([0, 1]), 0)));
  c('subset|object property', (l) => l.f('subset', { a: { b: 7 } }, l.f('index', 'a')));
  c('subset|string', (l) => l.f('subset', 'hello', l.f('index', l.lib.range(1, 4, 1))));
  c('subset|set scalar', (l) => l.f('subset', A(), l.f('index', 0, 0), 9));
  c('subset|set grow default', (l) => l.f('subset', [1, 2], l.f('index', 4), 9, 0));
  c('subset|set object', (l) => l.f('subset', { a: 1 }, l.f('index', 'b'), 2));
  c('subset|set string', (l) => l.f('subset', 'hello', l.f('index', 0), 'J'));
  c('concat|dim 0', (l) => l.f('concat', [[1, 2]], [[3, 4]], 0));
  c('concat|dim 1', (l) => l.f('concat', [[1, 2]], [[3, 4]], 1));
  c('concat|bignumber dim', (l) => l.f('concat', [[1, 2]], [[3, 4]], l.bn('0')));
  c('concat|strings', (l) => l.f('concat', 'ab', 'cd'));
  c('concat|mixed', (l) => l.f('concat', l.m([1, 2]), [3]));
}

// --- map / forEach / filter ---------------------------------------------------------------------
{
  c('map|arity 1', (l) => l.f('map', [1, 2, 3], (x: number) => x * 2));
  c('map|arity 2', (l) => l.f('map', [10, 20], (_x: number, i: number[]) => i[0]));
  c('map|arity 3', (l) =>
    l.f('map', [10, 20], (_x: number, _i: number[], a: number[]) => a.length)
  );
  c('map|multi array', (l) => l.f('map', [1, 2], [10, 20], (a: number, b: number) => a + b));
  c('map|multi broadcast', (l) =>
    l.f('map', [[1], [2]], [10, 20], (a: number, b: number) => a + b)
  );
  c('map|matrix', (l) => l.f('map', l.m([[1, 2]]), (x: number) => x + 1));
  c('map|typed callback', (l) => l.f('map', [1, 4], l.ns.sqrt));
  c('forEach|arity 2', (l) => {
    const seen: string[] = [];
    l.f('forEach', [[1, 2]], (x: number, i: number[]) => seen.push(`${x}@${i.join(',')}`));
    return seen;
  });
  c('filter|function', (l) => l.f('filter', [1, 2, 3, 4], (x: number) => x % 2 === 0));
  c('filter|regexp', (l) => l.f('filter', ['23', 'foo', '100'], /[0-9]+/));
  c('filter|arity 2', (l) => l.f('filter', [5, 6, 7], (_x: number, i: number[]) => i[0] > 0));
  c('mapSlices|dim 0', (l) =>
    l.f(
      'mapSlices',
      [
        [1, 2],
        [3, 4],
      ],
      0,
      (v: number[]) => v.length
    )
  );
  c('apply|dim 1', (l) =>
    l.f(
      'apply',
      [
        [1, 2],
        [3, 4],
      ],
      1,
      (v: unknown) => l.f('sum', v)
    )
  );
}

// --- matrix construction ------------------------------------------------------------------------
{
  c('matrixFromRows|arrays', (l) => l.f('matrixFromRows', [1, 2], [3, 4]));
  c('matrixFromRows|matrices', (l) => l.f('matrixFromRows', l.m([1, 2]), l.m([3, 4])));
  c('matrixFromColumns|arrays', (l) => l.f('matrixFromColumns', [1, 2], [3, 4]));
  c('matrixFromFunction|size,fn', (l) =>
    l.f('matrixFromFunction', [2, 3], (i: number[]) => i[0] * 10 + i[1])
  );
  c('matrixFromFunction|fn,size,sparse', (l) =>
    l.f('matrixFromFunction', [2, 2], (i: number[]) => (i[0] === i[1] ? 1 : 0), 'sparse')
  );
  c('matrixFromFunction|datatype', (l) =>
    l.f('matrixFromFunction', [2], 'dense', 'number', (i: number[]) => i[0])
  );
  c('diag|k=1', (l) => l.f('diag', [1, 2], 1));
  c('diag|k=-1', (l) => l.f('diag', [1, 2], -1));
  c('diag|extract k=1', (l) =>
    l.f(
      'diag',
      [
        [1, 2, 3],
        [4, 5, 6],
      ],
      1
    )
  );
  c('diag|sparse format', (l) => l.f('diag', [1, 2], 0, 'sparse'));
  c('kron|vectors', (l) => l.f('kron', [1, 2], [3, 4]));
  c('kron|matrices', (l) =>
    l.f(
      'kron',
      [
        [1, 2],
        [3, 4],
      ],
      [
        [0, 1],
        [1, 0],
      ]
    )
  );
  c('kron|row,column', (l) => l.f('kron', [[1, 2]], [[1], [2]]));
  c('identity|size,format', (l) => l.f('identity', [2, 3], 'sparse'));
  c('zeros|bignumber size', (l) => l.f('zeros', l.bn('2')));
  c('ones|format', (l) => l.f('ones', 2, 2, 'dense'));
  c('reshape|-1', (l) => l.f('reshape', [1, 2, 3, 4, 5, 6], [-1, 2]));
  c('resize|default', (l) => l.f('resize', [1, 2], [4], 9));
  c('resize|string', (l) => l.f('resize', 'ab', [4], '-'));
  c('squeeze|matrix', (l) => l.f('squeeze', [[[1], [2]]]));
  c('flatten|matrix', (l) =>
    l.f(
      'flatten',
      l.m([
        [1, 2],
        [3, 4],
      ])
    )
  );
}

// --- signal processing ----------------------------------------------------------------------
{
  c('fft|1-D', (l) => l.f('fft', [1, 2, 3, 4]));
  c('fft|2-D', (l) =>
    l.f('fft', [
      [1, 0],
      [0, 0],
    ])
  );
  c('fft|3-D', (l) =>
    l.f('fft', [
      [
        [1, 0],
        [0, 0],
      ],
      [
        [0, 0],
        [0, 1],
      ],
    ])
  );
  c('ifft|2-D', (l) =>
    l.f('ifft', [
      [4, 0],
      [0, 0],
    ])
  );
  c('fft|matrix', (l) => l.f('fft', l.m([1, 0, 0, 0])));
  c('fft|length 3', (l) => l.f('fft', [1, 2, 3]));
  c('freqz|b,a', (l) => (l.f('freqz', [1, 2], [1, 2, 3], 4) as Rec).h);
  c('freqz|b,a,w', (l) => (l.f('freqz', [1, 2], [1, 2, 3], [0, 1]) as Rec).h);
  c('freqz|w', (l) => (l.f('freqz', [1, 2], [1, 2, 3], 4) as Rec).w);
  c('zpk2tf|z,p,k', (l) => l.f('zpk2tf', [1, 2], [-1, -2], 1));
  c('zpk2tf|complex', (l) => l.f('zpk2tf', [l.cx(1, 1), l.cx(1, -1)], [0.5], 2));
}

// --- solveODE ------------------------------------------------------------------------------
{
  const f =
    (l: L) =>
    (_t: unknown, y: unknown): unknown =>
      l.f('unaryMinus', y);
  const last = (r: unknown): unknown => {
    const y = (r as Rec).y as unknown[] | { toArray(): unknown[] };
    const arr = Array.isArray(y) ? y : y.toArray();
    return arr[arr.length - 1];
  };
  const close = (v: unknown, want: number): boolean => Math.abs(Number(v) - want) < 1e-4;
  c('solveODE|default', (l) => close(last(l.f('solveODE', f(l), [0, 1], 1)), Math.exp(-1)));
  for (const method of ['RK23', 'RK45']) {
    c(`solveODE|method ${method}`, (l) =>
      close(last(l.f('solveODE', f(l), [0, 1], 1, { method })), Math.exp(-1))
    );
  }
  c('solveODE|tol', (l) =>
    close(last(l.f('solveODE', f(l), [0, 1], 1, { tol: 1e-8 })), Math.exp(-1))
  );
  c('solveODE|maxStep', (l) =>
    close(last(l.f('solveODE', f(l), [0, 1], 1, { maxStep: 0.01 })), Math.exp(-1))
  );
  c('solveODE|minStep', (l) =>
    close(last(l.f('solveODE', f(l), [0, 1], 1, { minStep: 0.001 })), Math.exp(-1))
  );
  c('solveODE|firstStep', (l) =>
    close(last(l.f('solveODE', f(l), [0, 1], 1, { firstStep: 0.1 })), Math.exp(-1))
  );
  c(
    'solveODE|maxIter',
    (l) => (l.f('solveODE', f(l), [0, 100], 1, { maxIter: 3 }) as Rec).t !== undefined
  );
  c('solveODE|vector', (l) => {
    const r = l.f(
      'solveODE',
      (_t: number, y: number[]) => [y[1], -y[0]],
      [0, Math.PI / 2],
      [0, 1]
    ) as Rec;
    const y = r.y as unknown[];
    const lastY = (Array.isArray(y) ? y : (y as unknown as { toArray(): unknown[] }).toArray())[
      y.length - 1
    ] as number[];
    return close(lastY[0], 1);
  });
  c('solveODE|units', (l) => {
    const r = l.f(
      'solveODE',
      (_t: unknown, y: unknown) => l.f('divide', l.f('unaryMinus', y), l.u('1 s')),
      [l.u('0 s'), l.u('1 s')],
      l.u('1 m')
    ) as Rec;
    return String((r.y as unknown[])[(r.y as unknown[]).length - 1]).endsWith('m');
  });
  c('solveODE|backward', (l) => close(last(l.f('solveODE', f(l), [1, 0], Math.exp(-1))), 1));
}

// --- geometry ---------------------------------------------------------------------------------
{
  c('distance|points 2D', (l) => l.f('distance', [0, 0], [3, 4]));
  c('distance|points 3D', (l) => l.f('distance', [0, 0, 0], [1, 2, 2]));
  c('distance|objects 2D', (l) =>
    l.f('distance', { pointOneX: 4, pointOneY: 5 }, { pointTwoX: 2, pointTwoY: 7 })
  );
  c('distance|point to line (3 pts)', (l) => l.f('distance', [1, 1], [0, 0], [2, 0]));
  c('distance|point to line (coef)', (l) => l.f('distance', [1, 1], [1, -1, 0]));
  c('distance|point to line objects', (l) =>
    l.f('distance', { pointX: 2, pointY: 5 }, { xCoeffLine: 4, yCoeffLine: 5, constant: 6 })
  );
  c('distance|3D point to line', (l) => l.f('distance', [1, 1, 1], [0, 0, 0, 1, 0, 0]));
  c('distance|array of points', (l) =>
    l.f('distance', [
      [0, 0],
      [3, 4],
      [6, 8],
    ])
  );
  c('intersect|2D lines', (l) => l.f('intersect', [0, 0], [2, 2], [0, 2], [2, 0]));
  c('intersect|3D lines', (l) => l.f('intersect', [0, 0, 0], [1, 1, 1], [0, 1, 0], [1, 0, 1]));
  c('intersect|line plane', (l) => l.f('intersect', [0, 0, 0], [1, 1, 1], [0, 0, 1, 1]));
  c('intersect|parallel', (l) => l.f('intersect', [0, 0], [1, 1], [0, 1], [1, 2]));
}

// --- bin/oct/hex, numeric, typeOf, is* ----------------------------------------------------------
{
  for (const fn of ['bin', 'oct', 'hex']) {
    c(`${fn}|number`, (l) => l.f(fn, 255));
    c(`${fn}|negative,wordSize 8`, (l) => l.f(fn, -1, 8));
    c(`${fn}|wordSize 16`, (l) => l.f(fn, 255, 16));
    c(`${fn}|fraction`, (l) => l.f(fn, 0.5));
    c(`${fn}|bignumber`, (l) => l.f(fn, l.bn('255')));
    c(`${fn}|bigint`, (l) => l.f(fn, 255n));
  }
  for (const to of ['number', 'BigNumber', 'Fraction', 'bigint']) {
    c(`numeric|"2.5"->${to}`, (l) => l.f('numeric', to === 'bigint' ? '25' : '2.5', to));
    c(`numeric|frac->${to}`, (l) =>
      l.f('numeric', l.fr(to === 'bigint' ? 4 : 1, to === 'bigint' ? 1 : 4), to)
    );
    c(`numeric|bn->${to}`, (l) => l.f('numeric', l.bn(to === 'bigint' ? '7' : '0.75'), to));
    c(`numeric|bigint->${to}`, (l) => l.f('numeric', 12n, to));
  }
  const kinds: ReadonlyArray<readonly [string, (l: L) => unknown]> = [
    ['number', () => 2],
    ['NaN', () => NaN],
    ['bigint', () => 2n],
    ['BigNumber', (l) => l.bn('2')],
    ['Fraction', (l) => l.fr(1, 2)],
    ['Complex', (l) => l.cx(1, 2)],
    ['Unit', (l) => l.u('2 m')],
    ['string', () => 'x'],
    ['boolean', () => true],
    ['null', () => null],
    ['undefined', () => undefined],
    ['Array', () => [1]],
    ['DenseMatrix', (l) => l.m([1])],
    ['SparseMatrix', (l) => l.sp([[1]])],
    ['Range', (l) => l.lib.range(0, 2)],
    ['Index', (l) => l.f('index', 0)],
    ['Object', () => ({ a: 1 })],
    ['Map', () => new Map()],
    ['function', () => (x: number) => x],
    ['RegExp', () => /x/],
    ['Date', () => new Date(0)],
    ['ResultSet', (l) => l.lib.resultSet([1])],
    ['Node', (l) => l.p('x + 1')],
    ['SymbolNode', (l) => l.p('x')],
    ['Chain', (l) => l.f('chain', 1)],
    ['Help', (l) => l.f('help', 'sin')],
  ];
  for (const [label, make] of kinds) c(`typeOf|${label}`, (l) => l.f('typeOf', make(l)));
  const guards = [
    'isNumber',
    'isBigNumber',
    'isBigInt',
    'isComplex',
    'isFraction',
    'isUnit',
    'isString',
    'isArray',
    'isMatrix',
    'isCollection',
    'isDenseMatrix',
    'isSparseMatrix',
    'isRange',
    'isIndex',
    'isBoolean',
    'isResultSet',
    'isHelp',
    'isFunction',
    'isDate',
    'isRegExp',
    'isObject',
    'isMap',
    'isNull',
    'isUndefined',
    'isNode',
    'isSymbolNode',
    'isConstantNode',
    'isOperatorNode',
    'isChain',
    'isNumeric',
    'isAccessorNode',
    'isArrayNode',
    'isAssignmentNode',
    'isBlockNode',
    'isConditionalNode',
    'isFunctionAssignmentNode',
    'isFunctionNode',
    'isIndexNode',
    'isObjectNode',
    'isParenthesisNode',
    'isRangeNode',
    'isRelationalNode',
    'isObjectWrappingMap',
    'isPartitionedMap',
    'isPrimitiveValue',
  ];
  for (const g of guards) {
    c(`${g}|every kind`, (l) =>
      kinds
        .map(([label, make]) => {
          const r = attempt(() => l.f(g, make(l)));
          return r.ok ? (r.value === true ? label : '') : `${label}:throws`;
        })
        .filter((x) => x !== '')
        .join(' ')
    );
  }
}

// --- strings ----------------------------------------------------------------------------------
{
  c('compareText|strings', (l) => l.f('compareText', 'a', 'b'));
  c('compareText|array', (l) => l.f('compareText', 'B', ['A', 'B', 'C']));
  c('equalText|array', (l) => l.f('equalText', 'B', ['A', 'B', 'C']));
  c('compareNatural|mixed', (l) => l.f('compareNatural', 'x10', 'x9'));
  c('compareNatural|units', (l) => l.f('compareNatural', l.u('1 m'), l.u('2 cm')));
  c('compareNatural|complex', (l) => l.f('compareNatural', l.cx(1, 2), l.cx(1, 3)));
  c('compareNatural|arrays', (l) => l.f('compareNatural', [1, 2], [1, 3]));
  c('string|number', (l) => l.f('string', 1 / 3));
  c('string|array', (l) => l.f('string', [1, 2]));
  c('number|string unit', (l) => l.f('number', l.u('5 cm'), 'mm'));
  c('number|hex string', (l) => l.f('number', '0xff'));
  c('number|bin string word', (l) => l.f('number', '0b11111111i8'));
  c('bignumber|hex string', (l) => String(l.f('bignumber', '0xff')));
  c('fraction|string', (l) => l.f('fraction', '0.(3)'));
  c('fraction|ratio string', (l) => l.f('fraction', '2/3'));
  c('complex|string', (l) => l.f('complex', '2 - 3i'));
  c('complex|polar', (l) => l.f('complex', { abs: 2, arg: Math.PI / 2 }));
  c('unit|value,unit string', (l) => l.f('unit', 5, 'cm'));
  c('unit|string list', (l) => l.f('unit', ['5 cm', '2 m']));
  c('to|string array', (l) => l.f('to', l.u('5 cm'), 'mm'));
  c('add|strings', (l) => l.f('add', '2.3', '4'));
  c('multiply|strings', (l) => l.f('multiply', '2', '3'));
  c('add|string+number', (l) => l.f('add', '2', 3));
  c('multiply|string*number', (l) => l.f('multiply', 2, '3'));
  c('add|boolean', (l) => l.f('add', true, 2));
  c('multiply|boolean', (l) => l.f('multiply', true, 2));
  c('dotMultiply|strings', (l) => l.f('dotMultiply', '2', '3'));
}

function produce(): AuditEntry[] {
  return cases.map((cs) => {
    const left = attempt(() => cs.run(MJ));
    const right = attempt(() => cs.run(NT));
    const r = classifyPair(left, right, { shapeOnly: cs.shapeOnly });
    const reviewed = verdictFor(cs.key, r.cls, OPTION_VERDICTS, OPTION_PATTERNS);
    return {
      key: cs.key,
      cls: r.cls,
      verdict: reviewed?.verdict ?? defaultVerdict(r.cls),
      note: reviewed?.note,
      sample: r.cls === 'ok' ? undefined : { mathjs: r.mathjs, native: r.native },
    };
  });
}

defineGate(
  'options',
  'Native parity pass 2: documented option objects and argument forms of mathjs functions ' +
    '(format, print, simplify, derivative, rationalize, rounding with units, sort, eigs, ' +
    'solvers, norm, statistics, random, range, index/subset, concat, map/filter, matrix ' +
    'construction, fft, freqz, zpk2tf, solveODE, geometry, bin/oct/hex, numeric, typeOf, is*, ' +
    'strings). functions/tests/native-parity/options.test.ts.',
  produce,
  ['ok'],
  { exact: OPTION_VERDICTS, patterns: OPTION_PATTERNS }
);

it('formats the factors and permutations returned by native decomposition expressions', () => {
  const display = (expr: string) => NT.f('format', NT.f('evaluate', expr));
  expect(display('lup([[2,1],[1,4]])')).toBe(
    '{"L": [[1, 0], [0.5, 1]], "U": [[2, 1], [0, 3.5]], "p": [0, 1]}'
  );
  const qr = display('qr([[2,1],[1,4]])');
  expect(qr).toContain('"Q": [[');
  expect(qr).toContain('"R": [[');
  const sparse = display('slu(sparse([[4,1],[1,3]]),1,0.001)');
  for (const label of ['"L": Sparse Matrix', '"U": Sparse Matrix', '"p": [0, 1]', '"q": [0, 1]']) {
    expect(sparse).toContain(label);
  }
});

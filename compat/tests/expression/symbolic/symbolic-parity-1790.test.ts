/**
 * #1790 — `simplify`, `simplifyConstant`, `simplifyCore`, `derivative`, `resolve`,
 * `symbolicEqual` and `leafCount` against the mathjs 15.3.0 oracle.
 *
 * The 17 mathjs unit tests that the issue lists failed for five reasons: the native `simplify`
 * adds canonical forms to the rule list; the native `derivative` of `acoth` had the wrong sign;
 * a typed-function error named the node types in another order; a node that compat returned
 * carried an own enumerable marker; and `simplify` on a `bigint` instance did not use the
 * functions of that instance. Every expected value below is read from the oracle at run time,
 * on the named exports and on a `create(all)` instance.
 */
import { requireMembers } from '../../helpers/runtime-surface.js';
import { describe, expect, it } from 'vitest';
import * as oracle from 'mathjs';
import * as compat from '../../../src/index.js';
import {
  DERIVATIVE_INPUTS,
  LEAF_COUNT_INPUTS,
  RESOLVE_INPUTS,
  SIMPLIFY_CONSTANT_INPUTS,
  SIMPLIFY_CORE_INPUTS,
  SIMPLIFY_INPUTS,
  SYMBOLIC_EQUAL_INPUTS,
} from '../../helpers/algebra-unit-inputs.js';
import {
  describeValue,
  outcome,
  type SymbolicApi,
  type SymbolicNode,
} from '../../helpers/symbolic-oracle.js';

type Scope = Record<string, unknown>;

interface InstanceApi extends SymbolicApi {
  create(factories: unknown, config?: Scope): InstanceApi;
  all: unknown;
  evaluate(expr: string, scope?: Scope): unknown;
  import(functions: Scope): void;
  matrix(data: unknown): unknown;
  bignumber(value: unknown): unknown;
  fraction(numerator: unknown, denominator?: unknown): unknown;
  equal(a: unknown, b: unknown): unknown;
  log(x: unknown, base?: unknown): unknown;
}

const oracleNamed = requireMembers<InstanceApi>(oracle, 'evaluate', 'matrix');
const compatNamed = requireMembers<InstanceApi>(compat, 'evaluate', 'matrix');
const oracleInstance = oracleNamed.create(oracleNamed.all);
const compatInstance = compatNamed.create(compatNamed.all);

const SURFACES: ReadonlyArray<{ name: string; oracle: InstanceApi; compat: InstanceApi }> = [
  { name: 'named exports', oracle: oracleNamed, compat: compatNamed },
  { name: 'create(all) instance', oracle: oracleInstance, compat: compatInstance },
];

/** Compare one call on the oracle and on compat, on both surfaces. */
function expectParity(label: string, run: (api: InstanceApi) => unknown): void {
  for (const surface of SURFACES) {
    expect(
      outcome(() => run(surface.compat)),
      `${label} [${surface.name}]`
    ).toBe(outcome(() => run(surface.oracle)));
  }
}

/** The same, and the oracle must throw: the case pins an error. */
function expectSameError(label: string, run: (api: InstanceApi) => unknown): void {
  for (const surface of SURFACES) {
    const expected = outcome(() => run(surface.oracle));
    expect(expected.startsWith('THROW '), `${label} [${surface.name}] throws in mathjs`).toBe(true);
    expect(
      outcome(() => run(surface.compat)),
      `${label} [${surface.name}]`
    ).toBe(expected);
  }
}

describe('#1790 the mathjs unit tests that failed', () => {
  it('simplify handles string constants', () => {
    for (const expr of [
      '"a"',
      'foo("0xffff")',
      '"1234"',
      'concat("a","b")',
      'matrix(size(concat("A","4/2")))',
      'string(4/2)',
      'string(2)',
      '2+number("2")',
    ]) {
      expectParity(expr, (api) => api.simplify(expr));
    }
    expect(String(compatNamed.simplify('string(4/2)'))).toBe('"2"');
  });

  it('simplify collects like terms that are embedded in other terms', () => {
    for (const expr of [
      '10 - (x - 2)',
      'x - (y + x)',
      'x - (y - y + x)',
      'x - (y - (y - x))',
      '5 + (5 * x) - (3 * x) + 2',
      'x^2*y^2 - (x*y)^2',
      '(x*z^2 + y*z)/z^4',
      '(x^2*y + z*y)/y^4',
      '6x/3x',
      '-28y/-4y',
      '-28*(z/-4z)',
      '(x^2 + 2x)*x',
    ]) {
      expectParity(expr, (api) => api.simplify(expr));
    }
    expect(String(compatNamed.simplify('(x^2 + 2x)*x'))).toBe('2 * x ^ 2 + x ^ 3');
  });

  it('simplify preserves the value of bigints', () => {
    const evaluated = (api: InstanceApi, expr: string): string =>
      outcome(() => {
        const bigmath = api.create(api.all, { number: 'bigint' });
        const value = (bigmath.simplify(expr) as SymbolicNode).evaluate();
        return `${typeof value} ${String(value)}`;
      });
    for (const expr of [
      '70000000000000000123 + 1',
      '70000000000000000123 + 5e3',
      '70000000000000000123 + bigint(5000)',
    ]) {
      expect(evaluated(compatNamed, expr), expr).toBe(evaluated(oracleNamed, expr));
    }
    expect(evaluated(compatNamed, '70000000000000000123 + 1')).toContain(
      'bigint 70000000000000000124'
    );
  });

  it('simplify preserves values according to context', () => {
    const contexts = ['realContext', 'positiveContext'] as const;
    for (const context of contexts) {
      for (const expr of ['x/x', 'x-x', 'x-2*x', '+x+abs(x)', 'abs(x)', 'x*y/x', 'sqrt(x^2)']) {
        expectParity(`${expr} in ${context}`, (api) =>
          api.simplify(expr, {}, { context: api.simplify[context] })
        );
      }
    }
    const zeroes = { x: 0 };
    const value = (api: InstanceApi): string =>
      outcome(() =>
        (
          api.simplify('x/x', {}, { context: api.simplify.positiveContext }) as SymbolicNode
        ).evaluate(zeroes)
      );
    expect(value(compatInstance)).toBe(value(oracleInstance));
  });

  it('derivative returns the correct sign for acoth', () => {
    expectParity('acoth(x)', (api) => api.derivative('acoth(x)', 'x'));
    expectParity('acoth(2x)', (api) => api.derivative('acoth((2x))', 'x', { simplify: false }));
    const slope = (api: InstanceApi): unknown =>
      (api.derivative('acoth(x)', 'x') as SymbolicNode).evaluate({ x: 2 });
    expect(slope(compatNamed)).toBe(slope(oracleNamed));
    expect(Math.abs((slope(compatNamed) as number) + 1 / 3)).toBeLessThan(1e-12);
  });

  it('derivative throws the mathjs error for incorrect argument types', () => {
    expectSameError('a number as variable', (api) => api.derivative('42', '42'));
    expectSameError('a matrix', (api) => api.derivative('[1, 2; 3, 4]', 'x'));
    expectSameError('a sum with a matrix', (api) => api.derivative('x + [1, 2; 3, 4]', 'x'));
    expectSameError('an index', (api) => api.derivative('x[1] * 0', 'x'));
    expectSameError('a number', (api) => api.derivative(12, 'x'));
    expectSameError('a number as second argument', (api) => api.derivative('x', 12));
    expectSameError('undefined', (api) => api.derivative(undefined, 'x'));
  });

  it('derivative throws the mathjs error for an incorrect number of arguments', () => {
    expectSameError('one argument', (api) => api.derivative('x + 2'));
    expectSameError('five arguments', (api) => api.derivative('x + 2', 'x', {}, true, 42));
    expectSameError('no argument', (api) => api.derivative());
  });

  it('resolve operates directly on strings and returns the node that parse returns', () => {
    const keysOf = (node: unknown): string =>
      JSON.stringify(node, (_key, value: unknown) =>
        typeof value === 'object' && value !== null && !Array.isArray(value)
          ? {
              keys: Object.keys(value).sort(),
              symbols: Object.getOwnPropertySymbols(value).length,
              ...value,
            }
          : value
      );
    for (const surface of SURFACES) {
      const collapsing = (api: InstanceApi): Scope => ({ x: api.parse('y'), y: api.parse('z') });
      const cases: Array<[(api: InstanceApi) => unknown, string]> = [
        [(api) => api.resolve('x+y', { x: 1 }), '1 + y'],
        [(api) => api.resolve('x + y', collapsing(api)), 'z + z'],
        [(api) => api.resolve('[x, y, 1, w]', collapsing(api)), '[z, z, 1, w]'],
        [(api) => api.resolve('x+y', new Map([['x', 1]])), '1 + y'],
      ];
      for (const [run, parsed] of cases) {
        // The own enumerable keys, at every level, are those of the parsed node: mathjs tests
        // this with assert.deepStrictEqual.
        expect(keysOf(run(surface.compat)), `${parsed} [${surface.name}]`).toBe(
          keysOf(surface.compat.parse(parsed))
        );
        expect(describeValue(run(surface.compat))).toBe(describeValue(run(surface.oracle)));
      }
    }
  });

  it('resolve substitutes scoped constants from Map like scopes', () => {
    expectParity('Map scope', (api) => api.resolve(api.parse('x+y'), new Map([['x', 1]])));
    expectParity('empty Map', (api) => api.simplify('x+y', new Map()));
    expectParity('Map with a number', (api) => api.simplify('x+y', new Map([['x', 1]])));
    expectParity('Map with a node', (api) => api.simplify('x+y', new Map([['x', api.parse('1')]])));
  });

  it('resolve resolves multiple nodes', () => {
    const scope = { x: 1, y: 2 };
    const expressions = (api: InstanceApi): unknown[] => [api.parse('x+z'), 'y+z', 'y-x'];
    expectParity('array, no scope', (api) => api.resolve(expressions(api)));
    expectParity('array', (api) => api.resolve(expressions(api), scope));
    expectParity('matrix', (api) => String(api.resolve(api.matrix(expressions(api)), scope)));
    expectParity('nested array', (api) => api.resolve(['z/y', ['x+x', 'gcd(x,y)'], '3+x'], scope));
    expectSameError('a wrong item', (api) => api.resolve([api.parse('x'), 'y', 7]));
    expectSameError('a reference loop', (api) =>
      api.resolve(api.parse('x+y'), { x: api.parse('x') })
    );
  });

  it('simplifyCore visits the innermost subtree of a chain once', () => {
    interface OperatorLike extends SymbolicNode {
      args: OperatorLike[];
      forEach(callback: (child: unknown, path: string, parent: unknown) => void): void;
    }
    for (const op of ['+', '*']) {
      const visits = (api: InstanceApi): number => {
        const chain = Array.from({ length: 18 }, (_, i) => `x${i}`).join(` ${op} `);
        const node = api.parse(chain) as OperatorLike;
        let inner = node;
        while (inner.args[0].args !== undefined) inner = inner.args[0];
        const original = inner.forEach;
        let calls = 0;
        inner.forEach = function (this: OperatorLike, callback) {
          calls++;
          original.call(this, callback);
        };
        api.simplifyCore(node);
        return calls;
      };
      expect(visits(compatInstance), op).toBe(visits(oracleInstance));
      expect(visits(compatInstance), op).toBe(1);
    }
  });
});

describe('#1790 mathjs documentation examples', () => {
  it('simplify', () => {
    expectParity('doc 1', (api) => api.simplify('2 * 1 * x ^ (2 - 1)'));
    expectParity('doc 2', (api) => api.simplify('2 * 3 * x', { x: 4 }));
    expectParity('doc 3', (api) => api.simplify(api.parse('2 * 1 * x ^ (2 - 1)')));
    expectParity('doc 4', (api) => api.simplify('0.4 * x', {}, { exactFractions: true }));
    expectParity('doc 5', (api) => api.simplify('0.4 * x', {}, { exactFractions: false }));
    expectParity('rules as strings, objects and functions', (api) =>
      api.simplify('2 * 1 * x ^ (2 - 1)', [
        { l: 'n1*n3 + n2*n3', r: '(n1+n2)*n3' },
        'n1*n3 + n2*n3 -> (n1+n2)*n3',
        (node: unknown) => node,
      ])
    );
    expectParity('scope with a node', (api) =>
      String(api.simplify('x+y', { x: 2, y: api.parse('x+x') }))
    );
  });

  it('simplifyCore and simplifyConstant', () => {
    expectParity('simplifyCore', (api) => api.simplifyCore(api.parse('2 * 1 * x ^ (1 - 0)')));
    expectParity('simplifyCore as a rule', (api) =>
      api.simplify('2 * 1 * x ^ (1 - 0)', [api.simplifyCore])
    );
    for (const expr of ['x + 4*3/6', 'z cos(0)']) {
      expectParity(expr, (api) => api.simplifyConstant(api.parse(expr)));
    }
    expectParity('exactFractions false', (api) =>
      api.simplifyConstant(api.parse('(5.2 + 1.08)t'), { exactFractions: false })
    );
  });

  it('derivative', () => {
    expectParity('x^2', (api) => api.derivative('x^2', 'x'));
    expectParity('x^2, simplify false', (api) => api.derivative('x^2', 'x', { simplify: false }));
    expectParity('sin(2x)', (api) => api.derivative('sin(2x)', 'x'));
    expectParity('value', (api) => (api.derivative('2*x', 'x') as SymbolicNode).evaluate());
    expectParity('value at 4', (api) =>
      (api.derivative('x^2', 'x') as SymbolicNode).evaluate({ x: 4 })
    );
    expectParity('nodes', (api) => api.derivative(api.parse('x^2'), api.parse('x')));
  });

  it('resolve, symbolicEqual and leafCount', () => {
    expectParity('resolve a string', (api) => api.resolve('x + y', { x: 1, y: 2 }));
    expectParity('resolve a node', (api) => api.resolve(api.parse('x+y'), { x: 1, y: 2 }));
    expectParity('x*y, y*x', (api) => api.symbolicEqual('x*y', 'y*x'));
    expectParity('non-commutative', (api) =>
      api.symbolicEqual('x*y', 'y*x', { context: { multiply: { commutative: false } } })
    );
    expectParity('x/y', (api) => api.symbolicEqual('x/y', '(y*x^(-1))^(-1)'));
    expectParity('abs(x), x', (api) => api.symbolicEqual('abs(x)', 'x'));
    expectParity('positive context', (api) =>
      api.symbolicEqual('abs(x)', 'x', { context: api.simplify.positiveContext })
    );
    expectParity('leafCount of a string', (api) => api.leafCount('x'));
    expectParity('leafCount of a node', (api) => api.leafCount(api.parse('a*d-b*c')));
    expectParity('leafCount of an index', (api) => api.leafCount('[a,b;c,d][0,1]'));
  });
});

describe('#1790 inputs of the mathjs unit tests', () => {
  // In slices: mathjs needs most of a second for some of these inputs.
  const SLICE = 50;
  for (let start = 0; start < SIMPLIFY_INPUTS.length; start += SLICE) {
    const slice = SIMPLIFY_INPUTS.slice(start, start + SLICE);
    it(`simplify: inputs ${start + 1} to ${start + slice.length} of ${SIMPLIFY_INPUTS.length}`, () => {
      for (const expr of slice) expectParity(expr, (api) => api.simplify(expr));
    });

    it(`simplify without exact fractions: inputs ${start + 1} to ${start + slice.length}`, () => {
      for (const expr of slice) {
        expect(
          outcome(() => compatInstance.simplify(expr, {}, { exactFractions: false })),
          expr
        ).toBe(outcome(() => oracleInstance.simplify(expr, {}, { exactFractions: false })));
      }
    });
  }

  it(`simplifyCore: ${SIMPLIFY_CORE_INPUTS.length} inputs`, () => {
    for (const expr of SIMPLIFY_CORE_INPUTS) {
      expectParity(expr, (api) => api.simplifyCore(expr));
      expectParity(`${expr}, node`, (api) => api.simplifyCore(api.parse(expr)));
    }
    expectParity('non-commutative', (api) =>
      api.simplifyCore('+(5*x*3)', { context: { multiply: { commutative: false } } })
    );
    expectParity('trivial function', (api) =>
      api.simplifyCore('foo(y)', { context: { foo: { trivial: true } } })
    );
  });

  it(`simplifyConstant: ${SIMPLIFY_CONSTANT_INPUTS.length} inputs`, () => {
    const noncommutative = {
      context: { add: { commutative: false }, multiply: { commutative: false } },
    };
    for (const expr of SIMPLIFY_CONSTANT_INPUTS) {
      expectParity(expr, (api) => api.simplifyConstant(api.parse(expr)));
      expectParity(`${expr}, no fractions`, (api) =>
        api.simplifyConstant(api.parse(expr), { exactFractions: false })
      );
      expectParity(`${expr}, limit`, (api) =>
        api.simplifyConstant(api.parse(expr), { fractionsLimit: 999 })
      );
      expectParity(`${expr}, non-commutative`, (api) =>
        api.simplifyConstant(api.parse(expr), noncommutative)
      );
    }
  });

  it(`derivative: ${DERIVATIVE_INPUTS.length} inputs`, () => {
    for (const [expr, variable] of DERIVATIVE_INPUTS) {
      expectParity(`d/d${variable} ${expr}`, (api) => api.derivative(expr, variable));
      expectParity(`d/d${variable} ${expr}, simplify false`, (api) =>
        api.derivative(expr, variable, { simplify: false })
      );
    }
  });

  it('derivative of constructed nodes', () => {
    interface NodeClasses {
      OperatorNode: new (op: string, fn: string, args: unknown[]) => unknown;
      ConstantNode: new (value: unknown) => unknown;
      SymbolNode: new (name: string) => unknown;
    }
    const classes = (api: InstanceApi): NodeClasses =>
      requireMembers<NodeClasses>(api, 'ConstantNode');
    expectParity('a function assignment in a sum', (api) =>
      api.derivative(
        new (classes(api).OperatorNode)('+', 'add', [api.parse('5x'), api.parse('f(x) = x + 2')]),
        'x',
        { simplify: false }
      )
    );
    expectParity('a product of three constants', (api) =>
      api.derivative(
        new (classes(api).OperatorNode)('*', 'multiply', [
          api.parse('3'),
          api.parse('7^4'),
          api.parse('123.124'),
        ]),
        'x',
        { simplify: false }
      )
    );
    expectSameError('an operator with a wrong function', (api) =>
      api.derivative(
        new (classes(api).OperatorNode)('/', 'myDivide', [
          new (classes(api).ConstantNode)(12),
          new (classes(api).ConstantNode)(4),
          new (classes(api).SymbolNode)('x'),
        ]),
        'x'
      )
    );
    for (const expr of ['x << 2', 'max(x)', 'foo(x)', 'gamma(x)', 'subset(x, 1)']) {
      expectSameError(expr, (api) => api.derivative(expr, 'x'));
    }
  });

  it(`resolve: ${RESOLVE_INPUTS.length} inputs`, () => {
    for (const expr of RESOLVE_INPUTS) {
      expectParity(expr, (api) => api.resolve(expr, { x: 1, y: 2 }));
      expectParity(`${expr}, nodes`, (api) =>
        api.resolve(expr, { x: api.parse('y'), y: api.parse('z') })
      );
      expectParity(`${expr}, no scope`, (api) => api.resolve(expr));
      expectParity(`${expr}, null`, (api) => api.resolve(expr, null));
    }
    expectParity('a string value', (api) => api.simplify('size(text)[1]', { text: 'hello world' }));
  });

  it(`symbolicEqual: ${SYMBOLIC_EQUAL_INPUTS.length} pairs`, () => {
    for (const [left, right] of SYMBOLIC_EQUAL_INPUTS) {
      expectParity(`${left} = ${right}`, (api) => api.symbolicEqual(left, right));
      expectParity(`${left} = ${right}, nodes`, (api) =>
        api.symbolicEqual(api.parse(left), api.parse(right))
      );
      expectParity(`${left} = ${right}, positive`, (api) =>
        api.symbolicEqual(left, right, { context: api.simplify.positiveContext })
      );
    }
    expectSameError('one argument', (api) => api.symbolicEqual('x'));
    expectSameError('a number', (api) => api.symbolicEqual(1, 2));
  });

  it(`leafCount: ${LEAF_COUNT_INPUTS.length} inputs`, () => {
    for (const expr of [...LEAF_COUNT_INPUTS, 'x', '2 + 3 * x', 'f(x, y)', '[1, 2; 3, 4]']) {
      expectParity(expr, (api) => api.leafCount(expr));
      expectParity(`${expr}, node`, (api) => api.leafCount(api.parse(expr)));
    }
    expectSameError('a number', (api) => api.leafCount(3));
  });
});

describe('#1790 errors and argument forms', () => {
  it('simplify rejects what mathjs rejects', () => {
    expectSameError('a number', (api) => api.simplify(12));
    expectSameError('a bad rule string', (api) => api.simplify('x', ['not-a-rule']));
    expectSameError('a bad rule type', (api) => api.simplify('x', [12]));
    expectSameError('a syntax error', (api) => api.simplify('x +* 2'));
    expectSameError('a complex result', (api) => api.simplify('sqrt(-4)'));
    expectSameError('no argument', (api) => api.simplify());
  });

  it('simplifyCore, resolve and simplifyConstant reject what mathjs rejects', () => {
    expectSameError('simplifyCore of a number', (api) => api.simplifyCore(12));
    expectSameError('simplifyCore with undefined options', (api) =>
      api.simplifyCore('x+0', undefined)
    );
    expectSameError('resolve of a number', (api) => api.resolve(12));
    expectSameError('resolve with a number scope', (api) => api.resolve('x', 12));
    expectSameError('simplifyConstant of a number', (api) => api.simplifyConstant(5));
    expectSameError('simplifyConstant of a range', (api) =>
      api.simplifyConstant(api.parse('a = 2'))
    );
  });

  it('the named simplifyConstant of mathjs has no conversion from a string', () => {
    // mathjs creates this function before its parser. An instance accepts a string once it has
    // loaded its parser, as the documentation shows.
    const named = outcome(() => oracleNamed.simplifyConstant('2 + 3'));
    expect(named).toContain('THROW TypeError');
    expect(outcome(() => compatNamed.simplifyConstant('2 + 3'))).toBe(named);
    oracleInstance.parse('1');
    const loaded = oracleNamed.create(oracleNamed.all);
    loaded.parse('1');
    expect(outcome(() => compatInstance.simplifyConstant('2 + 3'))).toBe(
      outcome(() => loaded.simplifyConstant('2 + 3'))
    );
  });

  it('the functions have the signatures, the rules and the contexts of mathjs', () => {
    type Typed = { signatures: Record<string, unknown>; name: string };
    for (const surface of SURFACES) {
      for (const name of [
        'simplify',
        'simplifyCore',
        'derivative',
        'resolve',
        'rationalize',
        'symbolicEqual',
        'leafCount',
      ] as const) {
        const expected = requireMembers<Typed>(surface.oracle[name], 'signatures', 'name');
        const actual = requireMembers<Typed>(surface.compat[name], 'signatures', 'name');
        expect(Object.keys(actual.signatures), `${name} [${surface.name}]`).toEqual(
          Object.keys(expected.signatures)
        );
        expect(actual.name).toBe(expected.name);
      }
      const text = (rules: unknown[]): string[] =>
        rules.map((rule) =>
          typeof rule === 'function' ? `function ${rule.name}` : JSON.stringify(rule)
        );
      expect(text(surface.compat.simplify.rules)).toEqual(text(surface.oracle.simplify.rules));
      for (const context of ['defaultContext', 'realContext', 'positiveContext'] as const) {
        expect(surface.compat.simplify[context], context).toEqual(surface.oracle.simplify[context]);
      }
    }
  });

  it('#2550 reads replacement rules on detached calls and keeps instances isolated', () => {
    const run = (api: InstanceApi, other: InstanceApi) => {
      const simplify = api.simplify;
      const original = simplify.rules;
      const replacement: unknown[] = [];
      try {
        simplify.rules = replacement;
        const descriptor = Object.getOwnPropertyDescriptor(simplify, 'rules')!;
        const empty = String(simplify('x + 0'));
        const explicit = String(simplify('x + 0', original));
        replacement.push('foo(n) -> bar(n)');
        return [
          simplify.rules === replacement,
          descriptor.value === replacement,
          descriptor.writable,
          descriptor.configurable,
          descriptor.enumerable,
          empty,
          explicit,
          String(simplify('foo(x)')),
          String(other.simplify('x + 0')),
        ];
      } finally {
        simplify.rules = original;
      }
    };
    const selected = (api: InstanceApi) => {
      const factories = { ...(api.all as Scope) };
      delete factories.createBignumber;
      return api.create(factories);
    };
    for (const surface of [
      ...SURFACES,
      {
        compat: requireMembers<InstanceApi>(compat.default, 'evaluate', 'matrix'),
        oracle: oracleNamed,
      },
      { compat: selected(compatNamed), oracle: selected(oracleNamed) },
    ]) {
      expect(run(surface.compat, compatNamed.create(compatNamed.all))).toEqual(
        run(surface.oracle, oracleNamed.create(oracleNamed.all))
      );
      expect(String(surface.compat.simplify('x + 0'))).toBe(
        String(surface.oracle.simplify('x + 0'))
      );
    }
  });

  it('#2550 leaves an imported simplify override independent of the previous function', () => {
    for (const api of [compatNamed, oracleNamed]) {
      const math = api.create(api.all);
      const previous = math.simplify;
      const original = previous.rules;
      const replacement = Object.assign((text: string) => text, { rules: [] });
      Reflect.apply(math.import, math, [{ simplify: replacement }, { override: true }]);

      expect(math.simplify).toBe(replacement);
      expect(String(math.simplify('x+0'))).toBe('x+0');
      try {
        previous.rules = [];
        expect(String(previous('x+0'))).toBe('x + 0');
      } finally {
        previous.rules = original;
      }
    }
  });

  it('a rule added to simplify.rules is applied', () => {
    const run = (api: InstanceApi): string => {
      const math = api.create(api.all);
      math.simplify.rules.push('foo(n) -> bar(n)');
      return outcome(() => math.simplify('foo(x) + 0'));
    };
    expect(run(compatNamed)).toBe(run(oracleNamed));
  });
});

describe('#1790 what the symbolic functions rely on', () => {
  it('equal treats null and undefined as mathjs does', () => {
    const pairs: Array<[unknown, unknown]> = [
      [1, undefined],
      [undefined, undefined],
      [null, undefined],
      [null, null],
      [null, 0],
      ['a', undefined],
      [undefined, 0],
    ];
    for (const [a, b] of pairs) {
      expectParity(`equal(${String(a)}, ${String(b)})`, (api) => api.equal(a, b));
    }
    // A collection operand takes the element-wise signature, as in mathjs: a type error.
    for (const surface of SURFACES) {
      expect(() => surface.oracle.equal([1, 2], undefined)).toThrow(TypeError);
      expect(() => surface.compat.equal([1, 2], undefined)).toThrow(TypeError);
      expect(() => surface.compat.equal(null, [1, 2])).toThrow(TypeError);
    }
    expectParity('1 == null', (api) =>
      api === oracleNamed || api === compatNamed ? api.equal(1, null) : api.evaluate('1 == null')
    );
  });

  it('log of two Fractions is the Fraction that fraction.js finds', () => {
    const text = (api: InstanceApi, run: (api: InstanceApi) => unknown): string =>
      outcome(() => {
        const value = run(api);
        return `${api.typeOf(value)} ${api.format(value)}`;
      });
    const cases: Array<(api: InstanceApi) => unknown> = [
      (api) => api.log(api.fraction(1, 3), api.fraction(3)),
      (api) => api.log(api.fraction(8), api.fraction(2)),
      (api) => api.log(api.fraction(27, 8), api.fraction(9, 4)),
      (api) => api.log(api.fraction(2), api.fraction(3)),
      (api) => api.log(api.fraction(-8), api.fraction(2)),
    ];
    cases.forEach((run, index) => {
      expect(text(compatInstance, run), `case ${index}`).toBe(text(oracleInstance, run));
    });
    expectParity('simplify folds it', (api) => api.simplify('log(1/3, 3) ^ x'));
  });

  it('a result evaluates with the functions and the number type of its instance', () => {
    const imported = (api: InstanceApi): string =>
      outcome(() => {
        const math = api.create(api.all);
        math.import({ tenfold: (value: number) => value * 10 });
        return [
          (math.simplify('tenfold(2) + x') as SymbolicNode).evaluate({ x: 1 }),
          (math.derivative('tenfold(2) * x', 'x') as SymbolicNode).evaluate({ x: 1 }),
          (math.resolve('tenfold(y) + x', { x: 1 }) as SymbolicNode).evaluate({ y: 2 }),
        ].join(' ');
      });
    expect(imported(compatNamed)).toBe(imported(oracleNamed));

    const decimal = (api: InstanceApi): string =>
      outcome(() => {
        const math = api.create(api.all, { number: 'BigNumber' });
        const scope = { x: math.bignumber(3) };
        return [
          math.simplify('e + x'),
          math.simplify('2 - 5'),
          math.simplify('x / 3 + 1'),
          math.resolve('pi * x', scope),
          math.derivative('x ^ 3', 'x'),
        ]
          .map((node) => {
            const value = (node as SymbolicNode).evaluate(scope);
            return `${String(node)} = ${math.typeOf(value)} ${math.format(value)}`;
          })
          .join(' | ');
      });
    expect(decimal(compatNamed)).toBe(decimal(oracleNamed));
  });

  it('a Fraction instance writes its constants as mathjs does', () => {
    const run = (api: InstanceApi): string =>
      outcome(() => {
        const math = api.create(api.all, { number: 'Fraction' });
        return [
          math.resolve('3 y + x', { x: 3 }),
          math.simplify('1/3 + 1/3'),
          math.simplify('x * 2 + x'),
          math.simplifyCore('x + 0'),
          math.derivative('3 x ^ 2', 'x'),
        ]
          .map(String)
          .join(' | ');
      });
    expect(run(compatNamed)).toBe(run(oracleNamed));
  });
});

/**
 * The two-number fast path of `add` and `subtract` (#2757).
 *
 * The expression-scope wrapper (`scopeFn` of `mathjs-factory-expression.ts`) is the value of
 * `instance.add` once the instance has read `mathWithTransform`. For exactly two numbers it
 * now returns the result of the dispatch entry itself (`BINARY_NUMBER_FAST_PATH`) instead of
 * forwarding the call. Every other call must reach the dispatch entry as before, and every
 * result must equal mathjs 15.3.0 and the dispatch entry (the previous path).
 */
import * as mathjs from 'mathjs';
import { describe, expect, it } from 'vitest';
import { all, create } from '../../../src/index.js';
import {
  BINARY_NUMBER_FAST_PATH,
  binaryNumberFastPathOf,
  registerBinaryNumberFastPath,
} from '../../../src/dispatch/number-fast-path.js';
import {
  asMathjsExpressionScopeValue,
  unwrapMathjsExpressionScopeValue,
} from '../../../src/expression/mathjs-factory-expression.js';

type Fn = (...args: unknown[]) => unknown;
type Instance = Record<string, unknown>;
type Outcome = { ok: true; type: string; text: string } | { ok: false; message: string };

const NAMES = ['add', 'subtract'] as const;
const fnOf = (m: Instance, name: string): Fn => m[name] as Fn;

/** The value of `run`, or its error message, read with the `typeOf` and `format` of `m`. */
function outcome(m: Instance, run: () => unknown): Outcome {
  let value: unknown;
  try {
    value = run();
  } catch (error) {
    return { ok: false, message: (error as Error).message };
  }
  const text =
    typeof value === 'number'
      ? Object.is(value, -0)
        ? '-0'
        : String(value)
      : fnOf(m, 'format')(value);
  return { ok: true, type: fnOf(m, 'typeOf')(value) as string, text: String(text) };
}

const NUMBERS = [
  0,
  -0,
  1,
  -1,
  3,
  0.1,
  0.2,
  NaN,
  Infinity,
  -Infinity,
  Number.MAX_VALUE,
  -Number.MAX_VALUE,
  Number.MIN_VALUE,
  -Number.MIN_VALUE,
  2.2250738585072014e-308,
  1e-300,
  2 ** 53,
  2 ** 53 + 2,
  -1e308,
  123456.789,
];

const CONFIGS: Record<string, unknown>[] = [
  {},
  { number: 'number' },
  { number: 'BigNumber' },
  { number: 'Fraction' },
  { number: 'bigint' },
  { predictable: true },
  { predictable: false },
  { number: 'BigNumber', predictable: true, precision: 20 },
  { relTol: 1e-3, absTol: 1e-3 },
];

const compatInstance = (config?: Record<string, unknown>): Instance =>
  create(all, config) as unknown as Instance;
const mathjsInstance = (config?: Record<string, unknown>): Instance =>
  mathjs.create(mathjs.all, config) as unknown as Instance;

describe('binary number fast path: wiring (#2757)', () => {
  it('the instance function is the scope wrapper of the dispatch entry, which has the fast path', () => {
    const mt = compatInstance();
    for (const name of NAMES) {
      const outer = fnOf(mt, name);
      const entry = unwrapMathjsExpressionScopeValue(outer) as Fn;
      expect(entry).not.toBe(outer);
      expect(binaryNumberFastPathOf(entry)).toBe(BINARY_NUMBER_FAST_PATH[name]);
      // The wrapper is cached: the same entry gives the same wrapper.
      expect(asMathjsExpressionScopeValue(entry)).toBe(outer);
    }
    expect(binaryNumberFastPathOf(fnOf(mt, 'multiply'))).toBeUndefined();
    expect(binaryNumberFastPathOf(fnOf(mt, 'sin'))).toBeUndefined();
  });

  it('the wrapper takes the fast path for exactly two numbers and forwards every other call', () => {
    const calls: string[] = [];
    const { inner } = {
      inner(this: unknown, ...args: unknown[]): unknown {
        calls.push(`inner/${args.length}`);
        return 'inner';
      },
    };
    registerBinaryNumberFastPath(inner, (a, b) => {
      calls.push('op');
      return a * 10 + b;
    });
    const wrapped = asMathjsExpressionScopeValue(inner) as Fn;
    expect(wrapped(1, 2)).toBe(12);
    expect(calls).toEqual(['op']);
    calls.length = 0;
    expect(wrapped(1, '2')).toBe('inner');
    expect(wrapped(1n, 2)).toBe('inner');
    expect(wrapped(1, 2, 3)).toBe('inner');
    expect(wrapped(1, 2, undefined)).toBe('inner');
    expect(wrapped(1)).toBe('inner');
    expect(wrapped()).toBe('inner');
    expect(wrapped(new Number(1), 2)).toBe('inner');
    expect(calls).toEqual([
      'inner/2',
      'inner/2',
      'inner/3',
      'inner/3',
      'inner/1',
      'inner/0',
      'inner/2',
    ]);
    // `new` reaches the wrapped function before any fast path: a method is not a constructor.
    calls.length = 0;
    expect(() => new (wrapped as unknown as new (a: number, b: number) => unknown)(1, 2)).toThrow(
      TypeError
    );
    expect(calls).toEqual([]);
  });

  it('a wrapper of a function without a registered fast path forwards two numbers', () => {
    const calls: number[] = [];
    const { plain } = {
      plain(a: number, b: number): number {
        calls.push(a, b);
        return a - b;
      },
    };
    const wrapped = asMathjsExpressionScopeValue(plain) as Fn;
    expect(wrapped(5, 2)).toBe(3);
    expect(calls).toEqual([5, 2]);
  });
});

describe('binary number fast path: numbers equal mathjs 15.3.0 under every config', () => {
  for (const config of CONFIGS) {
    it(`config ${JSON.stringify(config)}`, () => {
      const mt = compatInstance(config);
      const mj = mathjsInstance(config);
      for (const name of NAMES) {
        const ours = fnOf(mt, name);
        const theirs = fnOf(mj, name);
        const entry = unwrapMathjsExpressionScopeValue(ours) as Fn;
        for (const a of NUMBERS) {
          for (const b of NUMBERS) {
            const got = ours(a, b);
            const where = `${name}(${a}, ${b})`;
            expect(Object.is(got, theirs(a, b)), where).toBe(true);
            expect(Object.is(got, entry(a, b)), where).toBe(true);
          }
        }
      }
    });
  }

  it('pins the IEEE edge cases', () => {
    const mt = compatInstance();
    const add = fnOf(mt, 'add');
    const subtract = fnOf(mt, 'subtract');
    expect(Object.is(add(-0, -0), -0)).toBe(true);
    expect(Object.is(add(-0, 0), 0)).toBe(true);
    expect(Object.is(add(0, -0), 0)).toBe(true);
    expect(Object.is(subtract(-0, 0), -0)).toBe(true);
    expect(Object.is(subtract(0, 0), 0)).toBe(true);
    expect(add(NaN, 1)).toBeNaN();
    expect(add(1, NaN)).toBeNaN();
    expect(add(Infinity, -Infinity)).toBeNaN();
    expect(subtract(Infinity, Infinity)).toBeNaN();
    expect(add(Number.MAX_VALUE, Number.MAX_VALUE)).toBe(Infinity);
    expect(add(Number.MIN_VALUE, Number.MIN_VALUE)).toBe(2 * Number.MIN_VALUE);
    expect(add(0.1, 0.2)).toBe(0.30000000000000004);
    expect(add(0.1, 0.2)).toBe(fnOf(mathjsInstance(), 'add')(0.1, 0.2));
  });

  it('a config change after creation and a second instance do not change a number result', () => {
    const mt = compatInstance();
    const mj = mathjsInstance();
    const other = compatInstance({ number: 'BigNumber' });
    for (const config of [{ number: 'BigNumber' }, { number: 'Fraction' }, { predictable: true }]) {
      fnOf(mt, 'config')(config);
      fnOf(mj, 'config')(config);
      expect(fnOf(mt, 'add')(0.1, 0.2)).toBe(fnOf(mj, 'add')(0.1, 0.2));
      expect(fnOf(mt, 'subtract')(0.1, 0.3)).toBe(fnOf(mj, 'subtract')(0.1, 0.3));
    }
    expect(fnOf(other, 'add')).not.toBe(fnOf(mt, 'add'));
    expect(fnOf(other, 'add')(1, 2)).toBe(3);
    // The config of each instance still reaches the other operand types.
    const big = fnOf(other, 'add')(fnOf(other, 'bignumber')('0.1'), 0.2);
    expect(fnOf(other, 'typeOf')(big)).toBe('BigNumber');
  });
});

describe('binary number fast path: every other call reaches the dispatch entry', () => {
  /** Operand lists that are not two numbers, built with the classes of `m`. */
  const cases = (m: Instance): unknown[][] => {
    const call = (name: string, ...args: unknown[]) => fnOf(m, name)(...args);
    return [
      [call('bignumber', '0.1'), 2],
      [2, call('bignumber', '0.1')],
      [call('fraction', 1, 3), 2],
      [2, call('fraction', 1, 3)],
      [call('complex', 1, 2), 3],
      [3, call('complex', 1, 2)],
      [call('unit', '1 m'), call('unit', '2 cm')],
      [call('unit', '1 m'), 2],
      [true, 2],
      [2, false],
      ['1', 2],
      [2, '3.5'],
      [null, 2],
      [2, undefined],
      [1n, 2],
      [2, 3n],
      [[1, 2], 3],
      [3, [1, 2]],
      [call('matrix', [1, 2]), 3],
      [3, call('matrix', [[1], [2]])],
      [
        call('sparse', [
          [1, 0],
          [0, 2],
        ]),
        1,
      ],
      [1],
      [],
      [1, 2, 3],
      [1, 2, 3, 4],
      [1, 2, undefined],
    ];
  };

  for (const name of NAMES) {
    it(`${name}: the result equals mathjs 15.3.0 and the dispatch entry`, () => {
      const mt = compatInstance();
      const mj = mathjsInstance();
      const ours = fnOf(mt, name);
      const entry = unwrapMathjsExpressionScopeValue(ours) as Fn;
      const theirs = fnOf(mj, name);
      const ourCases = cases(mt);
      const theirCases = cases(mj);
      for (let k = 0; k < ourCases.length; k++) {
        const got = outcome(mt, () => ours(...ourCases[k]));
        const where = `${name} case ${k}`;
        expect(got, where).toEqual(outcome(mt, () => entry(...ourCases[k])));
        expect(got, where).toEqual(outcome(mj, () => theirs(...theirCases[k])));
      }
    });
  }

  it('an object with valueOf is not a number: it takes the typed path, as before', () => {
    const mt = compatInstance();
    const operand = { valueOf: () => 3 };
    for (const name of NAMES) {
      const ours = fnOf(mt, name);
      const entry = unwrapMathjsExpressionScopeValue(ours) as Fn;
      expect(outcome(mt, () => ours(operand, 2))).toEqual(outcome(mt, () => entry(operand, 2)));
      expect(outcome(mt, () => ours(operand, 2)).ok).toBe(false);
    }
  });
});

describe('binary number fast path: the function surface is unchanged', () => {
  it('name, length, own properties, signatures and toTex match the entry and mathjs', () => {
    const mt = compatInstance();
    const mj = mathjsInstance();
    for (const name of NAMES) {
      const ours = fnOf(mt, name) as Fn & Record<string, unknown>;
      const entry = unwrapMathjsExpressionScopeValue(ours) as Fn & Record<string, unknown>;
      const theirs = fnOf(mj, name) as Fn & Record<string, unknown>;
      expect(ours.name).toBe(name);
      expect(ours.length).toBe(entry.length);
      expect(ours.length).toBe(theirs.length);
      expect(Object.getOwnPropertyNames(ours).sort()).toEqual(
        Object.getOwnPropertyNames(theirs).sort()
      );
      expect(Object.keys(ours.signatures as object)).toEqual(
        Object.keys(theirs.signatures as object)
      );
      expect(ours.signatures).toBe(entry.signatures);
      expect(ours.toTex).toBe(theirs.toTex);
      expect((ours.prototype as { constructor: unknown }).constructor).toBe(ours);
      for (const key of ['name', 'length']) {
        expect(Object.getOwnPropertyDescriptor(ours, key), key).toEqual(
          Object.getOwnPropertyDescriptor(entry, key)
        );
      }
    }
  });

  it('this, call, apply, Reflect.apply and new behave as before', () => {
    const mt = compatInstance();
    for (const name of NAMES) {
      const ours = fnOf(mt, name);
      const expected = name === 'add' ? 3 : -1;
      expect(ours.call({ any: 'receiver' }, 1, 2)).toBe(expected);
      expect(ours.apply(undefined, [1, 2])).toBe(expected);
      expect(Reflect.apply(ours, mt, [1, 2])).toBe(expected);
      const detached = ours;
      expect(detached(1, 2)).toBe(expected);
      // The dispatch entry is a method, so `new` throws before and after the fast path.
      expect(() => new (ours as unknown as new (a: number, b: number) => unknown)(1, 2)).toThrow(
        TypeError
      );
    }
  });
});

describe('binary number fast path: the expression language', () => {
  const expressions = [
    '1 + 2',
    'add(1, 2)',
    'add(0.1, 0.2)',
    '0.1 + 0.2',
    'subtract(1, 3)',
    '1 - 3',
    'add(-0, -0)',
    'add(Infinity, -Infinity)',
    'add(1, 2, 3)',
    'add(bignumber(1), 2)',
    'add(1, fraction(1, 3))',
    'add([1, 2], 3)',
    'add(1 m, 2 cm)',
  ];
  for (const config of [{}, { number: 'BigNumber' }, { number: 'Fraction' }]) {
    it(`evaluate equals mathjs 15.3.0 for config ${JSON.stringify(config)}`, () => {
      const mt = compatInstance(config);
      const mj = mathjsInstance(config);
      for (const text of expressions) {
        expect(
          outcome(mt, () => fnOf(mt, 'evaluate')(text)),
          text
        ).toEqual(outcome(mj, () => fnOf(mj, 'evaluate')(text)));
      }
    });
  }

  it('parse, compile, scopes and a function definition use the same add', () => {
    const mt = compatInstance();
    const mj = mathjsInstance();
    const run = (m: Instance) => {
      const compiled = (
        fnOf(m, 'parse')('add(x, y)') as { compile(): { evaluate(scope: unknown): unknown } }
      ).compile();
      const scope = new Map<string, unknown>([['f', undefined]]);
      fnOf(m, 'evaluate')('f(x) = add(x, 1)', scope);
      const f = scope.get('f') as Fn;
      return [
        compiled.evaluate({ x: 0.1, y: 0.2 }),
        compiled.evaluate(
          new Map([
            ['x', -0],
            ['y', -0],
          ])
        ),
        f(2),
        fnOf(m, 'evaluate')('g(a, b) = a + b; g(0.1, 0.2)'),
      ];
    };
    const ours = run(mt);
    const theirs = run(mj);
    expect(ours[0]).toBe(theirs[0]);
    expect(Object.is(ours[1], theirs[1])).toBe(true);
    expect(ours[2]).toBe(3);
    expect(ours[2]).toBe(theirs[2]);
    expect(outcome(mt, () => ours[3])).toEqual(outcome(mj, () => theirs[3]));
  });
});

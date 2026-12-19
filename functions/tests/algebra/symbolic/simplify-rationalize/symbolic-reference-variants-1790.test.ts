import { invokeRuntime } from '../../../helpers/runtime-call.js';
import { describe, it, expect } from 'vitest';
import * as functions from '../../../../src/index.js';
import { derivative, parse, rationalize, simplify } from '../../../../src/index.js';
import { factory_compatBridge } from '../../../../src/factories/internal.js';

// #1790, #1846: what changed in this package, and what did not.
//
// - `derivative` of `acoth` had the wrong sign: d/dx acoth(x) is 1 / (1 - x^2).
// - `rationalize` keeps reading the expressions that the rule engine alone rejects
//   (`-(x+1)^2 + x^2`), and now reads the implicit form (`(2x+1)^6`) with the exact reader too.
// - `simplify` tells two matches apart by text, and writes the text of a node once per call.
// - The bridge has the rule list and the rule engine without the additions of this package, for
//   the compatibility package. The public functions keep those additions.

interface NodeLike {
  forEach(callback: (child: unknown, path: string, parent: unknown) => void): void;
  toJSON(): unknown;
  toString(): string;
  evaluate(scope?: Record<string, unknown>): unknown;
}

type AnyFn = (...args: unknown[]) => unknown;

/** The number of calls of a node method during `run`: a cost that does not read a clock. */
function countCalls(method: 'forEach' | 'toJSON', run: () => void): number {
  const proto = Object.getPrototypeOf(parse('a + b')) as Record<string, AnyFn>;
  const original = proto[method];
  let calls = 0;
  proto[method] = function (this: unknown, ...args: unknown[]) {
    calls++;
    return original.apply(this, args);
  };
  try {
    run();
  } finally {
    proto[method] = original;
  }
  return calls;
}

/** The symbolic functions as the bridge builds them: the rule list and the rule engine alone. */
function ruleListFunctions(): { simplify: AnyFn; rationalize: AnyFn } {
  const factories = factory_compatBridge.compatFactoryExports();
  const scope: Record<string, unknown> = {
    ...(functions as Record<string, unknown>),
    ...factory_compatBridge.constructors,
    typed: factory_compatBridge.createCompatTyped(),
    config: functions.config(),
  };
  // The constant folding of the rule list calls the functions by name, as an expression would.
  scope.mathWithTransform = scope;
  // The rule list compares a rule constant with the value of every node, and a symbol has none.
  const nativeEqual = functions.equal as AnyFn;
  scope.equal = (a: unknown, b: unknown) =>
    a === undefined || b === undefined ? a === b : nativeEqual(a, b);
  const build = <F extends (deps: never) => unknown>(factory: F): AnyFn =>
    invokeRuntime(factory, scope) as AnyFn;
  scope.simplify = build(factories.createRuleListSimplify);
  return {
    simplify: scope.simplify as AnyFn,
    rationalize: build(factories.createRuleEngineRationalize),
  };
}

describe('#1790: derivative of acoth', () => {
  it('is 1 / (1 - x^2)', () => {
    expect(String(derivative('acoth(x)', 'x'))).toBe('1 / (1 - x ^ 2)');
    expect(String(derivative('acoth(x)', 'x', { simplify: false }))).toBe('1 / (1 - x ^ 2)');
  });

  it('agrees with a central difference', () => {
    const slope = derivative('acoth(x)', 'x') as NodeLike;
    const acoth = functions.acoth as (x: number) => number;
    for (const x of [1.5, 2, 3, -2.5]) {
      const h = 1e-6;
      const numeric = (acoth(x + h) - acoth(x - h)) / (2 * h);
      expect(slope.evaluate({ x }) as number).toBeCloseTo(numeric, 6);
    }
    expect(slope.evaluate({ x: 2 })).toBeCloseTo(-1 / 3, 12);
  });

  it('applies the chain rule with the same sign', () => {
    const slope = derivative('acoth(2 x)', 'x') as NodeLike;
    expect(slope.evaluate({ x: 2 })).toBeCloseTo(2 / (1 - 16), 12);
  });
});

describe('#1846: rationalize in this package', () => {
  it('returns the polynomial where the rule engine alone stops', () => {
    expect(String(rationalize('-(x+1)^2 + x^2'))).toBe('-2 * x - 1');
    expect(String(rationalize('-(x+1)^3 + x^3'))).toBe('-3 * x ^ 2 - 3 * x - 1');
    const engine = ruleListFunctions().rationalize;
    expect(() => engine('-(x+1)^2 + x^2')).toThrow('Invalid ^ placing');
    expect(() => engine('-(x+1)^3 + x^3')).toThrow('Invalid ^ placing');
  });

  it('reads the implicit form with the exact reader, at the cost of the explicit form', () => {
    const expected =
      '64 * x ^ 6 + 192 * x ^ 5 + 240 * x ^ 4 + 160 * x ^ 3 + 60 * x ^ 2 + 12 * x + 1';
    let explicit = '';
    let implicit = '';
    const explicitCost = countCalls('toJSON', () => {
      explicit = String(rationalize('(2*x+1)^6'));
    });
    const implicitCost = countCalls('toJSON', () => {
      implicit = String(rationalize('(2x+1)^6'));
    });
    expect(explicit).toBe(expected);
    expect(implicit).toBe(expected);
    // The rule engine serializes about four million nodes for this power. The exact reader
    // serializes a few thousand, and the implicit form must not cost more than the explicit one.
    expect(explicitCost).toBeLessThan(50_000);
    expect(implicitCost).toBeLessThanOrEqual(explicitCost * 2);
  });

  it('reads other implicit products with the exact reader', () => {
    expect(String(rationalize('(3x+2)^5'))).toBe(String(rationalize('(3*x+2)^5')));
    expect(String(rationalize('(2x+1)^3 (x-1)^3'))).toBe(String(rationalize('(2*x+1)^3*(x-1)^3')));
  });
});

describe('#1846: simplify writes the text of a node once per match', () => {
  it('keeps the results of the rule list', () => {
    const { simplify: ruleList } = ruleListFunctions();
    const cases: Array<[string, string]> = [
      ['a*b + a*c', 'a * (b + c)'],
      ['x + x + y', '2 * x + y'],
      ['x * y * x', 'x ^ 2 * y'],
      ['2 x + 3 x + y - y', '5 * x'],
      ['(x + 1) * (x + 1)', '(x + 1) ^ 2'],
      ['n1 * n2 + n2 * n1', '2 * n1 * n2'],
      ['x + x^2', 'x + x ^ 2'],
    ];
    for (const [expr, expected] of cases) {
      expect(String(ruleList(expr)), expr).toBe(expected);
    }
  });

  it('serializes fewer nodes than one text per set would', () => {
    const { rationalize: engine } = ruleListFunctions();
    let text = '';
    const cost = countCalls('toJSON', () => {
      text = String(engine('(2x+1)^4'));
    });
    expect(text).toBe('16 * x ^ 4 + 32 * x ^ 3 + 24 * x ^ 2 + 8 * x + 1');
    // Measured: 23,871 calls. One text per set, as before, took 32,157.
    expect(cost).toBeLessThanOrEqual(26_000);
  });
});

describe('#1790: the public simplify keeps its canonical forms', () => {
  it('differs from the rule list where it factors', () => {
    const { simplify: ruleList } = ruleListFunctions();
    expect(String(simplify('x + x^2'))).toBe('(x) * (x + 1)');
    expect(String(ruleList('x + x^2'))).toBe('x + x ^ 2');
    expect(String(simplify('a + b + c'))).toBe('a + b + c');
    expect(String(ruleList('a + b + c'))).toBe('a + b + c');
  });

  it('agrees with the rule list on custom rules', () => {
    const { simplify: ruleList } = ruleListFunctions();
    const rules = ['n1*n3 + n2*n3 -> (n1+n2)*n3'];
    for (const expr of ['x*y + 2*y', 'a*b + c*b + d']) {
      expect(String(simplify(expr, rules))).toBe(String(ruleList(expr, rules)));
    }
  });
});

import { requireMembers } from '../../helpers/runtime-surface.js';
import * as compat from '@danielsimonjr/mathts-compat';
import * as mathjs from 'mathjs';
import { expect, it } from 'vitest';

const HIDDEN_NAMES = [
  'importFactory',
  'create',
  'createInstanceEvaluator',
  'compileExpr',
  'emit',
  'on',
  'off',
  'once',
  'factory',
  'Parser',
  'AccessorNode',
  'ArrayNode',
  'AssignmentNode',
  'BlockNode',
  'ConditionalNode',
  'ConstantNode',
  'FunctionAssignmentNode',
  'FunctionNode',
  'IndexNode',
  'Node',
  'ObjectNode',
  'OperatorNode',
  'ParenthesisNode',
  'RangeNode',
  'RelationalNode',
  'ResultSet',
  'SymbolNode',
  'Unit',
  'compatBlockResultSet',
] as const;

function outcome(run: () => unknown) {
  try {
    return { value: run() };
  } catch (error) {
    const thrown = error as Error;
    return { name: thrown.name, message: thrown.message };
  }
}

type ExpressionMath = {
  evaluate: (expression: string) => unknown;
  compile: (expression: string) => { evaluate: () => unknown };
  parse: (expression: string) => { evaluate: () => unknown };
  parser: () => {
    evaluate: (expression: string) => unknown;
    set: (name: string, value: unknown) => unknown;
  };
  chain: (value: string) => { done: () => unknown; evaluate: () => { done: () => unknown } };
};

it('hides the 29 compat implementation names like MathJS across expression entry points', () => {
  const actual = compat.create(compat.all);
  const expected = mathjs.create(mathjs.all);
  const entryPoints = (math: ExpressionMath) => [
    (name: string) => math.evaluate(name),
    (name: string) => math.compile(name).evaluate(),
    (name: string) => math.parse(name).evaluate(),
    (name: string) => math.parser().evaluate(name),
    (name: string) => math.chain(name).evaluate().done(),
  ];

  const actualEntries = entryPoints(
    requireMembers<ExpressionMath>(actual, 'evaluate', 'compile', 'parse', 'parser', 'chain')
  );
  const expectedEntries = entryPoints(
    requireMembers<ExpressionMath>(expected, 'evaluate', 'compile', 'parse', 'parser', 'chain')
  );
  for (const name of HIDDEN_NAMES) {
    for (const input of [name, `${name}()`]) {
      for (const [index, entry] of actualEntries.entries()) {
        expect(
          outcome(() => entry(input)),
          input
        ).toEqual(outcome(() => expectedEntries[index](input)));
      }
    }
  }
});

it('preserves explicit caller bindings for names hidden from the default scope', () => {
  const math = compat.create(compat.all);
  for (const name of HIDDEN_NAMES) {
    const scope = { [name]: 7 };
    expect(math.evaluate(name, scope), name).toBe(7);
    expect(math.compile(name).evaluate(scope), name).toBe(7);
    expect(math.parse(name).evaluate(scope), name).toBe(7);
    const parser = math.parser();
    parser.set(name, 7);
    expect(parser.evaluate(name), name).toBe(7);
  }
});

it('keeps chain values literal rather than treating them as expression symbols', () => {
  const actual = compat.create(compat.all);
  const expected = mathjs.create(mathjs.all);
  for (const name of HIDDEN_NAMES) {
    expect(actual.chain(name).done(), name).toBe(expected.chain(name).done());
  }
});

it('resolves the same default expression symbols in both directions', () => {
  const actual = compat.create(compat.all);
  const expected = mathjs.create(mathjs.all);
  const keys = (math: object) =>
    Object.keys(Reflect.get(Reflect.get(math, 'expression'), 'mathWithTransform'));
  const names = new Set([...keys(actual), ...keys(expected), ...Object.keys(actual)]);
  for (const name of names) {
    if (!/^[a-zA-Z_$][\w$]*$/.test(name)) continue;
    expect('value' in outcome(() => actual.evaluate(name)), name).toBe(
      'value' in outcome(() => expected.evaluate(name))
    );
  }
});

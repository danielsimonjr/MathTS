import * as compat from '@danielsimonjr/mathts-compat';
import * as mathjs from 'mathjs';
import { expect, it } from 'vitest';

type Surface =
  | typeof compat
  | typeof mathjs
  | ReturnType<typeof compat.create>
  | ReturnType<typeof mathjs.create>;
const surfaces: [Surface, Surface][] = [
  [compat, mathjs],
  [compat.create(compat.all), mathjs.create(mathjs.all)],
];
const matrixArgs = () => [
  [
    [1, 0],
    [0, 2],
  ],
  'number',
];
const argumentsFor = {
  DenseMatrix: matrixArgs,
  SparseMatrix: matrixArgs,
  ImmutableDenseMatrix: matrixArgs,
  FibonacciHeap: () => [],
  Help: () => [{ name: 'sample', category: 'Test', description: 'Example' }],
  Node: () => [],
  AccessorNode: (s: Surface) => [s.parse('x'), Reflect.construct(s.IndexNode, [[s.parse('1')]])],
  ArrayNode: (s: Surface) => [[s.parse('2'), s.parse('x')]],
  AssignmentNode: (s: Surface) => [s.parse('x'), s.parse('2')],
  BlockNode: (s: Surface) => [[{ node: s.parse('x'), visible: false }]],
  ConditionalNode: (s: Surface) => [s.parse('true'), s.parse('1'), s.parse('2')],
  ConstantNode: () => [2],
  FunctionAssignmentNode: (s: Surface) => ['f', ['x'], s.parse('x')],
  FunctionNode: (s: Surface) => ['sin', [s.parse('1')]],
  IndexNode: (s: Surface) => [[s.parse('1')]],
  ObjectNode: (s: Surface) => [{ x: s.parse('1') }],
  OperatorNode: (s: Surface) => ['+', 'add', [s.parse('x'), s.parse('1')]],
  ParenthesisNode: (s: Surface) => [s.parse('x')],
  RangeNode: (s: Surface) => [s.parse('1'), s.parse('3'), s.parse('2')],
  RelationalNode: (s: Surface) => [['smaller'], [s.parse('x'), s.parse('2')]],
  SymbolNode: () => ['x'],
};

function observe(run: () => unknown) {
  try {
    return run();
  } catch (error) {
    if (!(error instanceof Error)) throw error;
    return { error: error.name, message: error.message };
  }
}

it.each(Object.entries(argumentsFor))(
  '%s exposes the MathJS name, arity, and ordinary-call behavior',
  (name, args) => {
    for (const [actual, expected] of surfaces) {
      const metadata = (s: Surface) => {
        const ctor = Reflect.get(s, name);
        return [ctor.name, ctor.length];
      };
      const call = (s: Surface) => Reflect.apply(Reflect.get(s, name), undefined, args(s));
      expect(metadata(actual)).toEqual(metadata(expected));
      expect(observe(() => call(actual))).toEqual(observe(() => call(expected)));
    }
  }
);

it.each(
  Object.entries(argumentsFor).filter(([name]) => name !== 'FibonacciHeap' && name !== 'Help')
)('%s constructs the MathJS result with new', (name, args) => {
  for (const [actual, expected] of surfaces) {
    const construct = (s: Surface) => {
      const ctor = Reflect.get(s, name);
      const value = Reflect.construct(ctor, args(s));
      return {
        instance: value instanceof ctor,
        type: s.typeOf(value),
        json: JSON.parse(JSON.stringify(value)),
      };
    };
    expect(observe(() => construct(actual))).toEqual(observe(() => construct(expected)));
  }
});

import { factory } from '../factory/factory.js';
import { isFunctionAssignmentNode, isSymbolNode } from '../guards/is.js';
import { compileInlineExpression } from './callbacks/compileInlineExpression.js';
import { createTransformCallback } from './callbacks/transformCallback.js';

interface TypedFunction<T = unknown> {
  (...args: unknown[]): T;
}

interface Node {
  compile(): CompiledExpression;
}

interface CompiledExpression {
  evaluate(scope: unknown): unknown;
}

interface TransformFunction {
  (args: Node[], math: unknown, scope: unknown): unknown;
  rawArgs?: boolean;
}

interface Dependencies {
  map: (...args: unknown[]) => unknown;
  typed: TypedFunction;
}

const name = 'map';
const dependencies = ['typed', 'map'];

export const createMapTransform = /* #__PURE__ */ factory(
  name,
  dependencies,
  ({ typed, map }: Dependencies) => {
    /**
     * Attach a transform function to math.map
     * Adds a property transform containing the transform function.
     *
     * This transform creates a one-based index instead of a zero-based index
     */
    const transformCallback = createTransformCallback({ typed });

    function mapTransform(args: Node[], math: unknown, scope: unknown): unknown {
      if (args.length === 0) {
        return map();
      }

      if (args.length === 1) {
        return map(args[0]);
      }
      const N = args.length - 1;
      let X: unknown[] = args.slice(0, N);
      let callback: unknown = args[N];
      X = X.map((arg) => _compileAndEvaluate(arg as Node, scope));

      if (callback) {
        if (isSymbolNode(callback) || isFunctionAssignmentNode(callback)) {
          // a function pointer, like filter([3, -2, 5], myTestFunction)
          callback = _compileAndEvaluate(callback as unknown as Node, scope);
        } else {
          // an expression like filter([3, -2, 5], x > 0)
          callback = compileInlineExpression(
            callback as Parameters<typeof compileInlineExpression>[0],
            math as Record<string, unknown>,
            scope as Map<string, unknown>
          );
        }
      }
      return map(...X, transformCallback(callback, N));

      function _compileAndEvaluate(arg: Node, scope: unknown): unknown {
        return arg.compile().evaluate(scope);
      }
    }
    mapTransform.rawArgs = true;

    return mapTransform as TransformFunction;
  },
  { isTransformFunction: true }
);

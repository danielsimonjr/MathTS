/**
 * Convert between {@link ScalarNode} trees and wired expression {@link MathNode}s.
 *
 * Operator names, bridge targets, and custom TeX formatters are read directly
 * from the unified scalar operator registry (aligned with `SCALAR_FUNCTION_LOWERING`).
 *
 * @packageDocumentation
 */

import type {
  LoweredScalarFn,
  MathNode,
  ScalarNode,
  ScalarOperator,
  StringOptions,
} from '@danielsimonjr/mathts-expression';
import {
  SCALAR_OPERATORS,
  ScalarBuildError,
  getScalarBinaryOperator,
  getScalarNaryOperator,
  getScalarOperator,
  getScalarOperatorByBridgeFn,
  getScalarUnaryOperator,
  listCustomScalarOperators,
  type ScalarOperatorSpec,
} from '@danielsimonjr/mathts-expression';
import type { SimplifyOptions } from '../../types/index.js';
import {
  isConstantNode,
  isFunctionNode,
  isOperatorNode,
  isParenthesisNode,
  isSymbolNode,
} from '@danielsimonjr/mathts-core/factory-substrate';

export type { MathNode, StringOptions, SimplifyOptions };

const PREFIX = 'scalar bridge: ';

type ConstantCtor = new (value: number) => MathNode;
type SymbolCtor = new (name: string) => MathNode;
type OperatorCtor = new (
  op: string,
  fn: string,
  args: MathNode[],
  implicit?: boolean,
  isPercentage?: boolean
) => MathNode;
type FunctionCtor = new (fn: string, args: MathNode[]) => MathNode;

/** Defines the expression node classes and the simplify function that the scalar bridge needs. */
export interface ScalarNodeBridgeDeps {
  ConstantNode: ConstantCtor;
  SymbolNode: SymbolCtor;
  OperatorNode: OperatorCtor;
  FunctionNode: FunctionCtor;
  simplify: (node: MathNode, ...rest: unknown[]) => MathNode;
}

interface ConstantFields {
  value: unknown;
}

interface SymbolFields {
  name: string;
}

interface OperatorFields {
  op: string;
  fn: string;
  args: MathNode[];
}

interface ParenthesisFields {
  content: MathNode;
}

interface FunctionFields {
  fn: MathNode;
  args: MathNode[];
  name?: string;
}

type TexHandlerFn = (node: MathNode, options?: StringOptions) => string | undefined;

/** LaTeX of one registry entry for already rendered arguments. */
function specTex(spec: ScalarOperatorSpec, argTex: readonly string[]): string {
  return (spec.tex as (...args: readonly string[]) => string)(...argTex);
}

function texHandler(spec: ScalarOperatorSpec): TexHandlerFn {
  return (fnNode, options) => {
    const { args } = fnNode as MathNode & FunctionFields;
    if (args.length !== spec.arity) return undefined;
    return specTex(
      spec,
      args.map((arg) => arg.toTex(options))
    );
  };
}

const REGISTRY_TEX_HANDLERS: Readonly<Record<string, TexHandlerFn>> = /* @__PURE__ */ (() =>
  Object.freeze(
    Object.fromEntries(
      Object.values(SCALAR_OPERATORS)
        .filter((spec) => spec.customTex)
        .map((spec) => [spec.bridge.fn, texHandler(spec)])
    )
  ))();

/** The built-in handlers plus one for each operator registered at run time. */
function texHandlers(): Readonly<Record<string, TexHandlerFn>> {
  const custom = listCustomScalarOperators();
  if (custom.length === 0) return REGISTRY_TEX_HANDLERS;
  const handlers: Record<string, TexHandlerFn> = { ...REGISTRY_TEX_HANDLERS };
  for (const name of custom) {
    const spec = getScalarOperator(name)!;
    handlers[spec.bridge.fn] = texHandler(spec);
  }
  return handlers;
}

function nodeType(node: MathNode): string {
  return (node as { type?: string }).type ?? 'Node';
}

function scalarToNodeImpl(node: ScalarNode, deps: ScalarNodeBridgeDeps): MathNode {
  switch (node.kind) {
    case 'number':
      return new deps.ConstantNode(node.value);
    case 'symbol':
      return new deps.SymbolNode(node.name);
    case 'op': {
      const spec = getScalarBinaryOperator(node.op) ?? getScalarNaryOperator(node.op);
      if (spec === undefined) {
        throw new ScalarBuildError(`${PREFIX}operator '${node.op}' is outside the scalar subset`);
      }
      if (spec.exactArity && node.args.length !== spec.arity) {
        throw new ScalarBuildError(
          `${PREFIX}'${node.op}' needs exactly ${spec.arity} args, got ${node.args.length}`
        );
      }
      const args = node.args.map((child) => scalarToNodeImpl(child, deps));
      if (spec.bridge.nodeType === 'FunctionNode') {
        return new deps.FunctionNode(spec.bridge.fn, args);
      }
      return new deps.OperatorNode(node.op, spec.bridge.fn, args, false);
    }
    case 'call': {
      const spec = getScalarUnaryOperator(node.fn);
      if (spec === undefined) {
        throw new ScalarBuildError(`${PREFIX}function '${node.fn}' is outside the scalar subset`);
      }
      const arg = scalarToNodeImpl(node.arg, deps);
      return new deps.FunctionNode(spec.bridge.fn, [arg]);
    }
    default:
      throw new ScalarBuildError(
        `${PREFIX}unknown scalar kind '${String((node as { kind?: unknown }).kind)}'`
      );
  }
}

/**
 * Left-fold n-ary `-` and `/` into binary spines. `evaluateScalar` already
 * left-folds those operators; `simplify` only rewrites the binary form
 * (parse never emits n-ary subtract/divide). Feeding the n-ary node through
 * unchanged lets binary rules such as `n-n1 -> n+-n1` drop later minuses.
 */
function leftFoldNonAssoc(node: ScalarNode): ScalarNode {
  switch (node.kind) {
    case 'number':
    case 'symbol':
      return node;
    case 'call':
      return { kind: 'call', fn: node.fn, arg: leftFoldNonAssoc(node.arg) };
    case 'op': {
      const args = node.args.map(leftFoldNonAssoc);
      if ((node.op === '-' || node.op === '/') && args.length > 2) {
        let acc = args[0];
        for (let i = 1; i < args.length; i++) {
          acc = { kind: 'op', op: node.op, args: [acc, args[i]] };
        }
        return acc;
      }
      return { kind: 'op', op: node.op, args };
    }
  }
}

/** Finds the operator for a function name of the expression language. */
type OperatorLookup = (name: string) => ScalarOperatorSpec | undefined;

/**
 * Reads a node that is not part of the scalar language (a template call, `p[1]`), or
 * returns `undefined` to leave it to the bridge. `convert` reads a child.
 */
export type ScalarNodeIntercept = (
  node: MathNode,
  convert: (child: MathNode) => ScalarNode
) => ScalarNode | undefined;

function nodeToScalarImpl(
  node: MathNode,
  lookup: OperatorLookup = getScalarOperatorByBridgeFn,
  intercept?: ScalarNodeIntercept
): ScalarNode {
  const own = intercept?.(node, (child) => nodeToScalarImpl(child, lookup, intercept));
  if (own !== undefined) return own;
  if (isParenthesisNode(node)) {
    const { content } = node as typeof node & ParenthesisFields;
    return nodeToScalarImpl(content, lookup, intercept);
  }
  if (isConstantNode(node)) {
    const { value } = node as typeof node & ConstantFields;
    if (typeof value !== 'number') {
      if (typeof value === 'string') {
        throw new ScalarBuildError(`${PREFIX}constant is a string, not a number`);
      }
      throw new ScalarBuildError(
        `${PREFIX}constant value type '${typeof value}' is outside the scalar subset`
      );
    }
    return { kind: 'number', value };
  }
  if (isSymbolNode(node)) {
    const { name } = node as typeof node & SymbolFields;
    return { kind: 'symbol', name };
  }
  if (isFunctionNode(node)) {
    const fnNode = node as typeof node & FunctionFields;
    if (!isSymbolNode(fnNode.fn)) {
      throw new ScalarBuildError(
        `${PREFIX}function callee is not a symbol (node type '${nodeType(fnNode.fn)}')`
      );
    }
    const fnName = (fnNode.fn as typeof fnNode.fn & SymbolFields).name;
    if (fnName === 'unaryMinus') {
      if (fnNode.args.length !== 1) {
        throw new ScalarBuildError(
          `${PREFIX}unaryMinus needs exactly 1 arg, got ${fnNode.args.length}`
        );
      }
      return {
        kind: 'op',
        op: '*',
        args: [{ kind: 'number', value: -1 }, nodeToScalarImpl(fnNode.args[0], lookup, intercept)],
      };
    }
    if (fnName === 'unaryPlus') {
      if (fnNode.args.length !== 1) {
        throw new ScalarBuildError(
          `${PREFIX}unaryPlus needs exactly 1 arg, got ${fnNode.args.length}`
        );
      }
      return nodeToScalarImpl(fnNode.args[0], lookup, intercept);
    }
    const spec = lookup(fnName);
    if (spec !== undefined) {
      if (spec.arity !== 1) {
        if ('exactArity' in spec && spec.exactArity && fnNode.args.length !== spec.arity) {
          throw new ScalarBuildError(
            `${PREFIX}'${spec.name}' needs exactly ${spec.arity} args, got ${fnNode.args.length}`
          );
        }
        return {
          kind: 'op',
          op: spec.name as ScalarOperator,
          args: fnNode.args.map((child) => nodeToScalarImpl(child, lookup, intercept)),
        };
      }
      if (fnNode.args.length !== 1) {
        throw new ScalarBuildError(
          `${PREFIX}function '${fnName}' needs exactly 1 arg, got ${fnNode.args.length}`
        );
      }
      return {
        kind: 'call',
        fn: spec.name as LoweredScalarFn,
        arg: nodeToScalarImpl(fnNode.args[0], lookup, intercept),
      };
    }
    throw new ScalarBuildError(`${PREFIX}function '${fnName}' is outside the scalar subset`);
  }
  if (isOperatorNode(node)) {
    const { fn, op, args } = node as OperatorFields & typeof node;
    const converted = args.map((child) => nodeToScalarImpl(child, lookup, intercept));
    if (fn === 'unaryMinus') {
      if (converted.length !== 1) {
        throw new ScalarBuildError(
          `${PREFIX}unaryMinus needs exactly 1 arg, got ${converted.length}`
        );
      }
      return {
        kind: 'op',
        op: '*',
        args: [{ kind: 'number', value: -1 }, converted[0]],
      };
    }
    if (fn === 'unaryPlus') {
      if (converted.length !== 1) {
        throw new ScalarBuildError(
          `${PREFIX}unaryPlus needs exactly 1 arg, got ${converted.length}`
        );
      }
      return converted[0];
    }
    const spec = lookup(fn);
    // `x > y` and `x % y` are operator nodes for scalar calls (`greater`, `mod`).
    if (spec !== undefined && 'exactArity' in spec && spec.arity === 2) {
      if (spec.exactArity && converted.length !== 2) {
        throw new ScalarBuildError(
          `${PREFIX}'${spec.name}' needs exactly 2 args, got ${converted.length}`
        );
      }
      return { kind: 'op', op: spec.name as ScalarOperator, args: converted };
    }
    throw new ScalarBuildError(`${PREFIX}operator '${op}' is outside the scalar subset`);
  }
  throw new ScalarBuildError(`${PREFIX}node type '${nodeType(node)}' is outside the scalar subset`);
}

/**
 * Converts an expression node to a scalar tree. A function name is a scalar
 * operator name first (`cond`, `round`), then an expression-language name.
 * Internal: used for formula operators.
 */
export function formulaNodeToScalar(node: MathNode, intercept?: ScalarNodeIntercept): ScalarNode {
  return nodeToScalarImpl(
    node,
    (name) => getScalarOperator(name) ?? getScalarOperatorByBridgeFn(name),
    intercept
  );
}

/**
 * Wire {@link scalarToNode}, {@link nodeToScalar}, {@link simplifyScalar}, and
 * {@link scalarToTex} to the expression node classes and `simplify` from the factory graph.
 */
export function createScalarNodeBridge(deps: ScalarNodeBridgeDeps) {
  /**
   * Build an expression {@link MathNode} from a scalar tree.
   *
   * @param node - A well-formed {@link ScalarNode} (use `scalar.from` for transcendental arms).
   * @returns The wired `ConstantNode`, `SymbolNode`, `OperatorNode`, or `FunctionNode`.
   * @throws A {@link ScalarBuildError} when the tree is not a well-formed scalar node.
   *
   * @example
   * ```ts
   * import { scalar, scalarToNode } from '@danielsimonjr/mathts-functions';
   * const n = scalar.op('/', [scalar.symbol('a'), scalar.symbol('b')]);
   * scalarToNode(n).toString(); // 'a / b'
   * ```
   */
  function scalarToNode(node: ScalarNode): MathNode {
    return scalarToNodeImpl(node, deps);
  }

  /**
   * Convert an expression node to the scalar subset.
   *
   * @param node - An expression {@link MathNode}.
   * @returns A {@link ScalarNode} with the same structure (unary minus as `(-1)*x`).
   * @throws A {@link ScalarBuildError} when `node` is outside the scalar subset.
   *
   * @example
   * ```ts
   * import { nodeToScalar, scalarToNode, scalar } from '@danielsimonjr/mathts-functions';
   * nodeToScalar(scalarToNode(scalar.op('+', [scalar.symbol('x'), scalar.number(1)])));
   * ```
   */
  function nodeToScalar(node: MathNode): ScalarNode {
    return nodeToScalarImpl(node);
  }

  /**
   * Symbolically simplify a scalar tree via the wired `simplify` (no string round trip).
   *
   * @param node - Input {@link ScalarNode}.
   * @param options - Optional {@link SimplifyOptions} (passed as the third argument to `simplify`).
   * @returns A simplified {@link ScalarNode}.
   * @throws A {@link ScalarBuildError} when simplification leaves the scalar subset, or when `simplify` throws.
   *
   * @example
   * ```ts
   * import { scalar, simplifyScalar } from '@danielsimonjr/mathts-functions';
   * const a = scalar.symbol('a');
   * const b = scalar.symbol('b');
   * const c = scalar.symbol('c');
   * const t = scalar.op('/', [a, scalar.op('/', [b, c])]);
   * simplifyScalar(t); // multiply(a,c) / b
   * ```
   */
  function simplifyScalar(node: ScalarNode, options?: SimplifyOptions): ScalarNode {
    const mathNode = scalarToNode(leftFoldNonAssoc(node));
    let simplified: MathNode;
    try {
      simplified = (
        options === undefined
          ? deps.simplify(mathNode)
          : deps.simplify(mathNode, new Map(), options)
      ) as MathNode;
    } catch (err) {
      if (err instanceof ScalarBuildError) throw err;
      const message = err instanceof Error ? err.message : String(err);
      throw new ScalarBuildError(`${PREFIX}simplify failed: ${message}`);
    }
    return nodeToScalarImpl(simplified);
  }

  /**
   * LaTeX for a scalar tree via {@link MathNode.toTex}.
   *
   * @param node - {@link ScalarNode} to print.
   * @param options - Optional {@link StringOptions} passed to `toTex`.
   * @returns LaTeX string (same as `scalarToNode(node).toTex(options)`).
   *
   * @example
   * ```ts
   * import { scalar, scalarToTex } from '@danielsimonjr/mathts-functions';
   * scalarToTex(scalar.op('/', [scalar.symbol('x'), scalar.symbol('y')]));
   * // '\\frac{ x}{ y}'
   * ```
   */
  function scalarToTex(node: ScalarNode, options?: StringOptions): string {
    const mathNode = scalarToNode(node);
    const registryHandlers = texHandlers();
    if (options === undefined) {
      return mathNode.toTex({ handler: registryHandlers });
    }
    if (options.handler === undefined) {
      return mathNode.toTex({ ...options, handler: registryHandlers });
    }
    if (typeof options.handler === 'object' && options.handler !== null) {
      return mathNode.toTex({
        ...options,
        handler: { ...registryHandlers, ...options.handler },
      });
    }
    if (typeof options.handler === 'function') {
      const userHandler = options.handler;
      return mathNode.toTex({
        ...options,
        handler(n, opts) {
          const custom = userHandler(n, opts);
          if (custom !== undefined) return custom;
          if (isFunctionNode(n)) {
            const name = (n as { readonly name?: unknown }).name;
            if (
              typeof name === 'string' &&
              Object.prototype.hasOwnProperty.call(registryHandlers, name)
            ) {
              return registryHandlers[name](n, opts);
            }
          }
          return undefined;
        },
      });
    }
    return mathNode.toTex(options);
  }

  return { scalarToNode, nodeToScalar, simplifyScalar, scalarToTex };
}

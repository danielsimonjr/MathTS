/**
 * The named symbolic functions (#1790, #1846): `derivative`, `leafCount`,
 * `rationalize`, `resolve`, `simplify`, `simplifyConstant`, `simplifyCore` and
 * `symbolicEqual`.
 *
 * mathjs builds its named functions from its default instance, so each of
 * these is the member of the default compat instance: the one that
 * `create(all)` holds, with the same text, the same rule list and the same
 * errors. The default instance is created on first use, as for `evaluate` and
 * `parse`; the statics of a function (`simplify.rules`, the contexts, the
 * signatures) are read from that member too.
 *
 * One name per line, in sorted order.
 */
import { arityDescriptor } from './constructors-without-new.js';
import type { MathNode, MathScope } from './expression-types.js';
import * as mathFunctions from '@danielsimonjr/mathts-functions';
import { defaultInstanceMember, defaultInstanceObject } from './named-instance-exports.js';
import { nodesOnlySimplifyConstant } from './symbolic-algebra.js';

function defaultNodesOnlySimplifyConstant(): (...args: unknown[]) => unknown {
  return nodesOnlySimplifyConstant(defaultInstanceObject());
}

/** A function that forwards its calls and its property reads to a default-instance member. */
function defaultMember<F extends object>(name: string, shape: F): F {
  return new Proxy(shape, {
    get: (_target, key) => Reflect.get(defaultInstanceMember(name) as object, key),
    has: (_target, key) => Reflect.has(defaultInstanceMember(name) as object, key),
    ownKeys: () => Reflect.ownKeys(defaultInstanceMember(name) as object),
    getOwnPropertyDescriptor: (_target, key) =>
      Reflect.getOwnPropertyDescriptor(defaultInstanceMember(name) as object, key),
    apply: (_target, receiver, args) =>
      Reflect.apply(defaultInstanceMember(name) as (...args: unknown[]) => unknown, receiver, args),
  });
}

type Expression = MathNode | string;
/** The symbolic derivative is another expression node. */
type Derivative = ((
  expression: Expression,
  variable: Expression,
  options?: { simplify: boolean }
) => MathNode) &
  typeof mathFunctions.derivative;
/** Resolving bindings preserves an individual expression or a list of expressions. */
type Resolve = {
  (expression: Expression, scope?: MathScope): MathNode;
  (expressions: Expression[], scope?: MathScope): MathNode[];
} & typeof mathFunctions.resolve;

const namedDerivative: Derivative = /* #__PURE__ */ defaultMember(
  'derivative',
  mathFunctions.derivative
) as Derivative;
const namedLeafCount: typeof mathFunctions.leafCount = /* #__PURE__ */ defaultMember(
  'leafCount',
  mathFunctions.leafCount
);
const namedRationalize: typeof mathFunctions.rationalize = /* #__PURE__ */ defaultMember(
  'rationalize',
  mathFunctions.rationalize
);
const namedResolve: Resolve = /* #__PURE__ */ defaultMember(
  'resolve',
  mathFunctions.resolve
) as Resolve;
const namedSimplify: typeof mathFunctions.simplify = /* #__PURE__ */ defaultMember(
  'simplify',
  mathFunctions.simplify
);
// mathjs creates its named `simplifyConstant` before its parser, so that function has no
// conversion from a string: a string argument is a type error. The member of an instance
// accepts a string once the instance has loaded its parser.
const namedSimplifyConstant: typeof mathFunctions.simplifyConstant = /* #__PURE__ */ new Proxy<
  typeof mathFunctions.simplifyConstant
>(mathFunctions.simplifyConstant, {
  get: (target, key) =>
    key === 'length'
      ? arityDescriptor(target, key)?.value
      : Reflect.get(defaultNodesOnlySimplifyConstant(), key),
  getOwnPropertyDescriptor: arityDescriptor,
  apply: (_target, receiver, args) =>
    Reflect.apply(defaultNodesOnlySimplifyConstant(), receiver, args),
});
const namedSimplifyCore: typeof mathFunctions.simplifyCore = /* #__PURE__ */ defaultMember(
  'simplifyCore',
  mathFunctions.simplifyCore
);
const namedSymbolicEqual: typeof mathFunctions.symbolicEqual = /* #__PURE__ */ defaultMember(
  'symbolicEqual',
  mathFunctions.symbolicEqual
);

export {
  namedDerivative as derivative,
  namedLeafCount as leafCount,
  namedRationalize as rationalize,
  namedResolve as resolve,
  namedSimplify as simplify,
  namedSimplifyConstant as simplifyConstant,
  namedSimplifyCore as simplifyCore,
  namedSymbolicEqual as symbolicEqual,
};

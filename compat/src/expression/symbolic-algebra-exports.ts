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
import { arityDescriptor } from '../instance/constructors-without-new.js';
import type { CompatDerivative, CompatResolve, CompatSimplify } from '../types/expression-types.js';
import * as mathFunctions from '@danielsimonjr/mathts-functions';
import {
  defaultInstanceMember,
  defaultInstanceObject,
} from '../factories/named-instance-exports.js';
import { nodesOnlySimplifyConstant } from './symbolic-algebra.js';

function namedNodeFolder(): (...args: unknown[]) => unknown {
  return nodesOnlySimplifyConstant(defaultInstanceObject());
}

type SymbolicName =
  | 'derivative'
  | 'leafCount'
  | 'rationalize'
  | 'resolve'
  | 'simplify'
  | 'simplifyCore'
  | 'symbolicEqual';
/** Forward symbolic calls and reads to the default instance, which owns the named rules. */
function defaultMember<K extends SymbolicName>(name: K): (typeof mathFunctions)[K] {
  type F = (typeof mathFunctions)[K];
  const member = () => defaultInstanceMember(name) as F;
  const forward =
    <A extends unknown[], R>(operation: (target: F, ...args: A) => R) =>
    (_target: F, ...args: A) =>
      operation(member(), ...args);
  return new Proxy(mathFunctions[name], {
    get: (_target, key) => member()[key as keyof F],
    has: forward(Reflect.has),
    ownKeys: forward(Reflect.ownKeys),
    getOwnPropertyDescriptor: forward(Reflect.getOwnPropertyDescriptor),
    apply: forward(Reflect.apply),
    ...(name === 'simplify' && {
      set: (target: F, key: PropertyKey, value: unknown, receiver: unknown) =>
        key === 'rules' && receiver === namedSimplify
          ? Reflect.set(member(), key, value)
          : Reflect.set(target, key, value, receiver),
    }),
  });
}

const namedDerivative: CompatDerivative = /* #__PURE__ */ defaultMember(
  'derivative'
) as CompatDerivative;
const namedLeafCount: typeof mathFunctions.leafCount = /* #__PURE__ */ defaultMember('leafCount');
const namedRationalize: typeof mathFunctions.rationalize =
  /* #__PURE__ */ defaultMember('rationalize');
const namedResolve: CompatResolve = /* #__PURE__ */ defaultMember('resolve') as CompatResolve;
const namedSimplify: CompatSimplify = /* #__PURE__ */ defaultMember('simplify') as CompatSimplify;
// mathjs creates its named `simplifyConstant` before its parser, so that function has no
// conversion from a string: a string argument is a type error. The member of an instance
// accepts a string once the instance has loaded its parser.
const namedSimplifyConstant: typeof mathFunctions.simplifyConstant = /* #__PURE__ */ new Proxy<
  typeof mathFunctions.simplifyConstant
>(mathFunctions.simplifyConstant, {
  get: (target, key) =>
    key === 'length' ? arityDescriptor(target, key)?.value : Reflect.get(namedNodeFolder(), key),
  getOwnPropertyDescriptor: arityDescriptor,
  apply: (_target, receiver, args) => Reflect.apply(namedNodeFolder(), receiver, args),
});
const namedSimplifyCore: typeof mathFunctions.simplifyCore =
  /* #__PURE__ */ defaultMember('simplifyCore');
const namedSymbolicEqual: typeof mathFunctions.symbolicEqual =
  /* #__PURE__ */ defaultMember('symbolicEqual');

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

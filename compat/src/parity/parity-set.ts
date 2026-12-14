/**
 * mathjs 15.3.0 set operations wired through activated factories.
 *
 * The public `create(all)` instance spreads `@danielsimonjr/mathts-functions`
 * set exports from `typed/set.ts`, which sort with a JSON-based comparator.
 * mathjs matches mixed scalars (including Complex, Fraction, and BigNumber)
 * using `compareNatural`. These bindings come from the same factory graph as a
 * dependency-selected `create({ set*Dependencies })` instance, and they cover
 * every set operation that orders or compares elements.
 *
 * @packageDocumentation
 */
import type * as mathFunctions from '@danielsimonjr/mathts-functions';
import { arityDescriptor } from '../instance/constructors-without-new.js';
import { withNamedTypedErrors } from '../errors/error-mapping.js';
import { createSelectedCompatInstance } from '../instance/selected-compat-instance.js';
import {
  setCartesianDependencies,
  setDifferenceDependencies,
  setDistinctDependencies,
  setIntersectDependencies,
  setIsSubsetDependencies,
  setMultiplicityDependencies,
  setPowersetDependencies,
  setSizeDependencies,
  setSymDifferenceDependencies,
  setUnionDependencies,
} from '../factories/native-factory-exports.js';

/** Named set operations that use mathjs factory ordering. */
export type MathjsFactorySetOps = Pick<
  typeof mathFunctions,
  | 'setCartesian'
  | 'setDifference'
  | 'setDistinct'
  | 'setIntersect'
  | 'setIsSubset'
  | 'setMultiplicity'
  | 'setPowerset'
  | 'setSize'
  | 'setSymDifference'
  | 'setUnion'
>;

let cached: MathjsFactorySetOps | undefined;

function getFactorySetOps(): MathjsFactorySetOps {
  return (cached ??= createSelectedCompatInstance({
    setCartesianDependencies,
    setDifferenceDependencies,
    setDistinctDependencies,
    setIntersectDependencies,
    setIsSubsetDependencies,
    setMultiplicityDependencies,
    setPowersetDependencies,
    setSizeDependencies,
    setSymDifferenceDependencies,
    setUnionDependencies,
  }) as MathjsFactorySetOps);
}

const lazySetOperations = new WeakSet<Function>();

/** Whether a set function delegates to factories on first use. */
export function isLazySetOperation(value: Function): boolean {
  return lazySetOperations.has(value);
}

/** Defer callable and reflective access to a set function until its first use. */
export function deferSetFunction<T extends (...args: never[]) => unknown>(build: () => T): T {
  let value: T | undefined;
  const resolve = () => (value ??= build());
  const target = function () {
    // The proxy traps calls and construction. This target supplies the prototype.
  } as unknown as T;
  const proxy = new Proxy(target, {
    apply: (_target, receiver, args) => Reflect.apply(resolve(), receiver, args),
    construct: (_target, args, newTarget) => Reflect.construct(resolve(), args, newTarget),
    get(_target, key) {
      if (key === 'prototype') return Reflect.get(target, key);
      if (key === 'length') return 2;
      return Reflect.get(resolve(), key);
    },
    has: (_target, key) => key === 'prototype' || Reflect.has(resolve(), key),
    ownKeys: () => [...new Set([...Reflect.ownKeys(resolve()), 'prototype'])],
    getOwnPropertyDescriptor: (_target, key) => {
      if (key === 'prototype') return Reflect.getOwnPropertyDescriptor(target, key);
      const descriptor = arityDescriptor(resolve(), key);
      return descriptor && { ...descriptor, configurable: true };
    },
  });
  // The expression evaluator checks this identity when it installs scope functions.
  // Answer from the stand-in so installing the scope does not activate the set factories.
  target.prototype.constructor = proxy;
  return proxy;
}

function lazySetOperation<K extends keyof MathjsFactorySetOps>(name: K): MathjsFactorySetOps[K] {
  const proxy = deferSetFunction(() => withNamedTypedErrors(getFactorySetOps()[name]));
  lazySetOperations.add(proxy);
  return proxy;
}

/** Cartesian product of two (multi)sets with mathjs `compareNatural` ordering. */
export const namedSetCartesian: MathjsFactorySetOps['setCartesian'] =
  /* #__PURE__ */ lazySetOperation('setCartesian');

/** Difference of two (multi)sets with mathjs `compareNatural` ordering. */
export const namedSetDifference: MathjsFactorySetOps['setDifference'] =
  /* #__PURE__ */ lazySetOperation('setDifference');

/** Distinct multiset elements with mathjs `compareNatural` ordering. */
export const namedSetDistinct: MathjsFactorySetOps['setDistinct'] =
  /* #__PURE__ */ lazySetOperation('setDistinct');

/** Intersection of two (multi)sets with mathjs `compareNatural` ordering. */
export const namedSetIntersect: MathjsFactorySetOps['setIntersect'] =
  /* #__PURE__ */ lazySetOperation('setIntersect');

/** Subset test using mathjs `compareNatural` equality. */
export const namedSetIsSubset: MathjsFactorySetOps['setIsSubset'] =
  /* #__PURE__ */ lazySetOperation('setIsSubset');

/** Element multiplicity using mathjs `compareNatural` equality. */
export const namedSetMultiplicity: MathjsFactorySetOps['setMultiplicity'] =
  /* #__PURE__ */ lazySetOperation('setMultiplicity');

/** Powerset of a (multi)set with mathjs `compareNatural` ordering. */
export const namedSetPowerset: MathjsFactorySetOps['setPowerset'] =
  /* #__PURE__ */ lazySetOperation('setPowerset');

/** Multiset size, with unique mode ordered by mathjs `compareNatural`. */
export const namedSetSize: MathjsFactorySetOps['setSize'] =
  /* #__PURE__ */ lazySetOperation('setSize');

/** Symmetric difference of two (multi)sets with mathjs `compareNatural` ordering. */
export const namedSetSymDifference: MathjsFactorySetOps['setSymDifference'] =
  /* #__PURE__ */ lazySetOperation('setSymDifference');

/** Union of two (multi)sets with mathjs `compareNatural` ordering. */
export const namedSetUnion: MathjsFactorySetOps['setUnion'] =
  /* #__PURE__ */ lazySetOperation('setUnion');

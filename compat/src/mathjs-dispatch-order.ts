/**
 * The conversion dispatch of typed-function 4.2.1, the version that mathjs 15.3.0 ships
 * (#1788).
 *
 * A typed function of 4.2.1 expands each parameter with the conversions to its types,
 * splits the signatures into one type per parameter, and sorts the list with
 * `compareSignatures`. A call runs the first signature of the sorted list whose tests
 * pass. The comparator is not transitive: two split signatures with the same name and
 * conversions to different types (`Matrix, string, number`, once to `number` and once to
 * `BigNumber`, from `Array | Matrix, number | BigNumber, number`) can end up in either
 * order, and the order is the one that the engine's `Array.prototype.sort` gives for that
 * input. On Node, mathjs `quantileSeq(matrix, 'a', 0)` converts `'a'` to a BigNumber, and
 * `quantileSeq(array, 'a', 0)` converts it to a number.
 *
 * The typed-function of MathTS orders the signatures with another comparator, so the two
 * pick other conversions there. {@link withMathjsDispatchOrder} builds the sorted list
 * of 4.2.1 from the types and conversions of the registry, with the same input order and
 * the same comparator, and sorts it with the engine's own sort, as mathjs does. A call
 * that needs a conversion is converted as 4.2.1 converts it; every call then goes to the
 * typed function of the registry, which keeps its surface, its exact matches and its
 * mismatch errors.
 */

type Fn = (...args: unknown[]) => unknown;

/** A conversion record of a typed-function registry. */
interface ConversionRecord {
  from: string;
  convert: (value: unknown) => unknown;
  index: number;
}

/** A type record of a typed-function registry. */
interface TypeRecord {
  name: string;
  test: (value: unknown) => boolean;
  isAny?: boolean;
  index?: number;
  conversionsTo?: ConversionRecord[];
}

/** The part of a typed-function instance that the emulation reads. */
export interface DispatchRegistry {
  _findType(name: string): TypeRecord;
}

/** One type of a parameter, as typed-function 4.2.1 records it. */
interface ParamType {
  name: string;
  typeIndex: number;
  test: (value: unknown) => boolean;
  isAny: boolean;
  conversion: ConversionRecord | null;
  conversionIndex: number;
}

/** A parameter, as typed-function 4.2.1 records it. */
interface Param {
  types: ParamType[];
  name: string;
  hasAny: boolean;
  /** For a split parameter this is the conversion record (truthy) or null, as in 4.2.1. */
  hasConversion: boolean | ConversionRecord | null;
  restParam: boolean;
}

/** A split signature, as typed-function 4.2.1 records it. */
interface SplitSignature {
  params: Param[];
  name: string;
}

/** Larger than every type index and every conversion index of a registry. */
const NO_INDEX = Number.MAX_SAFE_INTEGER;

function isExactType(type: ParamType): boolean {
  return type.conversion === null;
}

function parseParam(registry: DispatchRegistry, text: string): Param {
  if (text.startsWith('...')) {
    // no function that compat orders this way has a rest parameter
    throw new TypeError(`mathjs dispatch order: rest parameter "${text}" is not supported`);
  }
  const types = text.split('|').map((name): ParamType => {
    const type = registry._findType(name.trim());
    return {
      name: type.name,
      typeIndex: type.index ?? NO_INDEX,
      test: type.test,
      isAny: type.isAny === true,
      conversion: null,
      conversionIndex: -1,
    };
  });
  return {
    types,
    name: types.map((t) => t.name).join('|'),
    hasAny: types.some((t) => t.isAny),
    hasConversion: false,
    restParam: false,
  };
}

/** typed-function 4.2.1 `availableConversions`, including its handling of the first type. */
function availableConversions(registry: DispatchRegistry, typeNames: string[]): ConversionRecord[] {
  if (typeNames.length === 0) return [];
  const types = typeNames.map((name) => registry._findType(name));
  if (typeNames.length > 1) {
    types.sort((t1, t2) => (t1.index ?? NO_INDEX) - (t2.index ?? NO_INDEX));
  }
  const first = types[0]?.conversionsTo ?? [];
  if (typeNames.length === 1) return first;
  const matches = first.concat([]);
  // As in 4.2.1, the from-types of the first type are not recorded as known, so a
  // later type can add a second conversion from the same type.
  const knownTypes = new Set(typeNames);
  for (let i = 1; i < types.length; ++i) {
    for (const match of types[i]?.conversionsTo ?? []) {
      if (!knownTypes.has(match.from)) {
        matches.push(match);
        knownTypes.add(match.from);
      }
    }
  }
  return matches;
}

function expandParam(registry: DispatchRegistry, param: Param): Param {
  const matching = availableConversions(
    registry,
    param.types.map((t) => t.name)
  );
  let hasAny = param.hasAny;
  let name = param.name;
  const convertible = matching.map((conversion): ParamType => {
    const type = registry._findType(conversion.from);
    hasAny = type.isAny === true || hasAny;
    name += '|' + conversion.from;
    return {
      name: conversion.from,
      typeIndex: type.index ?? NO_INDEX,
      test: type.test,
      isAny: type.isAny === true,
      conversion,
      conversionIndex: conversion.index,
    };
  });
  return {
    types: param.types.concat(convertible),
    name,
    hasAny,
    hasConversion: convertible.length > 0,
    restParam: false,
  };
}

function splitParams(params: Param[]): Param[][] {
  const split = (index: number, soFar: Param[]): Param[][] => {
    const param = params[index];
    if (param === undefined) return [soFar];
    return param.types.flatMap((type) =>
      split(index + 1, [
        ...soFar,
        {
          types: [type],
          name: type.name,
          hasAny: type.isAny,
          hasConversion: type.conversion,
          restParam: false,
        },
      ])
    );
  };
  return split(0, []);
}

function lowestTypeIndex(param: Param): number {
  let min = NO_INDEX;
  for (const type of param.types) {
    if (isExactType(type)) min = Math.min(min, type.typeIndex);
  }
  return min;
}

function lowestConversionIndex(param: Param): number {
  let min = NO_INDEX;
  for (const type of param.types) {
    if (!isExactType(type)) min = Math.min(min, type.conversionIndex);
  }
  return min;
}

/** typed-function 4.2.1 `compareParams` (rest parameters do not occur here). */
function compareParams(param1: Param, param2: Param): number {
  if (param1.hasAny) {
    if (!param2.hasAny) return 1;
  } else if (param2.hasAny) {
    return -1;
  }
  if (param1.hasConversion) {
    if (!param2.hasConversion) return 1;
  } else if (param2.hasConversion) {
    return -1;
  }
  const typeDiff = lowestTypeIndex(param1) - lowestTypeIndex(param2);
  if (typeDiff < 0) return -1;
  if (typeDiff > 0) return 1;
  const convDiff = lowestConversionIndex(param1) - lowestConversionIndex(param2);
  if (convDiff < 0) return -1;
  if (convDiff > 0) return 1;
  return 0;
}

/** typed-function 4.2.1 `compareSignatures` for signatures without a rest parameter. */
function compareSignatures(signature1: SplitSignature, signature2: SplitSignature): number {
  const pars1 = signature1.params;
  const pars2 = signature2.params;
  let any1 = 0;
  let conv1 = 0;
  for (const par of pars1) {
    if (par.hasAny) ++any1;
    if (par.hasConversion) ++conv1;
  }
  let any2 = 0;
  let conv2 = 0;
  for (const par of pars2) {
    if (par.hasAny) ++any2;
    if (par.hasConversion) ++conv2;
  }
  if (any1 !== any2) return any1 - any2;
  if (conv1 !== conv2) return conv1 - conv2;
  const lengthCriterion = pars1.length - pars2.length;
  if (lengthCriterion !== 0) return lengthCriterion;
  const comparisons: number[] = [];
  let tc = 0;
  for (let i = 0; i < pars1.length; ++i) {
    const p1 = pars1[i];
    const p2 = pars2[i];
    if (p1 === undefined || p2 === undefined) continue;
    const comparison = compareParams(p1, p2);
    comparisons.push(comparison);
    tc += comparison;
  }
  if (tc !== 0) return tc;
  for (const c of comparisons) {
    if (c !== 0) return c;
  }
  return 0;
}

/**
 * The split signatures of `signatures` in the dispatch order of typed-function 4.2.1,
 * with the first of each name kept (as 4.2.1 removes duplicates after the sort).
 * Exported for the test that compares it with the order of the real mathjs function.
 */
export function mathjsSignatureOrder(
  registry: DispatchRegistry,
  signatures: readonly string[]
): SplitSignature[] {
  const preliminary: SplitSignature[] = [];
  for (const signature of signatures) {
    const text = signature.trim();
    const params = text === '' ? [] : text.split(',').map((p) => parseParam(registry, p.trim()));
    for (const sp of splitParams(params.map((p) => expandParam(registry, p)))) {
      preliminary.push({ params: sp, name: sp.map((p) => p.name).join(',') });
    }
  }
  preliminary.sort(compareSignatures);
  const seen = new Set<string>();
  return preliminary.filter((s) => {
    if (seen.has(s.name)) return false;
    seen.add(s.name);
    return true;
  });
}

/**
 * A typed function of `typed` whose conversions follow typed-function 4.2.1.
 *
 * @param typed - The typed-function instance of the kernel.
 * @param name - The function name.
 * @param signatures - The signatures, as for `typed(name, signatures)`.
 * @returns The typed function of the registry, wrapped: a call that 4.2.1 converts has
 *   its arguments converted first, so the typed function then matches them exactly.
 */
export function withMathjsDispatchOrder(
  typed: ((name: string, signatures: Record<string, (...args: never[]) => unknown>) => Fn) &
    DispatchRegistry,
  name: string,
  signatures: Record<string, (...args: never[]) => unknown>
): Fn {
  const base = typed(name, signatures);
  let order: SplitSignature[] | undefined;
  const call: Fn = (...args) => {
    order ??= mathjsSignatureOrder(typed, Object.keys(signatures));
    const match = order.find(
      (s) => s.params.length === args.length && s.params.every((p, i) => p.types[0]?.test(args[i]))
    );
    if (match === undefined || !match.params.some((p) => p.hasConversion)) return base(...args);
    const converted = args.map((arg, i) => {
      const conversion = match.params[i]?.types[0]?.conversion;
      return conversion ? conversion.convert(arg) : arg;
    });
    return base(...converted);
  };
  // the surface of the typed function (`signatures`, ...) stays readable on the wrapper
  for (const key of Reflect.ownKeys(base)) {
    if (key === 'prototype' || key === 'length' || key === 'name') continue;
    const descriptor = Object.getOwnPropertyDescriptor(base, key);
    if (descriptor !== undefined) {
      Object.defineProperty(call, key, { ...descriptor, configurable: true });
    }
  }
  Object.defineProperty(call, 'name', { value: name, configurable: true });
  Object.defineProperty(call, 'length', { value: base.length, configurable: true });
  return call;
}

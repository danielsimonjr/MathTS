/**
 * The dispatch errors of mathjs 15.3.0 (#1787).
 *
 * mathjs builds its functions with typed-function 4.2.1. When no signature of a
 * function accepts the arguments, that library throws a `TypeError` whose message
 * and `data` list the expected types in the order of its sorted signature list,
 * and the actual types in the order in which mathjs registers its types. The
 * dispatcher of MathTS sorts signatures differently, so its list has another
 * order. This module rebuilds the error the way typed-function 4.2.1 does: it
 * sorts the signatures with the comparison of that library, with the type and
 * conversion order of mathjs, and then runs its error analysis.
 */

/** The types of mathjs 15.3.0, in registration order (`any` has index 0). */
export const COMPAT_TYPE_ORDER: readonly string[] = [
  'number',
  'Complex',
  'BigNumber',
  'bigint',
  'Fraction',
  'Unit',
  'identifier',
  'string',
  'Chain',
  'Array',
  'Matrix',
  'DenseMatrix',
  'SparseMatrix',
  'Range',
  'Index',
  'boolean',
  'ResultSet',
  'Help',
  'function',
  'Date',
  'RegExp',
  'null',
  'undefined',
  'AccessorNode',
  'ArrayNode',
  'AssignmentNode',
  'BlockNode',
  'ConditionalNode',
  'ConstantNode',
  'FunctionNode',
  'FunctionAssignmentNode',
  'IndexNode',
  'Node',
  'ObjectNode',
  'OperatorNode',
  'ParenthesisNode',
  'RangeNode',
  'RelationalNode',
  'SymbolNode',
  'Map',
  'Object',
];

/** The conversions of mathjs 15.3.0 as `from>to`, in registration order. */
const COMPAT_CONVERSION_ORDER: readonly string[] = [
  'number>BigNumber',
  'number>Complex',
  'BigNumber>Complex',
  'bigint>number',
  'bigint>BigNumber',
  'bigint>Fraction',
  'Fraction>BigNumber',
  'Fraction>Complex',
  'number>Fraction',
  'string>number',
  'string>BigNumber',
  'string>bigint',
  'string>Fraction',
  'string>Complex',
  'boolean>number',
  'boolean>BigNumber',
  'boolean>bigint',
  'boolean>Fraction',
  'boolean>string',
  'Array>Matrix',
  'Matrix>Array',
];

const TYPE_INDEX: ReadonlyMap<string, number> = new Map(
  COMPAT_TYPE_ORDER.map((name, index) => [name, index])
);
const CONVERSION_INDEX: ReadonlyMap<string, number> = new Map(
  COMPAT_CONVERSION_ORDER.map((name, index) => [name, index])
);

/**
 * mathjs registers an `identifier` type whose test applies this expression to the
 * string form of any value (its `isString &&` guard names the function and does
 * not call it). So `'abc'`, `null`, `undefined`, `true` and `NaN` are identifiers.
 */
const COMPAT_IDENTIFIER = /^\p{L}[\p{L}\d]*$/u;

/**
 * Whether mathjs 15.3.0 lists `identifier` among the types of a value.
 *
 * @param value - Any value.
 * @returns True when the string form of `value` is a mathjs identifier.
 */
export function isCompatIdentifierValue(value: unknown): boolean {
  if (typeof value === 'symbol') return false;
  try {
    return COMPAT_IDENTIFIER.test(String(value));
  } catch {
    return false;
  }
}

/** Whether a value is a compat `Chain`, a type that mathjs registers and MathTS does not. */
function isChainValue(value: unknown): boolean {
  return typeof value === 'object' && value !== null && Reflect.get(value, 'isChain') === true;
}

/** One type of a parameter, as the dispatcher records it. */
interface DispatchType {
  name: string;
  test: (value: unknown) => boolean;
  isAny?: boolean;
  conversion?: { from: string; to: string } | null;
}

/** One parameter of a signature, as the dispatcher records it. */
interface DispatchParam {
  types: DispatchType[];
  hasAny: boolean;
  hasConversion: boolean;
  restParam: boolean;
}

/** One signature of a typed function, as the dispatcher records it. */
export interface DispatchSignature {
  params: DispatchParam[];
}

/** The data that typed-function 4.2.1 attaches to a dispatch error. */
export interface CompatTypedErrorData {
  category: 'wrongType' | 'tooFewArgs' | 'tooManyArgs' | 'mismatch';
  fn?: string;
  index?: number;
  actual?: string[];
  expected?: string[];
  expectedLength?: number;
}

function isExact(type: DispatchType): boolean {
  return type.conversion === null || type.conversion === undefined;
}

function typeIndexOf(type: DispatchType): number {
  return TYPE_INDEX.get(type.name) ?? COMPAT_TYPE_ORDER.length;
}

function conversionIndexOf(type: DispatchType): number {
  if (isExact(type) || !type.conversion) return -1;
  return (
    CONVERSION_INDEX.get(`${type.conversion.from}>${type.conversion.to}`) ??
    COMPAT_CONVERSION_ORDER.length
  );
}

/** A parameter as typed-function 4.2.1 records it, over the type record `T` of the caller. */
interface OrderedParam<T> {
  types: readonly T[];
  hasAny: boolean;
  hasConversion: unknown;
  restParam: boolean;
}

function hasRestParam(params: readonly OrderedParam<unknown>[]): boolean {
  const last = params[params.length - 1];
  return last !== undefined && last.restParam;
}

/**
 * `compareSignatures` (with its `compareParams`) of typed-function 4.2.1, shared by the error
 * emulation here and the conversion order of `dispatch-order.ts`. `exact`, `typeIndex`
 * and `conversionIndex` read the caller's type records; `none` is the index of a parameter with
 * no type of the kind (larger than every real index).
 */
export function signatureComparator<T, P extends OrderedParam<T>>(
  exact: (type: T) => boolean,
  typeIndex: (type: T) => number,
  conversionIndex: (type: T) => number,
  none: number
): (first: { params: P[] }, second: { params: P[] }) => number {
  const lowest = (param: P, wantExact: boolean, index: (type: T) => number): number => {
    let min = none;
    for (const type of param.types) if (exact(type) === wantExact) min = Math.min(min, index(type));
    return min;
  };
  const flag = (a: unknown, b: unknown): number => (a ? (b ? 0 : 1) : b ? -1 : 0);
  const order = (a: number, b: number): number => (a < b ? -1 : a > b ? 1 : 0);
  const compareParams = (a: P, b: P): number =>
    flag(a.hasAny, b.hasAny) ||
    flag(a.restParam, b.restParam) ||
    flag(a.hasConversion, b.hasConversion) ||
    order(lowest(a, true, typeIndex), lowest(b, true, typeIndex)) ||
    order(lowest(a, false, conversionIndex), lowest(b, false, conversionIndex));
  return (first, second) => {
    const pars1 = first.params;
    const pars2 = second.params;
    const last1 = pars1[pars1.length - 1];
    const last2 = pars2[pars2.length - 1];
    const rest1 = hasRestParam(pars1);
    const rest2 = hasRestParam(pars2);
    if (rest1 && last1.hasAny) {
      if (!rest2 || !last2.hasAny) return 1;
    } else if (rest2 && last2.hasAny) {
      return -1;
    }
    let any1 = 0;
    let conv1 = 0;
    for (const param of pars1) {
      if (param.hasAny) ++any1;
      if (param.hasConversion) ++conv1;
    }
    let any2 = 0;
    let conv2 = 0;
    for (const param of pars2) {
      if (param.hasAny) ++any2;
      if (param.hasConversion) ++conv2;
    }
    if (any1 !== any2) return any1 - any2;
    if (rest1 && last1.hasConversion) {
      if (!rest2 || !last2.hasConversion) return 1;
    } else if (rest2 && last2.hasConversion) {
      return -1;
    }
    if (conv1 !== conv2) return conv1 - conv2;
    if (rest1) {
      if (!rest2) return 1;
    } else if (rest2) {
      return -1;
    }
    const lengthCriterion = (pars1.length - pars2.length) * (rest1 ? -1 : 1);
    if (lengthCriterion !== 0) return lengthCriterion;
    const comparisons: number[] = [];
    let total = 0;
    for (let i = 0; i < pars1.length; ++i) {
      const comparison = compareParams(pars1[i], pars2[i]);
      comparisons.push(comparison);
      total += comparison;
    }
    if (total !== 0) return total;
    for (const comparison of comparisons) {
      if (comparison !== 0) return comparison;
    }
    return 0;
  };
}

const compareSignatures = signatureComparator<DispatchType, DispatchParam>(
  isExact,
  typeIndexOf,
  conversionIndexOf,
  COMPAT_TYPE_ORDER.length + COMPAT_CONVERSION_ORDER.length + 1
);

function paramAt(params: DispatchParam[], index: number): DispatchParam | null {
  if (index < params.length) return params[index];
  return hasRestParam(params) ? params[params.length - 1] : null;
}

function paramAccepts(param: DispatchParam | null, value: unknown): boolean {
  if (!param || param.types.length === 0) return true;
  for (const type of param.types) {
    if (testType(type.name, type.test, value)) return true;
  }
  return false;
}

function testType(name: string, test: (value: unknown) => boolean, value: unknown): boolean {
  return name === 'identifier' ? isCompatIdentifierValue(value) : test(value);
}

function mergeExpected(signatures: DispatchSignature[], index: number): string[] {
  const names = new Set<string>();
  for (const signature of signatures) {
    const param = paramAt(signature.params, index);
    if (!param) continue;
    for (const type of param.types) names.add(type.name);
  }
  return names.has('any') ? ['any'] : Array.from(names);
}

/** The signature lists already sorted, keyed by the list that the dispatcher holds. */
const sortedSignatures = new WeakMap<object, DispatchSignature[]>();

function compatOrder(signatures: DispatchSignature[]): DispatchSignature[] {
  let sorted = sortedSignatures.get(signatures);
  if (!sorted) {
    sorted = signatures.slice().sort(compareSignatures);
    sortedSignatures.set(signatures, sorted);
  }
  return sorted;
}

/** The test of every type of a registry, by name. */
export type TypeTests = ReadonlyMap<string, (value: unknown) => boolean>;

// MathJS uses RegExp.test to classify symbols in its mismatch diagnostics.
function checkIdentifierDiagnostic(value: unknown): void {
  if (typeof value === 'symbol') {
    Reflect.apply(COMPAT_IDENTIFIER.test, COMPAT_IDENTIFIER, [value]);
  }
}

/**
 * The names of the mathjs types that match a value, in registration order
 * (`findTypeNames` of typed-function 4.2.1).
 *
 * @param value - Any value.
 * @param tests - The type tests of the registry.
 * @returns The matching names, or `['any']` when no type matches.
 */
export function compatTypeNames(value: unknown, tests: TypeTests): string[] {
  const names: string[] = [];
  for (const name of COMPAT_TYPE_ORDER) {
    const test = tests.get(name);
    if (!test) continue;
    if (name === 'identifier') checkIdentifierDiagnostic(value);
    if (testType(name, test, value)) names.push(name);
  }
  return names.length > 0 ? names : ['any'];
}

/**
 * The error that typed-function 4.2.1 creates when no signature of a function
 * accepts the arguments (`createError` of that library).
 *
 * @param name - The name of the typed function.
 * @param args - The arguments of the call.
 * @param signatures - The signatures of the function, as the dispatcher holds them.
 * @param tests - The type tests of the registry.
 * @returns The `TypeError`, with the `data` property of typed-function.
 */
export function createCompatTypedError(
  name: string,
  args: ArrayLike<unknown>,
  signatures: DispatchSignature[],
  tests: TypeTests,
  callerActual?: Pick<CompatTypedErrorData, 'index' | 'actual'>
): TypeError & { data: CompatTypedErrorData } {
  const fn = name || 'unnamed';
  const withData = (message: string, data: CompatTypedErrorData) =>
    Object.assign(new TypeError(message), { data });

  let matching = compatOrder(signatures);
  let index: number;
  for (index = 0; index < args.length; index++) {
    const next: DispatchSignature[] = [];
    for (const signature of matching) {
      const inRange = index < signature.params.length || hasRestParam(signature.params);
      if (inRange && paramAccepts(paramAt(signature.params, index), args[index])) {
        next.push(signature);
      }
    }
    if (next.length === 0) {
      const expected = expectedTypeOrder(fn, index, mergeExpected(matching, index));
      if (expected.length > 0) {
        // A caller may register additional types. Its dispatcher records all
        // matching names, including types absent from the default MathJS table.
        const actual =
          callerActual?.index === index &&
          callerActual.actual?.some((type) => !TYPE_INDEX.has(type))
            ? callerActual.actual
            : compatTypeNames(args[index], tests);
        return withData(
          `Unexpected type of argument in function ${fn} (expected: ${expected.join(' or ')}, actual: ${actual.join(' | ')}, index: ${index})`,
          { category: 'wrongType', fn, index, actual, expected }
        );
      }
    } else {
      matching = next;
    }
  }

  const lengths = matching.map((signature) =>
    hasRestParam(signature.params) ? Infinity : signature.params.length
  );
  if (args.length < Math.min(...lengths)) {
    const expected = expectedTypeOrder(fn, index, mergeExpected(matching, index));
    return withData(
      `Too few arguments in function ${fn} (expected: ${expected.join(' or ')}, index: ${args.length})`,
      { category: 'tooFewArgs', fn, index: args.length, expected }
    );
  }

  const maxLength = Math.max(...lengths);
  if (args.length > maxLength) {
    return withData(
      `Too many arguments in function ${fn} (expected: ${maxLength}, actual: ${args.length})`,
      { category: 'tooManyArgs', fn, index: args.length, expectedLength: maxLength }
    );
  }

  const actual: string[] = [];
  for (let i = 0; i < args.length; ++i) actual.push(compatTypeNames(args[i], tests).join('|'));
  return withData(
    `Arguments of type "${actual.join(', ')}" do not match any of the defined signatures of function ${fn}.`,
    { category: 'mismatch', actual }
  );
}

/** The part of a typed registry that the error handler uses. */
export interface TypedRegistryLike {
  onMismatch: (name: string, args: ArrayLike<unknown>, signatures: DispatchSignature[]) => unknown;
  _findType(name: string): { test: (value: unknown) => boolean };
}

/** Read the registered MathJS type predicates without changing the supplied dispatcher. */
export function compatRegistryTests(typed: Pick<TypedRegistryLike, '_findType'>): TypeTests {
  const tests = new Map<string, (value: unknown) => boolean>();
  for (const name of COMPAT_TYPE_ORDER) {
    try {
      tests.set(name, typed._findType(name).test);
    } catch {
      // The registry does not have this type; no value has it.
    }
  }
  return tests;
}

/**
 * Make a typed registry throw the dispatch errors of mathjs 15.3.0. Every typed
 * function of the registry reads the handler at the moment of the failed call.
 *
 * @param typed - The registry to change.
 */
export function installCompatTypedErrors(typed: TypedRegistryLike): void {
  const tests = compatRegistryTests(typed);
  const isArray = tests.get('Array');
  const isMatrix = tests.get('Matrix');
  typed.onMismatch = (name, args, signatures) => {
    const error = createCompatTypedError(name, args, signatures, tests);
    // mathjs replaces the message when the one argument of a call is a collection.
    const category = error.data.category;
    if (
      (category === 'wrongType' || category === 'mismatch') &&
      args.length === 1 &&
      (isArray?.(args[0]) === true || isMatrix?.(args[0]) === true) &&
      signatures.length > 0
    ) {
      throw Object.assign(new TypeError(matrixHintMessage(name)), { data: error.data });
    }
    throw error;
  };
}

/** The MathJS diagnostic for an unsupported unary collection call. */
export function matrixHintMessage(name: string): string {
  return `Function '${name}' doesn't apply to matrices. To call it elementwise on a matrix 'M', try 'map(M, ${name})'.`;
}

interface FactoryTypedRegistry extends TypedRegistryLike {
  _findType(name: string): {
    test: (value: unknown) => boolean;
    conversionsTo?: { from: string }[];
  };
  removeConversion(conversion: { from: string }): void;
}

/** Configure the native factory dispatcher for MathJS conversions and diagnostics. */
export function installCompatFactoryTypedErrors(typed: unknown): void {
  const registry = typed as FactoryTypedRegistry;
  // The native Fraction-to-number conversion is absent from MathJS's factory registry.
  const conversion = registry
    ._findType('number')
    .conversionsTo?.find(({ from }) => from === 'Fraction');
  if (conversion) registry.removeConversion(conversion);
  installCompatTypedErrors(registry);
}

/** The dispatch data that a typed function of the native dispatcher carries. */
interface TypedFunctionLike {
  _typedFunctionData?: { signatures?: DispatchSignature[] };
}

function signaturesOf(fn: unknown): DispatchSignature[] | undefined {
  if (typeof fn !== 'function') return undefined;
  const signatures = (fn as TypedFunctionLike)._typedFunctionData?.signatures;
  return Array.isArray(signatures) ? signatures : undefined;
}

/** What the typed-error boundary knows of the function beyond the function itself. */
export interface TypedErrorBoundaryOptions {
  /** The public name of the function. */
  name?: string;
  /** The function of a name built from the mathjs factory (its signature table). */
  compatTable?: (name: string) => unknown;
}

/** The signatures of the mathjs-factory function `name`; none when it cannot be built. */
function signaturesOfTable(
  table: ((name: string) => unknown) | undefined,
  name: string
): DispatchSignature[] | undefined {
  if (!table) return undefined;
  try {
    return signaturesOf(table(name));
  } catch {
    return undefined;
  }
}

/**
 * The `expected` list of typed-function 4.2.1 for a failure at `index`: the types
 * that the signatures still matching the earlier arguments accept there, in the
 * order of the mathjs signature sort.
 */
function compatExpected(
  signatures: DispatchSignature[],
  args: ArrayLike<unknown>,
  index: number
): string[] {
  let matching = signatures;
  for (let i = 0; i < index && i < args.length; i++) {
    const next: DispatchSignature[] = [];
    for (const signature of matching) {
      const inRange = i < signature.params.length || hasRestParam(signature.params);
      if (inRange && paramAccepts(paramAt(signature.params, i), args[i])) next.push(signature);
    }
    if (next.length > 0) matching = next;
  }
  return mergeExpected(matching, index);
}

const SCALAR_OR_COLLECTION_ORDER = [
  'number',
  'BigNumber',
  'Array',
  'Matrix',
  'bigint',
  'Fraction',
  'string',
  'boolean',
];

// Native scalar signatures can register conversions ahead of collection signatures.
const FIRST_PARAMETER_ORDERS: ReadonlyMap<string, string[]> = new Map([
  [
    'isBounded',
    [
      'number',
      'Complex',
      'BigNumber',
      'bigint',
      'Fraction',
      'Unit',
      'Array',
      'Matrix',
      'null',
      'undefined',
      'string',
      'boolean',
    ],
  ],
  [
    'isNumeric',
    [
      'number',
      'Complex',
      'BigNumber',
      'bigint',
      'Fraction',
      'Unit',
      'string',
      'Array',
      'Matrix',
      'boolean',
      'null',
      'undefined',
      'Node',
    ],
  ],
  [
    'arg',
    [
      'number',
      'Complex',
      'BigNumber',
      'Array',
      'Matrix',
      'bigint',
      'Fraction',
      'string',
      'boolean',
    ],
  ],
  ['factorial', SCALAR_OR_COLLECTION_ORDER],
  ['sqrt', ['number', 'Complex', 'BigNumber', 'Unit', 'bigint', 'Fraction', 'string', 'boolean']],
  [
    'unaryMinus',
    [
      'number',
      'Complex',
      'BigNumber',
      'bigint',
      'Fraction',
      'Unit',
      'Array',
      'Matrix',
      'string',
      'boolean',
    ],
  ],
  [
    'isPrime',
    ['number', 'BigNumber', 'bigint', 'Array', 'Matrix', 'Fraction', 'string', 'boolean'],
  ],
  [
    'bignumber',
    [
      'number',
      'BigNumber',
      'bigint',
      'Fraction',
      'Unit',
      'string',
      'Array',
      'Matrix',
      'null',
      'boolean',
    ],
  ],
]);

function sameMembers(a: readonly string[], b: readonly string[]): boolean {
  if (a.length !== b.length) return false;
  const members = new Set(a);
  return b.every((name) => members.has(name));
}

/**
 * The `actual` list of mathjs 15.3.0 for a list of the native dispatcher: without
 * the types that mathjs does not register, with `identifier` when the value is one,
 * in the registration order of mathjs.
 */
function compatActual(actual: readonly string[], identifier: boolean): string[] {
  const names = actual.filter((name) => name !== 'identifier' && TYPE_INDEX.has(name));
  if (names.length === 0) return actual.slice();
  if (identifier) names.push('identifier');
  return names.sort((a, b) => (TYPE_INDEX.get(a) ?? 0) - (TYPE_INDEX.get(b) ?? 0));
}

/**
 * The functions whose dispatch-style error mathjs 15.3.0 writes by hand instead of
 * typed-function (`compareText` in `utils/string.js`, also reached from `equalText`,
 * `sort` and `compareNatural`): the error has no `data` and names the `typeOf` type.
 */
const HANDWRITTEN_ERRORS: ReadonlySet<string> = new Set(['compareText']);

const WRONG_TYPE_MESSAGE =
  /^Unexpected type of argument in function (\w+) \(expected: (.+), actual: ([^,]+), index: (\d+)\)$/;
const MATRIX_HINT_MESSAGE = /^Function '\w+' doesn't apply to matrices\. /;
const TOO_FEW_MESSAGE = /^Too few arguments in function (\w+) \(expected: (.+), index: (\d+)\)$/;
const TOO_MANY_MESSAGE =
  /^Too many arguments in function (\w+) \(expected: (\d+), actual: (\d+)\)$/;

/**
 * The data of a typed-function error, read from its message. Some compat adapters
 * throw a `TypeError` with the message of typed-function and no `data` property.
 */
function dataFromMessage(message: string): CompatTypedErrorData | undefined {
  const wrongType = WRONG_TYPE_MESSAGE.exec(message);
  if (wrongType) {
    return {
      category: 'wrongType',
      fn: wrongType[1],
      index: Number(wrongType[4]),
      actual: wrongType[3].split(' | '),
      expected: wrongType[2].split(' or '),
    };
  }
  const tooFew = TOO_FEW_MESSAGE.exec(message);
  if (tooFew) {
    return {
      category: 'tooFewArgs',
      fn: tooFew[1],
      index: Number(tooFew[3]),
      expected: tooFew[2].split(' or '),
    };
  }
  const tooMany = TOO_MANY_MESSAGE.exec(message);
  if (tooMany) {
    return {
      category: 'tooManyArgs',
      fn: tooMany[1],
      index: Number(tooMany[3]),
      expectedLength: Number(tooMany[2]),
    };
  }
  return undefined;
}

function expectedTypeOrder(name: string, index: number, expected: string[]): string[] {
  const firstParameterOrder = index === 0 ? FIRST_PARAMETER_ORDERS.get(name) : undefined;
  if (firstParameterOrder && sameMembers(expected, firstParameterOrder)) {
    return firstParameterOrder.slice();
  }
  if (name === 'format' && index === 1) {
    const order = [
      'number',
      'BigNumber',
      'function',
      'Object',
      'bigint',
      'Fraction',
      'string',
      'boolean',
    ];
    if (sameMembers(expected, order)) return order;
  }
  if (name === 'identity' || name === 'ones' || name === 'zeros') {
    if (index === 1 && expected.length === 1 && expected[0] === 'string') {
      return ['string', 'boolean'];
    }
    const order = (
      name === 'identity'
        ? 'number BigNumber string Array Matrix bigint Fraction boolean'
        : 'Array Matrix number BigNumber string bigint boolean Fraction'
    )
      .split(' ')
      .filter((type) => expected.includes(type));
    if (sameMembers(expected, order)) return order;
  }
  return expected;
}

/**
 * Give a dispatch error of the native typed registry the type lists of mathjs
 * 15.3.0 (#1787). This is the boundary for the compat functions that wrap a native
 * typed function; the functions of the mathjs dispatch bundle already throw the
 * mathjs error.
 *
 * The native dispatcher sorts its signatures in another order and has no
 * `identifier` type, so its `expected:` list has another order and its `actual:`
 * list lacks `identifier`. For an error of the called function itself the lists are
 * rebuilt from its signatures and its arguments. An error of a nested function
 * carries no arguments: its `expected:` list is rebuilt for the first argument only,
 * and `identifier` is added for `null` and `undefined`, which are always identifiers.
 * The order is changed only when the rebuilt list has the same members.
 *
 * @param error - What the function threw.
 * @param fn - The function that was called.
 * @param args - The arguments of the call.
 * @param resolve - Finds a function of the surface by name, for a nested error.
 * @param options - `name`: the public name of `fn`, when an adapter gave the function
 *   another one. `compatTable`: finds the function of a name built from the mathjs factory,
 *   whose signature table is the one of mathjs; its signatures, when it has them, order
 *   the `expected:` list, since the native table can list the same types in another order.
 * @returns `error`, or a `TypeError` with the mathjs message and data.
 */
export function toCompatTypedError(
  error: unknown,
  fn: unknown,
  args: ArrayLike<unknown>,
  resolve: (name: string) => unknown,
  options: TypedErrorBoundaryOptions = {}
): unknown {
  const { compatTable } = options;
  if (!(error instanceof TypeError)) return error;
  const carried = (error as { data?: CompatTypedErrorData }).data;
  const written = dataFromMessage(error.message);
  let data = carried !== null && typeof carried === 'object' ? carried : written;
  if (!data) return error;
  // mathjs writes this message by hand: no `data`, and `typeOf` as the actual type.
  if (data === written && typeof written.fn === 'string' && HANDWRITTEN_ERRORS.has(written.fn)) {
    return error;
  }
  // An adapter that changed the `actual:` label of the message kept the data of the
  // native error; the message is what it corrected.
  if (
    written?.category === 'wrongType' &&
    data.category === 'wrongType' &&
    data !== written &&
    Array.isArray(data.actual) &&
    written.actual?.join(' | ') !== data.actual.join(' | ')
  ) {
    data = { ...data, actual: written.actual };
  }
  if (data.category === 'tooManyArgs') {
    // An adapter that wrote the message of typed-function left out its data.
    return carried === data ? error : Object.assign(new TypeError(error.message), { data });
  }
  if (data.category !== 'wrongType' && data.category !== 'tooFewArgs') return error;
  // The collection hint of the mathjs `onMismatch` (`Function 'slu' doesn't apply to
  // matrices. ...`) is the final mathjs error; its data is the data of mathjs.
  if (MATRIX_HINT_MESSAGE.test(error.message)) return error;
  const { fn: name, index } = data;
  // The signal adapters already list the exact match before its collection conversion.
  if (
    carried === data &&
    index === 1 &&
    data.category === 'tooFewArgs' &&
    (name === 'freqz' || name === 'zpk2tf')
  ) {
    return error;
  }
  if (typeof name !== 'string' || typeof index !== 'number' || !Array.isArray(data.expected)) {
    return error;
  }
  const own =
    typeof fn === 'function' && (fn.name === name || options.name === name) && index <= args.length;
  const referenceSignatures = signaturesOfTable(compatTable, name);
  const signatures = referenceSignatures ?? signaturesOf(own ? fn : resolve(name));

  let expected = data.expected;
  if (signatures && (own || index === 0)) {
    // The G18 quantile kernel supplies its already-sorted compatibility signatures.
    const useKernelOrder = name === 'quantileSeq' && Boolean(referenceSignatures);
    const rebuilt = compatExpected(
      useKernelOrder ? signatures : compatOrder(signatures),
      own ? args : [],
      index
    );
    if (
      useKernelOrder ||
      (index === 1 &&
        referenceSignatures &&
        data.category === 'tooFewArgs' &&
        /^(atan2|column|matrixFromFunction|row)$/.test(name)) ||
      sameMembers(rebuilt, expected)
    ) {
      expected = rebuilt;
    }
  }

  expected = expectedTypeOrder(name, index, expected);
  if (name === 'quantileSeq' && index === 1 && sameMembers(expected, SCALAR_OR_COLLECTION_ORDER)) {
    expected = SCALAR_OR_COLLECTION_ORDER.slice();
  }

  // Count accepts boolean via string conversion even when the native error omits it.
  if (name === 'count' && index === 0 && sameMembers(expected, ['string', 'Array', 'Matrix'])) {
    expected = ['string', 'Array', 'Matrix', 'boolean'];
  }

  if ((index === 0 && name === 'zeta') || (index === 1 && ['bin', 'oct', 'hex'].includes(name))) {
    expected = compatActual(expected, false);
  }

  if (
    name === 'subset' &&
    index === 0 &&
    sameMembers(expected, ['string', 'Array', 'Matrix', 'Object'])
  ) {
    expected = ['string', 'Array', 'Matrix', 'Object', 'boolean'];
  }

  if (name === 'permutations' && index === 1) {
    const sizeTypes = ['number', 'BigNumber', 'bigint', 'string', 'boolean', 'Fraction'];
    if (sameMembers(expected, sizeTypes)) expected = sizeTypes;
  }

  if (index === 0 && options.name === 'erf' && name === 'name') {
    expected = expected.filter(
      (type) => type !== 'BigNumber' && type !== 'Fraction' && type !== 'Complex'
    );
  }

  let message: string;
  let next: CompatTypedErrorData;
  if (data.category === 'wrongType') {
    if (!Array.isArray(data.actual)) return error;
    if (own) checkIdentifierDiagnostic(args[index]);
    const onlyNullish = data.actual.every((type) => type === 'null' || type === 'undefined');
    // A list that already names the identifier type came through this boundary before.
    const identifier =
      data.actual.includes('identifier') ||
      (own ? isCompatIdentifierValue(args[index]) : onlyNullish);
    // The native typed universe has no `Chain` type; mathjs reports one as `Chain`.
    const actual = compatActual(
      own && isChainValue(args[index]) ? ['Chain'] : data.actual,
      identifier
    );
    const unaryCollection =
      own && args.length === 1 && (actual.includes('Array') || actual.includes('Matrix'));
    message = unaryCollection
      ? matrixHintMessage(name)
      : `Unexpected type of argument in function ${name} (expected: ${expected.join(' or ')}, actual: ${actual.join(' | ')}, index: ${index})`;
    next = { category: 'wrongType', fn: name, index, actual, expected };
  } else {
    message = `Too few arguments in function ${name} (expected: ${expected.join(' or ')}, index: ${index})`;
    next = { category: 'tooFewArgs', fn: name, index, expected };
  }
  if (message === error.message && carried === data) return error;
  if (
    message === error.message &&
    carried !== null &&
    typeof carried === 'object' &&
    Array.isArray(carried.actual) &&
    next.actual?.join(' | ') === carried.actual.join(' | ')
  ) {
    return error;
  }
  return Object.assign(new TypeError(message), { data: next });
}

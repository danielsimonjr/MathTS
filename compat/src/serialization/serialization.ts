import { isBigNumber, isFraction } from '@danielsimonjr/mathts-core';
import {
  LEGACY_JSON_TYPE_KEY,
  findJsonTypeKey,
  readJsonTypeTag,
} from '@danielsimonjr/mathts-core/internal';
import { isCompatFractionValue } from '../fraction/fraction-class.js';
import { reviver as nativeReviver } from '@danielsimonjr/mathts-functions';
import { factory_compatBridge } from '@danielsimonjr/mathts-functions/internal/factories';
import { instanceSymbols } from '../instance/instance-symbols.js';
import { ownCompatMatrixResult } from '../matrix/compat-matrix-ownership.js';

/** Serialize MathTS numeric values in MathJS's JSON representation. */
function replacer(this: unknown, key: string, value: unknown): unknown {
  const original =
    this !== null && typeof this === 'object'
      ? Object.getOwnPropertyDescriptor(this, key)?.value
      : undefined;
  if (isCompatFractionValue(original)) {
    return original.toJSON();
  }
  if (isFraction(original)) {
    return {
      mathjs: 'Fraction',
      n: String(original.numerator),
      d: String(original.denominator),
    };
  }
  if (isBigNumber(original)) {
    return { mathjs: 'BigNumber', value: factory_compatBridge.string(original) };
  }
  return factory_compatBridge.replaceJsonPrimitive(value, LEGACY_JSON_TYPE_KEY);
}

export { replacer as compatReplacer };

function assertReviverTagShape(value: object): void {
  const tag = readJsonTypeTag(value);
  if (tag === 'BigNumber' && !Object.hasOwn(value, 'value')) {
    throw new Error('[DecimalError] Invalid argument: undefined');
  }
  if (tag === 'Complex' && (!Object.hasOwn(value, 're') || !Object.hasOwn(value, 'im'))) {
    throw new SyntaxError('Invalid Param');
  }
}

/** Revive tagged values using only the supplied classes. */
export function reviveWithClasses(value: unknown, classes: Record<string, unknown>): unknown {
  if (typeof value !== 'object' || value === null || findJsonTypeKey(value) === undefined) {
    return value;
  }
  assertReviverTagShape(value);
  const tag = readJsonTypeTag(value);
  if (tag === undefined || !Object.hasOwn(classes, tag)) return value;
  const constructor = classes[tag] as { fromJSON?: (input: unknown) => unknown } | undefined;
  return typeof constructor?.fromJSON === 'function' ? constructor.fromJSON(value) : value;
}

/** Restore MathJS numeric values, ranges, indices, and expression nodes. */
export function compatReviver(key: string, value: unknown): unknown {
  return reviveInstanceValue(key, value, instanceSymbols.Unit);
}

const INSTANCE_WRAPPED_TAGS = new Set(['Unit', 'BigNumber', 'Fraction', 'Complex']);

/** Restore tagged units and instance-wrapped classes with the receiving instance's classes. */
export function reviveInstanceValue(
  key: string,
  value: unknown,
  Unit: typeof instanceSymbols.Unit,
  classes: Record<string, unknown> = instanceSymbols
): unknown {
  const keyUsed = findJsonTypeKey(value);
  if (value && typeof value === 'object' && keyUsed !== undefined) {
    assertReviverTagShape(value);
    const tag = readJsonTypeTag(value);
    if (keyUsed !== LEGACY_JSON_TYPE_KEY && (tag === 'DenseMatrix' || tag === 'SparseMatrix')) {
      return ownCompatMatrixResult(
        reviveWithClasses(value, instanceSymbols),
        classes[tag] as object
      );
    }
    if (tag !== undefined && INSTANCE_WRAPPED_TAGS.has(tag)) {
      return reviveWithClasses(value, {
        ...classes,
        Unit,
        BigNumber: classes.BigNumber ?? instanceSymbols.BigNumber,
        Fraction: classes.Fraction ?? instanceSymbols.Fraction,
        Complex: classes.Complex ?? instanceSymbols.Complex,
      });
    }
    if (tag !== undefined && INSTANCE_CLASS_TAGS.has(tag)) {
      const own = reviveWithClasses(value, classes);
      if (own !== value) return own;
    }
  }
  const numeric = nativeReviver(key, value);
  return numeric === value ? reviveWithClasses(value, classes) : numeric;
}

type SerializationHost = Record<string, unknown> & {
  Unit: typeof instanceSymbols.Unit;
  BigNumber?: typeof instanceSymbols.BigNumber;
  Complex?: typeof instanceSymbols.Complex;
  Fraction?: typeof instanceSymbols.Fraction;
  Chain?: { fromJSON?: (input: unknown) => unknown };
  Help?: { fromJSON?: (input: unknown) => unknown };
  Parser?: { fromJSON?: (input: unknown) => unknown };
};

/** Class map for `reviveWithClasses` after the instance surface is fully wired. */
export function buildInstanceReviveClasses(instance: SerializationHost): Record<string, unknown> {
  return {
    ...instanceSymbols,
    Unit: instance.Unit,
    BigNumber: instance.BigNumber ?? instanceSymbols.BigNumber,
    Complex: instance.Complex ?? instanceSymbols.Complex,
    Fraction: instance.Fraction ?? instanceSymbols.Fraction,
    Chain: instance.Chain,
    Help: instance.Help,
    Parser: instance.Parser,
    ResultSet: instance.ResultSet,
    ...instanceOwnedClasses(instance),
  };
}

const OWNED_JSON_CLASS_NAMES = [
  'DenseMatrix',
  'SparseMatrix',
  'Index',
  'Range',
  'ImmutableDenseMatrix',
  'Node',
  'AccessorNode',
  'ArrayNode',
  'AssignmentNode',
  'BlockNode',
  'ConditionalNode',
  'ConstantNode',
  'FunctionAssignmentNode',
  'FunctionNode',
  'IndexNode',
  'ObjectNode',
  'OperatorNode',
  'ParenthesisNode',
  'RangeNode',
  'RelationalNode',
  'SymbolNode',
] as const;

/** Tags the instance revives with its own class before the native reviver (node classes too). */
const INSTANCE_CLASS_TAGS: ReadonlySet<string> = new Set<string>([
  'Chain',
  'Help',
  'Parser',
  'ResultSet',
  ...OWNED_JSON_CLASS_NAMES,
]);

/** Matrix and expression classes of the receiving instance. */
function instanceOwnedClasses(instance: SerializationHost): Record<string, unknown> {
  const classes: Record<string, unknown> = {};
  for (const name of OWNED_JSON_CLASS_NAMES) {
    if (typeof instance[name] === 'function') classes[name] = instance[name];
  }
  return classes;
}

/** Bind `replacer` / `reviver` once Chain, Help, and Parser exist on the instance (#1782). */
export function bindInstanceSerialization(instance: SerializationHost): void {
  instance.replacer = replacer;
  instance.reviver = function reviver(key: string, value: unknown): unknown {
    if (value && typeof value === 'object' && findJsonTypeKey(value) !== undefined) {
      return reviveInstanceValue(key, value, instance.Unit, buildInstanceReviveClasses(instance));
    }
    return nativeReviver(key, value);
  };
}

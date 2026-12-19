/**
 * Per-instance CompatBigNumber (#1780): honors `create({ precision })` via
 * a scoped native config without changing its process-wide settings.
 */

import { BigNumber as NativeBigNumber, isBigNumber } from '@danielsimonjr/mathts-core';
import { type runWithConfig } from '@danielsimonjr/mathts-functions';
import { factory_compatBridge } from '@danielsimonjr/mathts-functions/internal/factories';
import {
  BigNumber as CompatBigNumber,
  compatDecimalResult,
  exposeDecimalConstructor,
  installDecimalMethodAliases,
} from './bignumber.js';

type CompatBigNumberClass = InstanceType<typeof CompatBigNumber>;
export const decimalRoundingConstants = {
  ROUND_UP: 0,
  ROUND_DOWN: 1,
  ROUND_CEIL: 2,
  ROUND_FLOOR: 3,
  ROUND_HALF_UP: 4,
  ROUND_HALF_DOWN: 5,
  ROUND_HALF_EVEN: 6,
  ROUND_HALF_CEIL: 7,
  ROUND_HALF_FLOOR: 8,
  EUCLID: 9,
};

type DecimalSettings = Parameters<
  ReturnType<typeof factory_compatBridge.installDecimalConstructorSettings>['set']
>[0];

type ClonedDecimal = Omit<CompatBigNumberClass, 'toJSON'> & { toJSON(): string };
type DecimalInput = ConstructorParameters<typeof CompatBigNumber>[0];
type CloneConstructor = Omit<InstanceBigNumberCtor, 'fromJSON'> & {
  new (value: DecimalInput): ClonedDecimal;
  (value: DecimalInput): ClonedDecimal;
};

function isInstanceBigNumberCtor(value: typeof CompatBigNumber): value is InstanceBigNumberCtor {
  return (
    typeof Reflect.get(value, 'clone') === 'function' &&
    typeof Reflect.get(value, 'set') === 'function'
  );
}

/** Callable per-instance BigNumber class with isolated Decimal settings. */
export type InstanceBigNumberCtor = {
  clone(settings?: DecimalSettings): CloneConstructor;
  config(settings: DecimalSettings): InstanceBigNumberCtor;
  set(settings: DecimalSettings): InstanceBigNumberCtor;
} & typeof CompatBigNumber &
  typeof decimalRoundingConstants & {
    (value?: number | string | bigint | boolean | null): CompatBigNumberClass;
  };

/** Build a BigNumber class scoped to one compat instance config overlay. */
type RunWithConfigOverlay = Parameters<typeof runWithConfig>[0];

/** Depth of instance BigNumber method calls that already run inside their instance config. */
let scopedMethodDepth = 0;

/** Symbol storing the owning compat instance's precision getter on its BigNumber class. */
export const INSTANCE_PRECISION_GETTER = Symbol('compatInstancePrecisionGetter');

/** Selected constructors that handle their own calls and keep their public identity. */
export const selectedSelfScopedConstructors = new WeakSet<object>();

/** Marks a region in which the methods of an instance BigNumber class do not apply the config. */
export interface InstanceConfigScope {
  enter(): void;
  exit(): void;
}

/**
 * The region of a function that has applied the config of its instance already (the
 * mathjs dispatch bundle, #1787). Inside it a native decimal calls the methods of an
 * operand of an instance class without a second application, which would reset the
 * guard digits of the computation, as a nested method call would.
 */
export const instanceConfigScope: InstanceConfigScope = {
  enter: () => {
    scopedMethodDepth += 1;
  },
  exit: () => {
    scopedMethodDepth -= 1;
  },
};

/** Whether the Decimal factory can be initialized with this precision. */
export function isValidInstancePrecision(precision: number | undefined): boolean {
  return (
    precision === undefined || (Number.isInteger(precision) && precision >= 1 && precision <= 1e9)
  );
}

let scopedMethodsInstalled = false;

/** Share wrappers across constructors while applying the receiver's Decimal settings. */
function installScopedDecimalMethods(): void {
  if (scopedMethodsInstalled) return;
  scopedMethodsInstalled = true;
  const prototype = CompatBigNumber.prototype;

  function install(name: keyof CompatBigNumber): void {
    const method = prototype[name] as (...args: unknown[]) => unknown;
    Object.defineProperty(prototype, name, {
      value(this: CompatBigNumber, ...args: unknown[]) {
        // Keep the guard precision of an active operation across native calls.
        if (scopedMethodDepth > 0) return Reflect.apply(method, this, args);
        const owner = this.constructor as InstanceBigNumberCtor & {
          [INSTANCE_PRECISION_GETTER]?: () => number;
        };
        const readPrecision = owner?.[INSTANCE_PRECISION_GETTER];
        if (!readPrecision) return Reflect.apply(method, this, args);
        const precision = readPrecision();
        scopedMethodDepth += 1;
        try {
          return factory_compatBridge.runWithBigNumberConfig(precision, owner.rounding, () =>
            Reflect.apply(method, this, args)
          );
        } finally {
          scopedMethodDepth -= 1;
        }
      },
      writable: true,
      configurable: true,
    });
  }

  for (const name of Object.getOwnPropertyNames(NativeBigNumber.prototype)) {
    if (name === 'constructor') continue;
    const descriptor = Object.getOwnPropertyDescriptor(NativeBigNumber.prototype, name);
    if (typeof descriptor?.value === 'function') install(name as keyof CompatBigNumber);
  }
  install('dividedToIntegerBy');
  installDecimalMethodAliases(prototype);
}

const MATHJS_BIG_NUMBER_STATIC_KEYS = [
  'ROUND_UP',
  'ROUND_DOWN',
  'ROUND_CEIL',
  'ROUND_FLOOR',
  'ROUND_HALF_UP',
  'ROUND_HALF_DOWN',
  'ROUND_HALF_EVEN',
  'ROUND_HALF_CEIL',
  'ROUND_HALF_FLOOR',
  'EUCLID',
  'set',
  'config',
  'clone',
  'isDecimal',
  'abs',
  'acos',
  'acosh',
  'add',
  'asin',
  'asinh',
  'atan',
  'atanh',
  'atan2',
  'cbrt',
  'ceil',
  'clamp',
  'cos',
  'cosh',
  'div',
  'exp',
  'floor',
  'hypot',
  'ln',
  'log',
  'log10',
  'log2',
  'max',
  'min',
  'mod',
  'mul',
  'pow',
  'random',
  'round',
  'sign',
  'sin',
  'sinh',
  'sqrt',
  'sub',
  'sum',
  'tan',
  'tanh',
  'trunc',
  'precision',
  'rounding',
  'toExpNeg',
  'toExpPos',
  'maxE',
  'minE',
  'modulo',
  'crypto',
  'fromJSON',
] as const;

type MathJSBigNumberStaticKey = (typeof MATHJS_BIG_NUMBER_STATIC_KEYS)[number];

/**
 * Materialize the public Decimal statics in MathJS's reflection order. The
 * descriptors are copied from the existing class hierarchy, so methods keep
 * their receiver semantics and accessors (notably precision) remain live.
 */
function materializeMathJSBigNumberStatics(Decimal: typeof CompatBigNumber): void {
  const descriptors = new Map<MathJSBigNumberStaticKey, PropertyDescriptor>();
  for (const name of MATHJS_BIG_NUMBER_STATIC_KEYS) {
    let owner: object | null = Decimal;
    while (owner !== null && !Object.prototype.hasOwnProperty.call(owner, name)) {
      owner = Object.getPrototypeOf(owner) as object | null;
    }
    const descriptor = owner === null ? undefined : Object.getOwnPropertyDescriptor(owner, name);
    if (descriptor) descriptors.set(name, descriptor);
    if (owner === Decimal && descriptor?.configurable) {
      Reflect.deleteProperty(Decimal, name);
    }
  }
  for (const name of MATHJS_BIG_NUMBER_STATIC_KEYS) {
    // fromJSON is installed below, preserving its final position.
    if (name === 'fromJSON') continue;
    const descriptor = descriptors.get(name);
    if (!descriptor) continue;
    Object.defineProperty(Decimal, name, {
      ...descriptor,
      enumerable: true,
      configurable: true,
    });
  }
}

function validatePrecisionSetting(precision: number | undefined): void {
  if (!isValidInstancePrecision(precision)) {
    throw new Error(`[DecimalError] Invalid argument: precision: ${String(precision)}`);
  }
}

/**
 * Create a BigNumber class bound to one compat instance config.
 *
 * `BigNumber.precision` follows mathjs 15.3.0 / decimal.js: the getter and
 * setter are the class's own precision (used by BigNumber trig), independent of
 * `config().precision` until `config` actually changes precision. The setter
 * does not write the module-level `NativeBigNumber` config.
 *
 * @param getConfig - Active compat instance configuration slice.
 * @param bindPrecisionSync - Receives the function `config()` calls when precision changes.
 * @param useAmbientPrecision - Whether native scopes can supply the working precision.
 */
export function createInstanceBigNumberClass(
  getConfig: () => RunWithConfigOverlay,
  bindPrecisionSync?: (apply: () => void) => void,
  useAmbientPrecision = false
): InstanceBigNumberCtor {
  const initialPrecision = getConfig().precision;
  let initialized = isValidInstancePrecision(initialPrecision);
  let published: typeof CompatBigNumber | undefined;
  const readPrecision = (): number => {
    if (!initialized) {
      const precision = getConfig().precision;
      validatePrecisionSetting(precision);
      installPrecision(precision ?? 64);
      initialized = true;
    }
    // Read the data property. The deferred configuration installs a getter, and calling it
    // from here would recurse.
    const descriptor = Object.getOwnPropertyDescriptor(Decimal, 'precision');
    return typeof descriptor?.value === 'number' ? descriptor.value : 64;
  };
  const installPrecision = (value: number): void => {
    Object.defineProperty(Decimal, 'precision', {
      value,
      writable: true,
      enumerable: true,
      configurable: true,
    });
  };
  // MathJS leaves the initial configuration readable and validates it when the
  // Decimal factory is used. The constructor name is part of the shim surface.
  class Decimal extends CompatBigNumber {
    constructor(...args: ConstructorParameters<typeof CompatBigNumber>) {
      readPrecision();
      super(...args);
      // decimal.js always assigns the Decimal constructor, not the subclass.
      Reflect.set(this, 'constructor', Callable);
    }
  }
  factory_compatBridge.installDecimalConstructorSettings(
    Object.assign(Decimal, decimalRoundingConstants)
  );
  factory_compatBridge.installDecimalClone(
    Decimal,
    CompatBigNumber,
    INSTANCE_PRECISION_GETTER,
    decimalRoundingConstants
  );
  Object.defineProperty(Decimal, 'length', { value: 1 });
  Object.defineProperty(Decimal, INSTANCE_PRECISION_GETTER, {
    // Shared native scopes keep their working precision for the named constructor.
    value: useAmbientPrecision
      ? () => (scopedMethodDepth > 0 ? NativeBigNumber.precision : readPrecision())
      : readPrecision,
    enumerable: false,
    configurable: true,
  });
  if (initialized) {
    installPrecision(initialPrecision ?? 64);
  } else {
    // Reading a Decimal-backed export must still reject invalid initial configuration.
    Object.defineProperty(Decimal, 'precision', {
      get: readPrecision,
      enumerable: true,
      configurable: true,
    });
  }
  bindPrecisionSync?.(() => {
    const precision = getConfig().precision;
    validatePrecisionSetting(precision);
    if (!initialized) installPrecision(precision ?? 64);
    else if (precision !== undefined) {
      // The published constructor is a shell. Computation reads that property.
      Reflect.set(Decimal, 'precision', precision);
      Reflect.set(Callable, 'precision', precision);
    }
    initialized = true;
  });

  materializeMathJSBigNumberStatics(Decimal);
  installScopedDecimalMethods();

  published = exposeDecimalConstructor(Decimal);
  if (!isInstanceBigNumberCtor(published)) {
    throw new Error('BigNumber constructor is missing Decimal clone');
  }
  const Callable = published;
  Reflect.deleteProperty(Decimal.prototype, 'constructor');
  for (const [name, value] of Object.entries({
    type: 'BigNumber',
    isBigNumber: true,
    toJSON: CompatBigNumber.prototype.toJSON,
  })) {
    Object.defineProperty(Decimal.prototype, name, {
      value,
      configurable: true,
      enumerable: true,
      writable: true,
    });
  }
  Callable.fromJSON = function fromJSON(json: { value: string }): CompatBigNumberClass {
    return new Callable(json.value);
  };
  return Callable;
}

function valueUsesBigNumber(value: unknown): boolean {
  if (isBigNumber(value)) return true;
  if (
    typeof value === 'object' &&
    value !== null &&
    ((value as { isBigNumber?: boolean }).isBigNumber === true ||
      (value as { type?: string }).type === 'BigNumber')
  ) {
    return true;
  }
  if (Array.isArray(value)) {
    return value.some((entry) => valueUsesBigNumber(entry));
  }
  if (typeof value === 'object' && value !== null) {
    const matrix = value as { isMatrix?: boolean; toArray?: () => unknown[] };
    if (matrix.isMatrix === true && typeof matrix.toArray === 'function') {
      return valueUsesBigNumber(matrix.toArray());
    }
  }
  return false;
}

function argsUseBigNumber(args: readonly unknown[]): boolean {
  return args.some((a) => valueUsesBigNumber(a));
}

function fillStructuralZero(value: unknown, zero: unknown): unknown {
  if (value === 0 || value === 0n) return zero;
  if (typeof value === 'number' && Object.is(value, -0)) return zero;
  return value;
}

function promoteDiagZeros(value: unknown, zero: unknown): unknown {
  if (Array.isArray(value)) {
    let changed = false;
    const mapped = value.map((entry) => {
      const next = promoteDiagZeros(entry, zero);
      if (next !== entry) changed = true;
      return next;
    });
    return changed ? mapped : value;
  }
  if (typeof value === 'object' && value !== null) {
    const matrix = value as { isMatrix?: boolean; map?: (cb: (x: unknown) => unknown) => unknown };
    if (matrix.isMatrix === true && typeof matrix.map === 'function') {
      return matrix.map((entry) => fillStructuralZero(entry, zero));
    }
  }
  return fillStructuralZero(value, zero);
}

/** mathjs `diag` fills structural zeros with the vector/matrix datatype's zero (#1780). */
export function createCompatDiag(
  native: (...args: unknown[]) => unknown,
  BigNumberClass: InstanceBigNumberCtor
): (...args: unknown[]) => unknown {
  return (...args: unknown[]): unknown => {
    const result = native(...args);
    const input = args[0];
    const entries = Array.isArray(input) ? input : (input as { valueOf(): unknown }).valueOf();
    if (!Array.isArray(entries) || !isBigNumber(entries[0])) {
      return compatDecimalResult(result);
    }
    const zero = new BigNumberClass(0);
    return compatDecimalResult(promoteDiagZeros(result, zero));
  };
}

/** Promote plain numbers in a range matrix when bounds mix BigNumber and number (#1780). */
export function normalizeCompatRangeResult(
  args: readonly unknown[],
  result: unknown,
  BigNumberClass: InstanceBigNumberCtor,
  matrix?: (data: unknown[]) => unknown
): unknown {
  const includeEnd = args.length >= 1 && args[args.length - 1] === true;
  const rangeEnds = includeEnd ? args.slice(0, -1) : args;
  const endpointUsesBigNumber =
    rangeEnds.length > 0 &&
    rangeEnds.every(
      (value) =>
        isBigNumber(value) ||
        (typeof value === 'object' &&
          value !== null &&
          ((value as { isBigNumber?: boolean }).isBigNumber === true ||
            (value as { type?: string }).type === 'BigNumber'))
    );
  if (matrix && includeEnd && rangeEnds.length === 2 && endpointUsesBigNumber) {
    const toArr = (value: unknown): unknown[] => {
      if (typeof value === 'object' && value !== null) {
        const boxed = value as { isMatrix?: boolean; toArray?: () => unknown[] };
        if (boxed.isMatrix && typeof boxed.toArray === 'function') {
          return boxed.toArray();
        }
      }
      return Array.isArray(value) ? value : [];
    };
    const arr = toArr(result);
    const endText = String(rangeEnds[1]);
    const lastText = arr.length > 0 ? String(arr[arr.length - 1]) : '';
    if (lastText !== endText) {
      const next = arr.map((entry) => new BigNumberClass(String(entry)));
      next.push(new BigNumberClass(endText));
      return matrix(next);
    }
  }
  if (!argsUseBigNumber(args)) {
    return compatDecimalResult(result);
  }
  const bn = (x: unknown): unknown => {
    if (x instanceof BigNumberClass) return x;
    if (isBigNumber(x)) return new BigNumberClass((x as CompatBigNumber).toString());
    if (typeof x === 'number' || typeof x === 'bigint' || typeof x === 'string') {
      return new BigNumberClass(String(x));
    }
    return compatDecimalResult(x);
  };
  if (typeof result === 'object' && result !== null) {
    const matrix = result as { isMatrix?: boolean; map?: (cb: (x: unknown) => unknown) => unknown };
    if (matrix.isMatrix === true && typeof matrix.map === 'function') {
      return matrix.map((cell) => bn(cell));
    }
  }
  return compatDecimalResult(result);
}

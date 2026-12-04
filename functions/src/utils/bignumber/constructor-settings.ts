import { validateDecimalCrypto } from './secure-random.js';

const exponentLimit = 9e15;
const numericSettings = {
  precision: [1, 1e9, 20],
  rounding: [0, 8, 4],
  toExpNeg: [-exponentLimit, 0, -7],
  toExpPos: [0, exponentLimit, 21],
  maxE: [0, exponentLimit, exponentLimit],
  minE: [-exponentLimit, 0, -exponentLimit],
  modulo: [0, 9, 1],
} as const;

type DecimalSettings = Partial<Record<keyof typeof numericSettings, number>> & {
  defaults?: boolean;
  crypto?: boolean | 0 | 1;
};

function invalidSetting(name: string, value: unknown): Error {
  return new Error(`[DecimalError] Invalid argument: ${name}: ${String(value)}`);
}

function configureDecimalConstructor<T extends object>(this: T, settings: DecimalSettings): T {
  if (settings === null || typeof settings !== 'object') {
    throw new Error('[DecimalError] Object expected');
  }

  const target = this as Record<string, unknown>;
  for (const [name, [minimum, maximum, initial]] of Object.entries(numericSettings)) {
    const value = Reflect.get(settings, name);
    if (value === undefined) {
      if (settings.defaults === true) target[name] = initial;
    } else {
      if (
        typeof value !== 'number' ||
        !Number.isInteger(value) ||
        value < minimum ||
        value > maximum
      ) {
        throw invalidSetting(name, value);
      }
      target[name] = value;
    }
  }

  const { crypto } = settings;
  if (crypto !== undefined) {
    if (crypto !== true && crypto !== false && crypto !== 0 && crypto !== 1) {
      throw invalidSetting('crypto', crypto);
    }
    if (crypto) validateDecimalCrypto();
    target.crypto = Boolean(crypto);
  } else if (settings.defaults === true) {
    target.crypto = false;
  }
  return this;
}

const instanceDefaults = Object.fromEntries(
  Object.entries(numericSettings)
    .filter(([name]) => name !== 'precision')
    .map(([name, [, , initial]]) => [name, initial])
);

/** Install the settings of an isolated compatibility Decimal constructor. */
export function installDecimalConstructorSettings<T extends object>(constructor: T) {
  return Object.assign(constructor, instanceDefaults, {
    modulo: 9,
    crypto: false,
    config: configureDecimalConstructor<T>,
    set: configureDecimalConstructor<T>,
  });
}

const cloneSettingNames = [...Object.keys(numericSettings), 'crypto'];
const decimalStaticNames = [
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
] as const;

/** Install an independent Decimal constructor factory over a shared arithmetic prototype. */
export function installDecimalClone(
  constructor: object,
  base: new (value: never) => { valueOf(): unknown },
  precisionGetter: symbol,
  constants: Readonly<Record<string, number>>
): void {
  function clone(this: object, settings: DecimalSettings = {}) {
    if (settings === null) throw new Error('[DecimalError] Object expected');
    if (settings.defaults !== true) {
      for (const name of cloneSettingNames) {
        if (!Object.hasOwn(settings, name)) {
          (settings as Record<string, unknown>)[name] = (this as Record<string, unknown>)[name];
        }
      }
    }

    function Decimal(value: never) {
      const instance = Reflect.construct(base, [value], new.target ?? Decimal);
      Object.assign(instance, { constructor: Decimal });
      Object.defineProperty(instance, 'toJSON', {
        value: instance.valueOf,
        writable: true,
        configurable: true,
      });
      return instance;
    }
    Decimal.prototype = base.prototype;
    const target = Object.assign(Decimal, constants, {
      set: configureDecimalConstructor,
      config: configureDecimalConstructor,
      clone,
    });
    for (const name of decimalStaticNames) {
      const method = Reflect.get(base, name);
      if (method !== undefined) Reflect.set(target, name, method);
    }
    for (const name of cloneSettingNames) Reflect.set(target, name, undefined);
    Object.defineProperty(target, precisionGetter, {
      value: () => Reflect.get(target, 'precision'),
    });
    target.config(settings);
    return target;
  }
  Object.assign(constructor, { clone });
}

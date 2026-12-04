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

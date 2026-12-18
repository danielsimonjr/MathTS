import { clone, deepExtend } from '../../collections/object.js';
import { DEFAULT_CONFIG, type ConfigOptions as CoreConfigOptions } from '../../config/config.js';

export const MATRIX_OPTIONS = ['Matrix', 'Array'] as const; // valid values for option matrix
export const NUMBER_OPTIONS = ['number', 'BigNumber', 'bigint', 'Fraction'] as const; // valid values for option number

/** A valid value of the `matrix` configuration option. */
export type MatrixOption = (typeof MATRIX_OPTIONS)[number];
/** A valid value of the `number` configuration option. */
export type NumberOption = (typeof NUMBER_OPTIONS)[number];

/**
 * Type for partial config options
 */
export type ConfigOptions = Partial<CoreConfigOptions> & {
  // Legacy option for backwards compatibility
  epsilon?: number;
};

/**
 * Type for the config function
 */
export interface ConfigFunction {
  (): CoreConfigOptions;
  (options: ConfigOptions): CoreConfigOptions;
  MATRIX_OPTIONS: readonly string[];
  NUMBER_OPTIONS: readonly string[];
  readonly relTol: number;
  readonly absTol: number;
  readonly matrix: MatrixOption;
  readonly number: NumberOption;
  readonly numberFallback: 'number' | 'BigNumber';
  readonly precision: number;
  readonly predictable: boolean;
  readonly randomSeed: string | null;
  readonly legacySubset: boolean;
}

/**
 * Type for the emit function
 */
export type EmitFunction = (
  event: string,
  curr: CoreConfigOptions,
  prev: CoreConfigOptions,
  changes: Partial<CoreConfigOptions>
) => void;

/**
 * Translate the deprecated mathjs option `epsilon` (mathjs < 13).
 *
 * When `options.epsilon` is set, this warns once per call and returns a clone in which
 * `relTol` is `epsilon`, `absTol` is `epsilon * 1e-3` and the key `epsilon` is absent.
 * An explicit `relTol` or `absTol` beside `epsilon` is overwritten, as in mathjs.
 * Without `epsilon` the input object is returned unchanged.
 *
 * The one mapping shared by the instance `config` of {@link configFactory} and the
 * package-level `config()` of `config-api.ts`.
 */
export function translateDeprecatedEpsilon<T extends { epsilon?: number }>(
  options: T
): Omit<T, 'epsilon'> & { relTol?: number; absTol?: number } {
  if (options.epsilon === undefined) return options;
  console.warn(
    'Warning: The configuration option "epsilon" is deprecated. Use "relTol" and "absTol" instead.'
  );
  const optionsFix: T & { relTol?: number; absTol?: number } = clone(options);
  optionsFix.relTol = options.epsilon;
  optionsFix.absTol = options.epsilon * 1e-3;
  delete optionsFix.epsilon;
  return optionsFix;
}

/**
 * Create the `config` function for a math.js instance.
 *
 * The created function reads and changes `config`, and calls `emit` with the event
 * `'config'`.
 */
export function configFactory(config: CoreConfigOptions, emit: EmitFunction): ConfigFunction {
  /**
   * Set configuration options for math.js, and get current options.
   * Will emit a 'config' event, with arguments (curr, prev, changes).
   *
   * This function is only available on a mathjs instance created using `create`.
   *
   * Syntax:
   *
   *     math.config(config: Object): Object
   *
   * Examples:
   *
   *     import { create, all } from 'mathjs'
   *
   *     // create a mathjs instance
   *     const math = create(all)
   *
   *     math.config().number                // outputs 'number'
   *     math.evaluate('0.4')                // outputs number 0.4
   *     math.config({number: 'Fraction'})
   *     math.evaluate('0.4')                // outputs Fraction 2/5
   *
   * @param options Available options:
   *                            {number} relTol
   *                              Minimum relative difference between two
   *                              compared values, used by all comparison functions.
   *                            {number} absTol
   *                              Minimum absolute difference between two
   *                              compared values, used by all comparison functions.
   *                            {string} matrix
   *                              A string 'Matrix' (default) or 'Array'.
   *                            {string} number
   *                              A string 'number' (default), 'BigNumber', 'bigint', or 'Fraction'
   *                            {number} precision
   *                              The number of significant digits for BigNumbers.
   *                              Not applicable for Numbers.
   *                            {string} parenthesis
   *                              How to display parentheses in LaTeX and string
   *                              output.
   *                            {string} randomSeed
   *                              Random seed for seeded pseudo random number generator.
   *                              Set to null to randomly seed.
   * @return Returns the current configuration
   */
  function _config(options?: ConfigOptions): CoreConfigOptions {
    if (options) {
      if (options.epsilon !== undefined) {
        // this if is only for backwards compatibility, it can be removed in the future.
        return _config(translateDeprecatedEpsilon(options));
      }

      if (options.legacySubset === true) {
        // this if is only for backwards compatibility, it can be removed in the future.
        console.warn(
          'Warning: The configuration option "legacySubset" is for compatibility only and might be deprecated in the future.'
        );
      }
      const prev = clone(config);

      // validate some of the options
      validateOption(options, 'matrix', MATRIX_OPTIONS);
      validateOption(options, 'number', NUMBER_OPTIONS);

      // merge options
      deepExtend(config as unknown as Record<string, unknown>, options);

      const curr = clone(config);

      const changes = clone(options);

      // emit 'config' event
      emit('config', curr, prev, changes);

      return curr;
    } else {
      return clone(config);
    }
  }

  // attach the valid options to the function so they can be extended
  const _configWithOptions = _config as typeof _config & {
    MATRIX_OPTIONS: readonly string[];
    NUMBER_OPTIONS: readonly string[];
  };
  _configWithOptions.MATRIX_OPTIONS = MATRIX_OPTIONS;
  _configWithOptions.NUMBER_OPTIONS = NUMBER_OPTIONS;

  // attach the config properties as readonly properties to the config function
  Object.keys(DEFAULT_CONFIG).forEach((key) => {
    Object.defineProperty(_config, key, {
      get: () => config[key as keyof CoreConfigOptions],
      enumerable: true,
      configurable: true,
    });
  });

  return _config as ConfigFunction;
}

/**
 * Validate an option
 * @param options         Object with options
 * @param name            Name of the option to validate
 * @param values          Array with valid values for this option
 */
function validateOption(options: ConfigOptions, name: string, values: readonly string[]): void {
  const optionValue = options[name as keyof ConfigOptions];
  if (optionValue !== undefined && values.indexOf(optionValue as string) === -1) {
    // unknown value
    console.warn(
      'Warning: Unknown value "' +
        optionValue +
        '" for configuration option "' +
        name +
        '". ' +
        'Available options: ' +
        values.map((value) => JSON.stringify(value)).join(', ') +
        '.'
    );
  }
}

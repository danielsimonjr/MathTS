import { config } from '@danielsimonjr/mathts-functions';
import type { MathJSConfig } from './config-types.js';

/**
 * Default configuration
 */
const defaultConfig: MathJSConfig = {
  precision: 64,
  matrix: 'Matrix',
  number: 'number',
  // No `epsilon` key (#1788): mathjs 15.3.0 has none in its config, and `config()` reads a
  // given `epsilon` as the deprecated way to set `relTol` and `absTol`. With a default
  // `epsilon` here, `math.config(math.config())` (save and restore) reset both tolerances
  // to the default and printed the deprecation warning.
  randomSeed: null,
};

/** Read the native settings that provide defaults for a compatibility instance. */
export function readCompatibilityDefaults(): MathJSConfig {
  const defaults: MathJSConfig = { ...config(), ...defaultConfig };
  // Include native-only settings only when the caller explicitly supplies them.
  delete defaults.deterministic;
  return defaults;
}

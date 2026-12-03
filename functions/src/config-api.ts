/**
 * Runtime configuration accessor (GC12) — standalone module.
 *
 * `factoryScope.config` is a proxy over the same logical config every activated
 * factory captured as its `config` dependency (see factories/scope.ts). Functions
 * read it live at call time — e.g. `identity`/`range`'s `config.matrix === 'Array'`
 * return-type switch and `parseNumber`'s `config.number`. Process-wide updates go
 * through `config()` and mutate `DEFAULT_CONFIG` in place; synchronous per-call
 * overlays use {@link runWithConfig}.
 *
 * Kept in its own file (not factories/index.ts) so the export resolves cleanly
 * across the package boundary rather than being lost in that module's very large
 * generated declaration file.
 */
import { BigNumber, isDeterministic, setDeterministic } from '@danielsimonjr/mathts-core';
import { decimalRoundingFromCode } from '@danielsimonjr/mathts-core/internal';
import { DEFAULT_CONFIG, type ConfigOptions } from './core/config.js';
import { translateDeprecatedEpsilon } from './core/function/config.js';
import { pushConfigOverlay, popConfigOverlay } from './factories/scope.js';
import { enterSeedFrame, exitSeedFrame, reseedProcessRng } from './probability/util/live-rng.js';

/**
 * Run `fn` while factories see `overlay` merged on the config proxy stack.
 *
 * Missing overlay keys fall back to `DEFAULT_CONFIG` (so
 * `runWithConfig({ number: 'Fraction' }, …)` still uses the default `matrix`).
 * Nested calls **replace** the overlay (they do not stack-merge with the parent);
 * the stack is restored in `finally`, including when `fn` throws.
 *
 * An overlay that sets `randomSeed` gives `random`, `randomInt` and `pickRandom` their own
 * generator for that seed, new on every entry, so the same seed gives the same draws each
 * time and the process-wide sequence does not move; `randomSeed: null` draws unseeded.
 *
 * Overlays are **synchronous only**. `runWithConfig` pops before the return
 * value is used: if `fn` returns a Promise, any config read in a `.then` /
 * `await` continuation sees `DEFAULT_CONFIG`, not the overlay. Do not wrap
 * async work and expect the overlay to survive the tick.
 *
 * `config()` always reads and writes `DEFAULT_CONFIG` directly, even while an
 * overlay is active. A barrel-level `evaluate` invoked from inside an overlay
 * still sees that overlay until the outer `runWithConfig` returns (same-turn
 * re-entry).
 *
 * @example
 * ```ts
 * import { config, runWithConfig, evaluate } from '@danielsimonjr/mathts-functions';
 *
 * const half = runWithConfig({ number: 'Fraction' }, () => evaluate('1/2'));
 * // half is a Fraction; config().number is still 'number'
 * ```
 */
export function runWithConfig<T>(overlay: Partial<ConfigOptions>, fn: () => T): T {
  const precision = overlay.precision;
  const previous = precision === undefined ? undefined : BigNumber.precision;
  if (precision !== undefined && precision !== previous) BigNumber.config({ precision });
  pushConfigOverlay(overlay as ConfigOptions);
  enterSeedFrame(overlay);
  try {
    return fn();
  } finally {
    exitSeedFrame();
    popConfigOverlay();
    if (previous !== undefined && precision !== previous) {
      BigNumber.config({ precision: previous });
    }
  }
}

/** Run synchronous BigNumber operations with local precision and a numeric decimal rounding code. */
export function runWithBigNumberConfig<T>(precision: number, code: number, fn: () => T): T {
  const rounding = decimalRoundingFromCode(code);
  if (precision === BigNumber.precision && rounding === BigNumber.roundingMode) return fn();

  const previous = { precision: BigNumber.precision, rounding: BigNumber.roundingMode };
  BigNumber.config({ precision, rounding });
  try {
    return fn();
  } finally {
    BigNumber.config(previous);
  }
}

/** The options that the package-level {@link config} accepts. */
export type PublicConfigOptions = Partial<ConfigOptions> & {
  /** Forwarded to core's `setDeterministic`; not stored in the config object. */
  deterministic?: boolean;
  /**
   * Sets `relTol` to this value and `absTol` to this value times `1e-3`.
   *
   * @deprecated Use `relTol` and `absTol`.
   */
  epsilon?: number;
};

/**
 * Read or update the global MathTS runtime config. Call with no argument to
 * read the current config; pass a partial to merge it (in place on
 * `DEFAULT_CONFIG`) and get the updated copy back. mathjs-compatible
 * `math.config(...)`. The key `deterministic` is forwarded to core's
 * `setDeterministic` (it is not stored in `DEFAULT_CONFIG`), and the returned copy
 * reports the current mode. A `randomSeed` key restarts the generator of `random`,
 * `randomInt` and `pickRandom` from that seed (`null`: unseeded), also when the seed is
 * the one already set.
 *
 * The deprecated mathjs option `epsilon` is accepted and translated exactly as on
 * a mathjs instance: it sets `relTol` to `epsilon` and `absTol` to
 * `epsilon * 1e-3`, prints the mathjs deprecation warning, and is not stored as a
 * key. {@link runWithConfig} overlays do not translate it.
 *
 * Does not read or write active {@link runWithConfig} overlays; compat
 * `create(all, config)` uses overlays instead of mutating this singleton.
 */
export function config(options?: PublicConfigOptions): ConfigOptions & { deterministic: boolean } {
  if (options) {
    const { deterministic, ...rest } = translateDeprecatedEpsilon(options);
    if (deterministic !== undefined) setDeterministic(deterministic === true);
    Object.assign(DEFAULT_CONFIG, rest);
    // A `randomSeed` key restarts the sequence, also when it repeats the current seed.
    if (Object.hasOwn(rest, 'randomSeed')) reseedProcessRng();
  }
  return { ...DEFAULT_CONFIG, deterministic: isDeterministic() };
}

import { DEFAULT_CONFIG, type ConfigOptions } from '../../config/config.js';

/** Synchronous config overlay stack for {@link runWithConfig} (see config-api.ts). */
const configOverlayStack: ConfigOptions[] = [];

/**
 * Predicted-false on the barrel hot path (no overlay). Accessor getters
 * branch on this instead of walking a stack.
 */
let overlayActive = false;

function activeConfigSource(): ConfigOptions {
  return overlayActive ? configOverlayStack[configOverlayStack.length - 1]! : DEFAULT_CONFIG;
}

function writeConfigProp(source: object, prop: string | symbol, value: unknown): void {
  (source as unknown as Record<string | symbol, unknown>)[prop] = value;
}

function readLiveConfig(key: string | symbol): unknown {
  if (!overlayActive) {
    return (DEFAULT_CONFIG as unknown as Record<string | symbol, unknown>)[key];
  }
  const overlay = configOverlayStack[configOverlayStack.length - 1]!;
  if (Object.hasOwn(overlay, key)) {
    return (overlay as unknown as Record<string | symbol, unknown>)[key];
  }
  return (DEFAULT_CONFIG as unknown as Record<string | symbol, unknown>)[key];
}

/**
 * `relTol` of the active config: the `runWithConfig` overlay when it sets one, else the
 * process-wide value. Typed fast paths read the tolerance through this on every call (#1844).
 * @internal
 */
export function liveRelTol(): number {
  return readLiveConfig('relTol') as number;
}

/**
 * `absTol` of the active config; see {@link liveRelTol}.
 * @internal
 */
export function liveAbsTol(): number {
  return readLiveConfig('absTol') as number;
}

/**
 * Push/pop helpers used by `runWithConfig` in config-api.ts.
 * @internal
 */
export function pushConfigOverlay(overlay: ConfigOptions): void {
  configOverlayStack.push(overlay);
  overlayActive = true;
}

/**
 * Pops the top config overlay and clears the active flag when the overlay stack becomes empty.
 * @internal
 */
export function popConfigOverlay(): void {
  configOverlayStack.pop();
  overlayActive = configOverlayStack.length > 0;
}

/**
 * Config object factories close over — reads/writes route through the active
 * overlay when `runWithConfig` has pushed one, else `DEFAULT_CONFIG`.
 *
 * Partial overlays merge with `DEFAULT_CONFIG`: a missing overlay key (e.g.
 * `runWithConfig({ number: 'Fraction' })` then `config.matrix`) falls back to
 * the process default. Nested `runWithConfig` calls replace the overlay; they
 * do not stack-merge keys with the parent overlay.
 *
 * Accessors (not a Proxy `get` trap) are the empty-stack hot path: wrapping
 * this object in a Proxy measured ~3× on `range()` even with no `get` trap.
 * Known-key assignment uses the setter and writes the active overlay.
 */
export const configView = /* @__PURE__ */ createConfigView();

function createConfigView(): ConfigOptions {
  const configView = {} as ConfigOptions;
  for (const key of Object.keys(DEFAULT_CONFIG) as (keyof ConfigOptions)[]) {
    Object.defineProperty(configView, key, {
      enumerable: true,
      configurable: true,
      get: () => readLiveConfig(key) as ConfigOptions[typeof key],
      set: (value: ConfigOptions[typeof key]) => {
        writeConfigProp(activeConfigSource(), key, value);
      },
    });
  }

  return configView;
}

/**
 * Ambient module declaration for the vendored `@danielsimonjr/typed-function`
 * 5.0.0-alpha.4 ESM bundle (`packages/typed-function/vendor/typed-function.mjs`).
 */

declare module '*/vendor/typed-function.mjs' {
  import type { VendorTypedInstance } from './vendor-types.js';

  /**
   * Create a new isolated typed-function instance.
   */
  export function create(): VendorTypedInstance;

  /**
   * Check whether an entity is a typed function created by any instance.
   */
  export function isTypedFunction(entity: unknown): boolean;

  /**
   * Default typed-function dispatcher instance.
   */
  const typed: VendorTypedInstance;
  export default typed;
}

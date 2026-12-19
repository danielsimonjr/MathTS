/**
 * WASM Loader - Loads and manages WebAssembly modules
 * Provides a bridge between JavaScript/TypeScript and compiled WASM
 *
 * Optimizations:
 * - Singleton pattern with module caching
 * - Streaming compilation in browsers (WebAssembly.instantiateStreaming)
 * - Compiled module caching for faster re-instantiation
 *
 * Security:
 * - Optional SHA-384 integrity verification against a sibling
 *   `wasm-manifest.json`. See `core/src/platform/wasm-loader.ts`. When the manifest is
 *   present any tampered .wasm payload is rejected before instantiation.
 */

import { resolvePackagedWasm, defaultWasmLocation, resolveBrowserWasm } from './resolve.js';
import {
  WasmModuleLoader,
  type LoadingMetrics,
  type CompiledWasmModule,
} from '@danielsimonjr/mathts-core/internal';
export type { LoadingMetrics };

import { registerStatisticsWasm, type WasmModule } from '@danielsimonjr/mathts-statistics/internal';
export type { WasmModule };

// `LoadingMetrics` consolidated onto `@danielsimonjr/mathts-core/internal`'s
// byte-identical definition, formerly duplicated with
// `matrix/src/backends/wasm/WasmLoader.ts` (see
// docs/Architecture/duplicate-symbols.json).

/**
 * Load, integrity-check and cache the WebAssembly module.
 *
 * Use `getInstance` to get the one shared loader.
 */
export class WasmLoader extends WasmModuleLoader<WasmModule> {
  private static instance: WasmLoader | null = null;

  private constructor() {
    super();
  }

  public static getInstance(): WasmLoader {
    if (!WasmLoader.instance) {
      WasmLoader.instance = new WasmLoader();
      registerStatisticsWasm(WasmLoader.instance);
    }
    return WasmLoader.instance;
  }

  /**
   * Get the WASM binary path.
   *
   * AssemblyScript is the sole WASM backend (`mathts-as.wasm`); the legacy
   * native WASM toolchain was removed (migration complete 2026-06-26).
   *
   * Returns an async result because the Node branch dynamically imports
   * `node:url` (fileURLToPath) so the path is resolved relative to this
   * source file's location rather than process.cwd(). The browser branch
   * probes candidate URLs with `fetch(..., { method: 'HEAD' })` for the same
   * reason Node walks the filesystem — see {@link resolveBrowserWasm}.
   */
  protected override async getDefaultWasmPath(): Promise<string> {
    const wasmFile = 'mathts-as.wasm';

    if (this.isNode) {
      // Prefer the wasm co-located in the package (dist/wasm/), which works in
      // both the monorepo and the published layout. Fall back to the legacy
      // monorepo-relative path if the packaged copy isn't present.
      const packaged = await resolvePackagedWasm(import.meta.url, wasmFile);
      if (packaged) return packaged;
      // No packaged copy found anywhere up-tree: return the canonical expected
      // location so the missing-binary warning is actionable (run the build).
      return defaultWasmLocation(import.meta.url, wasmFile);
    }
    return resolveBrowserWasm(import.meta.url, wasmFile);
  }

  /**
   * Get the loaded WASM module
   */
  public getModule(): WasmModule | null {
    return this.wasmModule;
  }

  /**
   * Get the compiled WASM module (for caching/serialization)
   */
  public getCompiledModule(): CompiledWasmModule | null {
    return this.compiledModule;
  }

  /**
   * Check if WASM is loaded
   */
  public isLoaded(): boolean {
    return this.wasmModule !== null;
  }

  /**
   * Check if WASM is precompiled
   */
  public isPrecompiled(): boolean {
    return this.compiledModule !== null;
  }

  /**
   * Get loading performance metrics
   */
  public getLoadingMetrics(): LoadingMetrics | null {
    return this.lastMetrics;
  }

  /**
   * Run garbage collection
   */
  public collect(): void {
    const module = this.wasmModule;
    if (!module) return;

    module.__collect();
  }

  /**
   * Reset the loader (for testing)
   */
  public reset(): void {
    this.wasmModule = null;
    this.compiledModule = null;
    this.loading = null;
    this.lastMetrics = null;
  }
}

/**
 * Global WASM loader instance
 */
export const wasmLoader = WasmLoader.getInstance();

/** Prefix of every error `verifyWasmIntegrity` throws for a binary it rejects. */
const INTEGRITY_FAILURE = 'WASM integrity check failed';

/**
 * Opt in to the AssemblyScript WASM tier.
 *
 * Nothing loads the binary on its own: until this resolves `true`, every function
 * runs its JavaScript path. Afterwards each function whose WASM bridge has a
 * measured win dispatches to AssemblyScript above that bridge's size threshold,
 * and falls back to JavaScript below it.
 *
 * The binary's SHA-384 is checked against the `wasm-manifest.json` beside it
 * before it is instantiated.
 *
 * @param wasmPath Path (Node) or URL (browser) of `mathts-as.wasm`. Defaults to the
 *   copy shipped in this package.
 * @returns `true` once the module is loaded (or already was); `false` when the
 *   binary cannot be found, read or instantiated. A later call may retry.
 * @throws When the binary fails its integrity check. A tampered binary is never
 *   ignored silently.
 */
export async function loadWasm(wasmPath?: string): Promise<boolean> {
  try {
    await wasmLoader.load(wasmPath);
    return true;
  } catch (error) {
    if (error instanceof Error && error.message.startsWith(INTEGRITY_FAILURE)) throw error;
    return false;
  }
}

/** Whether `loadWasm()` has loaded the AssemblyScript module. */
export function isWasmLoaded(): boolean {
  return wasmLoader.isLoaded();
}

/**
 * Lazy module loader for `@danielsimonjr/fourjs-*` packages.
 *
 * In Node.js, defers loading FourJS geometry, scene, materials, and rendering
 * backends (~700 ms–1.25 s cold load) until a 3D scene, SVG projection, or 3D
 * export is actually invoked, keeping non-3D Workbench startup lightweight.
 * In Chromium (`renderer.mts`), `fourjs-loader.browser.mts` registers the
 * bundled browser modules via {@link registerFourJsModules}.
 */
import type * as FourGeometry from '@danielsimonjr/fourjs-geometry';
import type * as FourMaterials from '@danielsimonjr/fourjs-materials';
import type * as FourMath from '@danielsimonjr/fourjs-math';
import type * as FourRender from '@danielsimonjr/fourjs-render';
import type * as FourRenderCanvas from '@danielsimonjr/fourjs-render-canvas';
import type * as FourRenderSvg from '@danielsimonjr/fourjs-render-svg';
import type * as FourRenderWebgl from '@danielsimonjr/fourjs-render-webgl';
import type * as FourRenderWebgpu from '@danielsimonjr/fourjs-render-webgpu';
import type * as FourScene from '@danielsimonjr/fourjs-scene';

interface NodeModuleBuiltin {
  createRequire(filename: string | URL): (id: string) => unknown;
}

interface NodeUrlBuiltin {
  fileURLToPath(url: string | URL): string;
}

const cache = new Map<string, unknown>();
let cachedRequire: ((id: string) => unknown) | undefined;
let cachedFileURLToPath: ((url: string | URL) => string) | undefined;

/** Register pre-bundled browser FourJS modules so synchronous getters work in Chromium. */
export function registerFourJsModules(modules: Readonly<Record<string, unknown>>): void {
  for (const [specifier, mod] of Object.entries(modules)) {
    cache.set(specifier, mod);
  }
}

function loadSync<T>(specifier: string): T {
  const hit = cache.get(specifier);
  if (hit !== undefined) return hit as T;
  if (!cachedRequire || !cachedFileURLToPath) {
    const getBuiltin: unknown =
      typeof process !== 'undefined' ? Reflect.get(process, 'getBuiltinModule') : undefined;
    if (typeof getBuiltin !== 'function') {
      throw new Error(`FourJS module "${specifier}" is not registered in this runtime.`);
    }
    const modBuiltin = (getBuiltin as (name: string) => unknown)(
      'node:module'
    ) as NodeModuleBuiltin;
    const urlBuiltin = (getBuiltin as (name: string) => unknown)('node:url') as NodeUrlBuiltin;
    cachedRequire = modBuiltin.createRequire(import.meta.url);
    cachedFileURLToPath = urlBuiltin.fileURLToPath;
  }
  const resolved = cachedFileURLToPath(import.meta.resolve(specifier));
  const mod = cachedRequire(resolved) as T;
  cache.set(specifier, mod);
  return mod;
}

/** Lazily load `@danielsimonjr/fourjs-geometry`. */
export function fourGeometry(): typeof FourGeometry {
  return loadSync<typeof FourGeometry>('@danielsimonjr/fourjs-geometry');
}

/** Lazily load `@danielsimonjr/fourjs-materials`. */
export function fourMaterials(): typeof FourMaterials {
  return loadSync<typeof FourMaterials>('@danielsimonjr/fourjs-materials');
}

/** Lazily load `@danielsimonjr/fourjs-math`. */
export function fourMath(): typeof FourMath {
  return loadSync<typeof FourMath>('@danielsimonjr/fourjs-math');
}

/** Lazily load `@danielsimonjr/fourjs-render`. */
export function fourRender(): typeof FourRender {
  return loadSync<typeof FourRender>('@danielsimonjr/fourjs-render');
}

/** Lazily load `@danielsimonjr/fourjs-scene`. */
export function fourScene(): typeof FourScene {
  return loadSync<typeof FourScene>('@danielsimonjr/fourjs-scene');
}

/** Lazily load `@danielsimonjr/fourjs-render-svg`. */
export function fourRenderSvg(): typeof FourRenderSvg {
  return loadSync<typeof FourRenderSvg>('@danielsimonjr/fourjs-render-svg');
}

/** Lazily load `@danielsimonjr/fourjs-render-canvas` asynchronously. */
export async function fourRenderCanvasAsync(): Promise<typeof FourRenderCanvas> {
  const hit = cache.get('@danielsimonjr/fourjs-render-canvas');
  if (hit !== undefined) return hit as typeof FourRenderCanvas;
  const mod = await import('@danielsimonjr/fourjs-render-canvas');
  cache.set('@danielsimonjr/fourjs-render-canvas', mod);
  return mod;
}

/** Lazily load `@danielsimonjr/fourjs-render-webgl` asynchronously. */
export async function fourRenderWebglAsync(): Promise<typeof FourRenderWebgl> {
  const hit = cache.get('@danielsimonjr/fourjs-render-webgl');
  if (hit !== undefined) return hit as typeof FourRenderWebgl;
  const mod = await import('@danielsimonjr/fourjs-render-webgl');
  cache.set('@danielsimonjr/fourjs-render-webgl', mod);
  return mod;
}

/** Lazily load `@danielsimonjr/fourjs-render-webgpu` asynchronously. */
export async function fourRenderWebgpuAsync(): Promise<typeof FourRenderWebgpu> {
  const hit = cache.get('@danielsimonjr/fourjs-render-webgpu');
  if (hit !== undefined) return hit as typeof FourRenderWebgpu;
  const mod = await import('@danielsimonjr/fourjs-render-webgpu');
  cache.set('@danielsimonjr/fourjs-render-webgpu', mod);
  return mod;
}

/** Lazily load `@danielsimonjr/fourjs-render-svg` asynchronously. */
export async function fourRenderSvgAsync(): Promise<typeof FourRenderSvg> {
  const hit = cache.get('@danielsimonjr/fourjs-render-svg');
  if (hit !== undefined) return hit as typeof FourRenderSvg;
  const mod = await import('@danielsimonjr/fourjs-render-svg');
  cache.set('@danielsimonjr/fourjs-render-svg', mod);
  return mod;
}

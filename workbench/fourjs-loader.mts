/**
 * Lazy module loader for `@danielsimonjr/fourjs/*` subpaths in Node.js.
 *
 * Defers loading FourJS geometry, scene, materials, and rendering backends
 * (~700 ms–1.25 s cold load) until a 3D scene, SVG projection, or 3D export is
 * actually invoked. Non-3D Workbench startup (`DesktopHost`, `index.js`, `main.mjs`)
 * pays zero FourJS import cost.
 */
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import type * as FourGeometry from '@danielsimonjr/fourjs/geometry';
import type * as FourMaterials from '@danielsimonjr/fourjs/materials';
import type * as FourMath from '@danielsimonjr/fourjs/math';
import type * as FourRender from '@danielsimonjr/fourjs/render';
import type * as FourRenderCanvas from '@danielsimonjr/fourjs/render-canvas';
import type * as FourRenderSvg from '@danielsimonjr/fourjs/render-svg';
import type * as FourRenderWebgl from '@danielsimonjr/fourjs/render-webgl';
import type * as FourRenderWebgpu from '@danielsimonjr/fourjs/render-webgpu';
import type * as FourScene from '@danielsimonjr/fourjs/scene';

const nodeRequire = createRequire(import.meta.url);
const cache = new Map<string, unknown>();

function loadSync<T>(specifier: string): T {
  const hit = cache.get(specifier);
  if (hit !== undefined) return hit as T;
  const resolved = fileURLToPath(import.meta.resolve(specifier));
  const mod = nodeRequire(resolved) as T;
  cache.set(specifier, mod);
  return mod;
}

/** Lazily load `@danielsimonjr/fourjs/geometry`. */
export function fourGeometry(): typeof FourGeometry {
  return loadSync<typeof FourGeometry>('@danielsimonjr/fourjs/geometry');
}

/** Lazily load `@danielsimonjr/fourjs/materials`. */
export function fourMaterials(): typeof FourMaterials {
  return loadSync<typeof FourMaterials>('@danielsimonjr/fourjs/materials');
}

/** Lazily load `@danielsimonjr/fourjs/math`. */
export function fourMath(): typeof FourMath {
  return loadSync<typeof FourMath>('@danielsimonjr/fourjs/math');
}

/** Lazily load `@danielsimonjr/fourjs/render`. */
export function fourRender(): typeof FourRender {
  return loadSync<typeof FourRender>('@danielsimonjr/fourjs/render');
}

/** Lazily load `@danielsimonjr/fourjs/scene`. */
export function fourScene(): typeof FourScene {
  return loadSync<typeof FourScene>('@danielsimonjr/fourjs/scene');
}

/** Lazily load `@danielsimonjr/fourjs/render-svg`. */
export function fourRenderSvg(): typeof FourRenderSvg {
  return loadSync<typeof FourRenderSvg>('@danielsimonjr/fourjs/render-svg');
}

/** Lazily load `@danielsimonjr/fourjs/render-canvas` asynchronously. */
export async function fourRenderCanvasAsync(): Promise<typeof FourRenderCanvas> {
  return import('@danielsimonjr/fourjs/render-canvas');
}

/** Lazily load `@danielsimonjr/fourjs/render-webgl` asynchronously. */
export async function fourRenderWebglAsync(): Promise<typeof FourRenderWebgl> {
  return import('@danielsimonjr/fourjs/render-webgl');
}

/** Lazily load `@danielsimonjr/fourjs/render-webgpu` asynchronously. */
export async function fourRenderWebgpuAsync(): Promise<typeof FourRenderWebgpu> {
  return import('@danielsimonjr/fourjs/render-webgpu');
}

/** Lazily load `@danielsimonjr/fourjs/render-svg` asynchronously. */
export async function fourRenderSvgAsync(): Promise<typeof FourRenderSvg> {
  return import('@danielsimonjr/fourjs/render-svg');
}

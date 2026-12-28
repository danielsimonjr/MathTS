/**
 * Browser-safe FourJS module loader substituted by `workbench/build.mjs`
 * when bundling `renderer.mts` for Chromium (`platform: 'browser'`).
 */
import * as FourGeometry from '@danielsimonjr/fourjs/geometry';
import * as FourMaterials from '@danielsimonjr/fourjs/materials';
import * as FourMath from '@danielsimonjr/fourjs/math';
import * as FourRender from '@danielsimonjr/fourjs/render';
import * as FourRenderCanvas from '@danielsimonjr/fourjs/render-canvas';
import * as FourRenderSvg from '@danielsimonjr/fourjs/render-svg';
import * as FourRenderWebgl from '@danielsimonjr/fourjs/render-webgl';
import * as FourRenderWebgpu from '@danielsimonjr/fourjs/render-webgpu';
import * as FourScene from '@danielsimonjr/fourjs/scene';

/** Return `@danielsimonjr/fourjs/geometry`. */
export function fourGeometry(): typeof FourGeometry {
  return FourGeometry;
}

/** Return `@danielsimonjr/fourjs/materials`. */
export function fourMaterials(): typeof FourMaterials {
  return FourMaterials;
}

/** Return `@danielsimonjr/fourjs/math`. */
export function fourMath(): typeof FourMath {
  return FourMath;
}

/** Return `@danielsimonjr/fourjs/render`. */
export function fourRender(): typeof FourRender {
  return FourRender;
}

/** Return `@danielsimonjr/fourjs/scene`. */
export function fourScene(): typeof FourScene {
  return FourScene;
}

/** Return `@danielsimonjr/fourjs/render-svg`. */
export function fourRenderSvg(): typeof FourRenderSvg {
  return FourRenderSvg;
}

/** Return `@danielsimonjr/fourjs/render-canvas`. */
export async function fourRenderCanvasAsync(): Promise<typeof FourRenderCanvas> {
  return FourRenderCanvas;
}

/** Return `@danielsimonjr/fourjs/render-webgl`. */
export async function fourRenderWebglAsync(): Promise<typeof FourRenderWebgl> {
  return FourRenderWebgl;
}

/** Return `@danielsimonjr/fourjs/render-webgpu`. */
export async function fourRenderWebgpuAsync(): Promise<typeof FourRenderWebgpu> {
  return FourRenderWebgpu;
}

/** Return `@danielsimonjr/fourjs/render-svg`. */
export async function fourRenderSvgAsync(): Promise<typeof FourRenderSvg> {
  return FourRenderSvg;
}

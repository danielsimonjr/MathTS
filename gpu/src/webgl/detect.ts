/**
 * WebGL2 detection and capability probing.
 *
 * WebGL2 is the GPU tier for environments without WebGPU. A WebGL2 context alone is
 * not enough for GPGPU work: results are rendered into floating-point textures, which
 * requires EXT_color_buffer_float (it makes R32F/RG32F colour-renderable). A context
 * without that extension is reported as unsupported, so callers fall back to the CPU
 * instead of rendering into an incomplete framebuffer.
 */

import type {
  WebGL2RenderingContext,
  WebGLContextAttributes,
  OffscreenCanvas,
  HTMLCanvasElement,
} from './webgl-types.js';

/** WebGL2 capability record. */
export interface WebGL2Capabilities {
  /** WebGL2 is present AND float render targets are supported. */
  supported: boolean;
  /** A WebGL2 context could be created (even if float rendering is missing). */
  webgl2: boolean;
  /** EXT_color_buffer_float is available. */
  colorBufferFloat: boolean;
  /** Largest texture dimension (MAX_TEXTURE_SIZE), 0 when unsupported. */
  maxTextureSize: number;
  /** Unmasked renderer string when the debug extension exposes it. */
  renderer: string | null;
  /** Unmasked vendor string when the debug extension exposes it. */
  vendor: string | null;
}

const UNSUPPORTED: WebGL2Capabilities = {
  supported: false,
  webgl2: false,
  colorBufferFloat: false,
  maxTextureSize: 0,
  renderer: null,
  vendor: null,
};

/** A canvas that can hand out a WebGL2 context. */
export type WebGL2Canvas = OffscreenCanvas | HTMLCanvasElement;

/** Create a 1x1 canvas for a WebGL2 context, preferring OffscreenCanvas. */
export function createWebGL2Canvas(): WebGL2Canvas | null {
  if (typeof OffscreenCanvas !== 'undefined') {
    return new OffscreenCanvas(1, 1);
  }
  if (typeof document !== 'undefined' && typeof document.createElement === 'function') {
    return document.createElement('canvas');
  }
  return null;
}

/** Context attributes shared by detection and the runtime context. */
export const WEBGL2_CONTEXT_ATTRIBUTES: WebGLContextAttributes = {
  alpha: false,
  antialias: false,
  depth: false,
  stencil: false,
  premultipliedAlpha: false,
  preserveDrawingBuffer: false,
  failIfMajorPerformanceCaveat: false,
};

/** Get a WebGL2 context from a canvas, or null. */
export function getWebGL2(
  canvas: WebGL2Canvas,
  attributes: WebGLContextAttributes = WEBGL2_CONTEXT_ATTRIBUTES
): WebGL2RenderingContext | null {
  try {
    const ctx: unknown = canvas.getContext('webgl2', attributes);
    if (!ctx || typeof (ctx as WebGL2RenderingContext).texStorage2D !== 'function') return null;
    return ctx as WebGL2RenderingContext;
  } catch {
    return null;
  }
}

/** Read capabilities from a live WebGL2 context. */
export function capabilitiesFromWebGL2(gl: WebGL2RenderingContext): WebGL2Capabilities {
  const lost = gl.isContextLost();
  const colorBufferFloat = !lost && gl.getExtension('EXT_color_buffer_float') !== null;
  const debug = lost ? null : gl.getExtension('WEBGL_debug_renderer_info');
  const read = (pname: number): string | null => {
    const v: unknown = gl.getParameter(pname);
    return typeof v === 'string' ? v : null;
  };
  return {
    supported: !lost && colorBufferFloat,
    webgl2: !lost,
    colorBufferFloat,
    maxTextureSize: lost ? 0 : Number(gl.getParameter(gl.MAX_TEXTURE_SIZE)),
    renderer: debug ? read(debug.UNMASKED_RENDERER_WEBGL) : lost ? null : read(gl.RENDERER),
    vendor: debug ? read(debug.UNMASKED_VENDOR_WEBGL) : lost ? null : read(gl.VENDOR),
  };
}

let cached: WebGL2Capabilities | null = null;

/**
 * Probe WebGL2 + float render-target support. The probe context is released
 * immediately (WEBGL_lose_context) so detection never holds a live GL context;
 * browsers cap the number of simultaneous contexts.
 */
export function detectWebGL2Capabilities(): WebGL2Capabilities {
  if (cached) return cached;
  const canvas = createWebGL2Canvas();
  if (!canvas) return UNSUPPORTED;
  const gl = getWebGL2(canvas);
  if (!gl) {
    cached = UNSUPPORTED;
    return cached;
  }
  const caps = capabilitiesFromWebGL2(gl);
  gl.getExtension('WEBGL_lose_context')?.loseContext();
  cached = caps;
  return caps;
}

/** Whether WebGL2 with float render targets is available. */
export function hasWebGL2(): boolean {
  return detectWebGL2Capabilities().supported;
}

/** Forget the cached probe (tests, or after a context loss). */
export function resetWebGL2AvailabilityCache(): void {
  cached = null;
}

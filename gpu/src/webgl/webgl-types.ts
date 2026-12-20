/**
 * WebGL2 and canvas handle types of the published `@danielsimonjr/mathts-gpu/webgl` declarations.
 *
 * `WebGL2RenderingContext`, `WebGLTexture`, `OffscreenCanvas`, ... are DOM globals. A declaration
 * file that names them fails in a consumer with no DOM lib (`skipLibCheck: false`), which the
 * no-node packed-consumer gate checks. Like `../webgpu-types.ts`, each type here is an alias:
 * the DOM global when the compiling project declares it, otherwise the `*Shape` declared here.
 */

/** The instance type of the global `Key`, or `Shape` when the project declares no such global. */
type GlobalInstance<Key extends string, Shape> = typeof globalThis extends {
  [K in Key]: { prototype: infer Instance };
}
  ? Instance
  : Shape;

/** A WebGL object handle (texture, framebuffer, program, shader, vertex array). */
export interface WebGLObjectShape {
  readonly __webglObject?: never;
}

/** The subset of `WebGL2RenderingContext` the runtime calls. */
export interface WebGL2RenderingContextShape {
  readonly VERTEX_SHADER: number;
  readonly FRAGMENT_SHADER: number;
  readonly COMPILE_STATUS: number;
  readonly LINK_STATUS: number;
  readonly TEXTURE_2D: number;
  readonly TEXTURE0: number;
  readonly FRAMEBUFFER: number;
  readonly COLOR_ATTACHMENT0: number;
  readonly FRAMEBUFFER_COMPLETE: number;
  readonly R32F: number;
  readonly RG32F: number;
  readonly RED: number;
  readonly RG: number;
  readonly RGBA: number;
  readonly FLOAT: number;
  readonly TRIANGLES: number;
  readonly MAX_TEXTURE_SIZE: number;
  readonly RENDERER: number;
  readonly VENDOR: number;
  readonly TEXTURE_MIN_FILTER: number;
  readonly TEXTURE_MAG_FILTER: number;
  readonly TEXTURE_WRAP_S: number;
  readonly TEXTURE_WRAP_T: number;
  readonly NEAREST: number;
  readonly CLAMP_TO_EDGE: number;
  readonly BLEND: number;
  readonly DEPTH_TEST: number;
  readonly SCISSOR_TEST: number;
  readonly DITHER: number;
  isContextLost(): boolean;
  getExtension(name: string): unknown;
  getParameter(pname: number): unknown;
}

/** A canvas that can hand out a rendering context. */
export interface CanvasShape {
  getContext(contextId: string, options?: unknown): unknown;
}

/** Attributes passed to `canvas.getContext('webgl2', attributes)`. */
export interface WebGLContextAttributesShape {
  alpha?: boolean;
  antialias?: boolean;
  depth?: boolean;
  stencil?: boolean;
  premultipliedAlpha?: boolean;
  preserveDrawingBuffer?: boolean;
  failIfMajorPerformanceCaveat?: boolean;
}

/** A WebGL2 rendering context: the DOM global when declared, otherwise `WebGL2RenderingContextShape`. */
export type WebGL2RenderingContext = GlobalInstance<
  'WebGL2RenderingContext',
  WebGL2RenderingContextShape
>;
/** A WebGL texture handle: the DOM global when declared, otherwise `WebGLObjectShape`. */
export type WebGLTexture = GlobalInstance<'WebGLTexture', WebGLObjectShape>;
/** A WebGL framebuffer handle: the DOM global when declared, otherwise `WebGLObjectShape`. */
export type WebGLFramebuffer = GlobalInstance<'WebGLFramebuffer', WebGLObjectShape>;
/** A WebGL program handle: the DOM global when declared, otherwise `WebGLObjectShape`. */
export type WebGLProgram = GlobalInstance<'WebGLProgram', WebGLObjectShape>;
/** A WebGL shader handle: the DOM global when declared, otherwise `WebGLObjectShape`. */
export type WebGLShader = GlobalInstance<'WebGLShader', WebGLObjectShape>;
/** A WebGL vertex array object handle: the DOM global when declared, otherwise `WebGLObjectShape`. */
export type WebGLVertexArrayObject = GlobalInstance<'WebGLVertexArrayObject', WebGLObjectShape>;
/** An offscreen canvas: the DOM global when declared, otherwise `CanvasShape`. */
export type OffscreenCanvas = GlobalInstance<'OffscreenCanvas', CanvasShape>;
/** A DOM canvas element: the DOM global when declared, otherwise `CanvasShape`. */
export type HTMLCanvasElement = GlobalInstance<'HTMLCanvasElement', CanvasShape>;
/** WebGL context attributes: the DOM global when declared, otherwise `WebGLContextAttributesShape`. */
export type WebGLContextAttributes = GlobalInstance<
  'WebGLContextAttributes',
  WebGLContextAttributesShape
>;

/** An event target (the canvas), or a minimal shape without the DOM lib. */
export interface EventTargetShape {
  addEventListener?(type: string, listener: (event: EventShape) => void): void;
  removeEventListener?(type: string, listener: (event: EventShape) => void): void;
}

/** A DOM event, or a minimal shape without the DOM lib. */
export interface EventShape {
  preventDefault(): void;
}

/** The canvas as an event target: the DOM global when declared, otherwise `EventTargetShape`. */
export type CanvasEventTarget = GlobalInstance<'EventTarget', EventTargetShape>;
/** A canvas event: the DOM global when declared, otherwise `EventShape`. */
export type CanvasEvent = GlobalInstance<'Event', EventShape>;

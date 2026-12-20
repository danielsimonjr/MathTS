/**
 * Each `*Shape` interface of the published `@danielsimonjr/mathts-gpu/webgl` declarations is a
 * subset of its DOM global type.
 *
 * A WebGL2 or canvas handle type of this package is the DOM global type when the compiling
 * project has the DOM lib, and the `*Shape` interface when it has not (see
 * `src/webgl/webgl-types.ts`). Code that a consumer without the DOM lib writes against a shape
 * must also compile for a consumer with the DOM lib. The assignments below prove it: the base
 * tsconfig includes the DOM lib, so `WebGL2RenderingContext` and the other bare names here are
 * the real DOM types. A shape that names a member the real type lacks, or types it differently,
 * fails `bun run typecheck`.
 */
import { describe, expect, it } from 'vitest';
import type {
  CanvasShape,
  EventShape,
  EventTargetShape,
  WebGL2RenderingContextShape,
  WebGLContextAttributesShape,
  WebGLObjectShape,
} from '../src/webgl/webgl-types.js';

declare const gl: WebGL2RenderingContext;
declare const texture: WebGLTexture;
declare const framebuffer: WebGLFramebuffer;
declare const program: WebGLProgram;
declare const shader: WebGLShader;
declare const vao: WebGLVertexArrayObject;
declare const offscreen: OffscreenCanvas;
declare const canvas: HTMLCanvasElement;
declare const attributes: WebGLContextAttributes;
declare const target: EventTarget;
declare const event: Event;

/** Never called: the body exists to be type-checked. */
function realHandlesAreShapes(): void {
  const shapes: unknown[] = [
    gl satisfies WebGL2RenderingContextShape,
    texture satisfies WebGLObjectShape,
    framebuffer satisfies WebGLObjectShape,
    program satisfies WebGLObjectShape,
    shader satisfies WebGLObjectShape,
    vao satisfies WebGLObjectShape,
    offscreen satisfies CanvasShape,
    canvas satisfies CanvasShape,
    attributes satisfies WebGLContextAttributesShape,
    target satisfies EventTargetShape,
    event satisfies EventShape,
  ];
  void shapes;
}

describe('WebGL2 shapes', () => {
  it('every real handle type is assignable to its shape (compile-time check)', () => {
    expect(typeof realHandlesAreShapes).toBe('function');
  });
});

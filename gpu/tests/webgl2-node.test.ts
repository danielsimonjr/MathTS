/**
 * WebGL2 backend — Node behaviour. Node has no WebGL2, so every entry point must
 * degrade quietly: detection reports unsupported, backend creation returns null,
 * and backend selection resolves to 'cpu' unless WebGPU exists.
 */
import { describe, it, expect, afterEach } from 'vitest';
import * as W from '../src/webgl/index.js';

describe('WebGL2 detection in Node', () => {
  it('reports unsupported without throwing', () => {
    const caps = W.detectWebGL2Capabilities();
    expect(caps.supported).toBe(false);
    expect(caps.webgl2).toBe(false);
    expect(caps.maxTextureSize).toBe(0);
    expect(W.hasWebGL2()).toBe(false);
    W.resetWebGL2AvailabilityCache();
    expect(W.hasWebGL2()).toBe(false);
  });

  it('context initialize() resolves false with status unavailable', () => {
    const ctx = new W.WebGL2Context();
    expect(ctx.status).toBe('uninitialized');
    expect(ctx.initialize()).toBe(false);
    expect(ctx.status).toBe('unavailable');
    expect(ctx.isReady).toBe(false);
    expect(() => ctx.getGL()).toThrow(W.WebGL2ContextLostError);
    ctx.dispose();
    expect(ctx.status).toBe('disposed');
    ctx.dispose(); // idempotent
    expect(ctx.initialize()).toBe(false);
  });

  it('backend creation returns null and the shared backend is null', () => {
    expect(W.WebGL2Backend.create()).toBeNull();
    expect(W.getWebGL2Backend()).toBeNull();
    W.disposeWebGL2Backend();
  });
});

describe('GPU backend selection in Node', () => {
  afterEach(() => W.setGpuBackendPreference('auto'));

  it('auto resolves to cpu when neither GPU tier exists', async () => {
    expect(await W.resolveGpuBackend()).toBe('cpu');
    expect(await W.availableGpuBackends()).toEqual(['cpu']);
  });

  it('explicit preferences never pick an unavailable tier', async () => {
    expect(await W.resolveGpuBackend({ prefer: 'webgl2' })).toBe('cpu');
    expect(await W.resolveGpuBackend({ prefer: 'webgpu' })).toBe('cpu');
    expect(await W.resolveGpuBackend({ prefer: 'cpu' })).toBe('cpu');
  });

  it('process-wide preference is stored and validated', async () => {
    expect(W.getGpuBackendPreference()).toBe('auto');
    W.setGpuBackendPreference('cpu');
    expect(W.getGpuBackendPreference()).toBe('cpu');
    expect(await W.resolveGpuBackend()).toBe('cpu');
    expect(() => W.setGpuBackendPreference('opengl' as W.GpuBackendPreference)).toThrow(TypeError);
  });
});

describe('WebGL2 kernel catalogue', () => {
  it('matches the functions WebGPU element-wise op set', () => {
    expect([...W.WEBGL2_ELEMENTWISE_OPS].sort()).toEqual(
      [
        'abs',
        'sin',
        'cos',
        'tan',
        'exp',
        'atan',
        'sinh',
        'tanh',
        'log',
        'log2',
        'log10',
        'atanh',
        'sec',
        'csc',
        'cot',
      ].sort()
    );
    expect(W.isWebGL2ElementwiseOp('sin')).toBe(true);
    expect(W.isWebGL2ElementwiseOp('expm1')).toBe(false);
    expect(W.isWebGL2ElementwiseOp('toString')).toBe(false);
  });
});

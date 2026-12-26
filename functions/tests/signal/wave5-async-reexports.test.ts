/**
 * Wave 5 (#1803): `@danielsimonjr/mathts-signal` implements the WebGPU async signal surfaces
 * (`fft2dAsync`, `convolveAsync`, `correlateAsync`) as the very same bindings that
 * `@danielsimonjr/mathts-functions` re-exports. Behaviour is covered by
 * `functions/tests/gpu-kernels/wave5-webgpu-async.test.ts`.
 */
import { describe, expect, it } from 'vitest';
import * as FunctionsPkg from '../../src/index.js';
import * as SignalPkg from '@danielsimonjr/mathts-signal';

describe('Wave 5 async signal re-exports (#1803)', () => {
  it('re-exports the identical fft2dAsync binding', () => {
    expect(typeof SignalPkg.fft2dAsync).toBe('function');
    expect(SignalPkg.fft2dAsync).toBe(FunctionsPkg.fft2dAsync);
  });

  it('re-exports the identical convolveAsync and correlateAsync bindings', () => {
    expect(typeof SignalPkg.convolveAsync).toBe('function');
    expect(SignalPkg.convolveAsync).toBe(FunctionsPkg.convolveAsync);
    expect(SignalPkg.correlateAsync).toBe(FunctionsPkg.correlateAsync);
  });
});

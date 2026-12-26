import { isDeterministic } from '@danielsimonjr/mathts-core';
import { createGpuDispatch } from '@danielsimonjr/mathts-gpu/internal';
export type { GpuConvolveOptions, GpuFftOptions } from '@danielsimonjr/mathts-gpu/internal';
export const { fftGpuDispatch, fft2dGpuDispatch, convolveGpuDispatch, implicitGpuAllowed } =
  createGpuDispatch(isDeterministic);

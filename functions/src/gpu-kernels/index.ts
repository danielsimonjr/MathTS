/** Bind implicit GPU dispatch to this consumer's core instance. */
import { isDeterministic } from '@danielsimonjr/mathts-core';
import { createGpuDispatch } from '@danielsimonjr/mathts-gpu/internal';
export * from '@danielsimonjr/mathts-gpu/internal';

const dispatch = createGpuDispatch(isDeterministic);
export const implicitGpuAllowed = dispatch.implicitGpuAllowed;
export const fftGpuDispatch = dispatch.fftGpuDispatch;
export const fft2dGpuDispatch = dispatch.fft2dGpuDispatch;
export const convolveGpuDispatch = dispatch.convolveGpuDispatch;
export const elementwiseChainGpuDispatch = dispatch.elementwiseChainGpuDispatch;
export const elementwiseChainReduceGpuDispatch = dispatch.elementwiseChainReduceGpuDispatch;

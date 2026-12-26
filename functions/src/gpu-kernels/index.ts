/** Bind implicit GPU dispatch to this consumer's core instance. */
import { isDeterministic } from '@danielsimonjr/mathts-core';
import { createGpuDispatch } from '@danielsimonjr/mathts-gpu/internal';
export * from '@danielsimonjr/mathts-gpu/internal';

/** Deterministic-aware adapters bound to the same core instance as the caller. */
export const {
  implicitGpuAllowed,
  fftGpuDispatch,
  fft2dGpuDispatch,
  convolveGpuDispatch,
  elementwiseChainGpuDispatch,
  elementwiseChainReduceGpuDispatch,
} = createGpuDispatch(isDeterministic);

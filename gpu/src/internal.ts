/** GPU dispatchers shared by domain packages. Keep the foundation independent of core. */
import { convolveGpuDispatch } from './dispatch/convolution-gpu.js';
import { fftGpuDispatch, fft2dGpuDispatch } from './dispatch/fft-gpu.js';
import {
  elementwiseChainGpuDispatch,
  elementwiseChainReduceGpuDispatch,
} from './dispatch/elementwise-gpu.js';
import { implicitGpuAllowed } from './dispatch/implicit.js';

export {
  resetGpuConvolution,
  CONVOLVE_GPU_MIN_ELEMENTS,
  type GpuConvolveOptions,
} from './dispatch/convolution-gpu.js';
export { resetGpuFft, type GpuFftOptions, type GpuFftResult } from './dispatch/fft-gpu.js';
export {
  resetGpuElementwise,
  isGpuChainSupported,
  reduceNumbers,
  GPU_ELEMENTWISE_OPS,
  GPU_REDUCE_OPS,
  type GpuChainOptions,
  type GpuReduceOp,
  type GpuElementwiseOp,
} from './dispatch/elementwise-gpu.js';

/**
 * Bind a caller's live deterministic-mode check. Decline implicit f32 routes
 * before acquiring the shared queue. Explicit GPU operations bypass this layer.
 */
export function createGpuDispatch(isDeterministic: () => boolean) {
  function guard<A extends unknown[], R>(dispatch: (...args: A) => Promise<R | null>) {
    return (...args: A): Promise<R | null> =>
      isDeterministic() ? Promise.resolve(null) : dispatch(...args);
  }
  return {
    implicitGpuAllowed: (options?: { gpu?: boolean }) =>
      !isDeterministic() && implicitGpuAllowed(options),
    convolveGpuDispatch: guard(convolveGpuDispatch),
    fftGpuDispatch: guard(fftGpuDispatch),
    fft2dGpuDispatch: guard(fft2dGpuDispatch),
    elementwiseChainGpuDispatch: guard(elementwiseChainGpuDispatch),
    elementwiseChainReduceGpuDispatch: guard(elementwiseChainReduceGpuDispatch),
  };
}

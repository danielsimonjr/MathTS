import { fftFrameInPlace } from '../numeric-kernels/fft-core.js';
import { transferBuffer } from './transfer.js';
import type { TransferDescriptor } from '../pool-types.js';

// =============================================================================
// FFT Operations
// =============================================================================

/**
 * Compute a batch of independent radix-2 FFTs.
 *
 * `realBuffer` / `imagBuffer` each hold `frameCount` concatenated frames of
 * `frameLength` Float64 samples (`frameLength` must be a power of two). Each
 * frame is FFT'd independently. The result is returned as a single ArrayBuffer
 * of `2 * frameCount * frameLength` Float64 values: the transformed real parts
 * for all frames followed by the transformed imaginary parts for all frames.
 *
 * This kernel is the worker side of `MathWorkerPool.fftBatch` — it parallelizes
 * the embarrassingly-parallel FFT batches in `spectrogram` and `fft2d`.
 */
export function fftBatchChunk(
  realBuffer: ArrayBuffer,
  imagBuffer: ArrayBuffer,
  frameCount: number,
  frameLength: number,
  inverse: boolean
): ArrayBuffer | TransferDescriptor<ArrayBuffer> {
  const real = new Float64Array(realBuffer.slice(0));
  const imag = new Float64Array(imagBuffer.slice(0));

  for (let f = 0; f < frameCount; f++) {
    fftFrameInPlace(real, imag, f * frameLength, frameLength, inverse);
  }

  const total = frameCount * frameLength;
  const out = new Float64Array(total * 2);
  out.set(real.subarray(0, total), 0);
  out.set(imag.subarray(0, total), total);
  return transferBuffer(out.buffer);
}

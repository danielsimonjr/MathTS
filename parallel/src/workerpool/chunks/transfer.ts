import { Transfer, type TransferDescriptor } from '../pool-types.js';

/**
 * Hand a freshly allocated result buffer back to the caller by transfer (zero-copy) instead
 * of structured clone. Only for buffers the kernel created itself: the transfer detaches them.
 * The return type is the `Transfer` descriptor that workerpool unwraps on the pool side;
 * the caller of the worker method receives the `ArrayBuffer` it carries.
 */
export function transferBuffer(buffer: ArrayBuffer): TransferDescriptor<ArrayBuffer> {
  return new Transfer(buffer, [buffer]);
}

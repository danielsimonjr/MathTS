import { Transfer } from 'workerpool';

/**
 * Hand a freshly allocated result buffer back to the caller by transfer (zero-copy) instead
 * of structured clone. Only for buffers the kernel created itself: the transfer detaches them.
 * The declared type stays `ArrayBuffer` because that is what the caller receives.
 */
export function transferBuffer(buffer: ArrayBuffer): ArrayBuffer {
  return new Transfer(buffer, [buffer]) as unknown as ArrayBuffer;
}

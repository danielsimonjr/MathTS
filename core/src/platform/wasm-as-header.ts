/**
 * AssemblyScript managed ArrayBuffer + typed-array header allocation.
 *
 * Shared by `functions` WASM bridges and `matrix` AS backend allocation.
 * Exported only from `@danielsimonjr/mathts-core/internal`.
 */

import type { WasmMemoryHandle } from './platform-types.js';

/** The AssemblyScript runtime exports that header allocation uses. */
export interface AsHeaderRuntime {
  __new(size: number, id: number): number;
  __pin(ptr: number): number;
  memory: WasmMemoryHandle;
}

/** Largest byte length safely representable as a signed 32-bit AssemblyScript ArrayBuffer size. */
const MAX_AS_BYTE_LENGTH = 0x7fffffff;

/** Pin a data buffer and write the 12-byte AS typed-array header. */
export function allocAsHeader(
  mod: AsHeaderRuntime,
  byteLength: number,
  typeId: number
): { headerPtr: number; bufferPtr: number } {
  if (!Number.isInteger(byteLength) || byteLength < 0 || byteLength > MAX_AS_BYTE_LENGTH) {
    throw new RangeError(
      `allocAsHeader: byteLength must be an integer in [0, ${MAX_AS_BYTE_LENGTH}] (got ${byteLength})`
    );
  }
  const bufferPtr = mod.__pin(mod.__new(byteLength, 1)) >>> 0;
  const headerPtr = mod.__new(12, typeId) >>> 0;
  mod.__pin(headerPtr);
  const dv = new DataView(mod.memory.buffer);
  dv.setUint32(headerPtr + 0, bufferPtr, true);
  dv.setUint32(headerPtr + 4, bufferPtr, true);
  dv.setUint32(headerPtr + 8, byteLength, true);
  return { headerPtr, bufferPtr };
}

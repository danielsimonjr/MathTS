import { describe, it, expect, beforeEach } from 'vitest';
import { ensureWasmScratch, resetElementwiseScratch } from '../../src/platform/wasm-elementwise.js';
import { registerWasmScratchAllocator } from '../../src/platform/wasm-loader.js';

/**
 * Pointer-ABI scratch is allocated through AssemblyScript `__new` and pinned so the
 * region stays live while kernels run. Growing the region replaces that buffer; the
 * previous pin must be released or the live pin count grows with every larger request.
 */

function makeManagedMemory(): {
  memory: WebAssembly.Memory;
  pinned: Set<number>;
  pinCount: () => number;
  unpinCount: () => number;
} {
  const memory = new WebAssembly.Memory({ initial: 1, maximum: 32 });
  const pinned = new Set<number>();
  let pins = 0;
  let unpins = 0;
  let next = 16;

  const exports = {
    memory,
    __new(size: number, _id: number): number {
      const ptr = next;
      next += (Math.max(size, 1) + 15) & ~15;
      while (next > memory.buffer.byteLength) memory.grow(1);
      return ptr;
    },
    __pin(ptr: number): number {
      pinned.add(ptr);
      pins += 1;
      return ptr;
    },
    __unpin(ptr: number): void {
      pinned.delete(ptr);
      unpins += 1;
    },
  };
  registerWasmScratchAllocator(exports);
  return {
    memory,
    pinned,
    pinCount: () => pins,
    unpinCount: () => unpins,
  };
}

describe('WASM scratch pin lifetime', () => {
  beforeEach(() => {
    resetElementwiseScratch();
  });

  it('keeps the live pin count bounded when scratch grows repeatedly', () => {
    const { memory, pinned, pinCount, unpinCount } = makeManagedMemory();
    const sizes = [16, 64, 256, 1024, 4096, 16384, 65536];

    for (const need of sizes) {
      const ptr = ensureWasmScratch(memory, need);
      expect(ptr).toBeGreaterThan(0);
      expect(pinned.size).toBe(1);
      expect(pinned.has(ptr)).toBe(true);
    }

    expect(pinCount()).toBe(sizes.length);
    expect(unpinCount()).toBe(sizes.length - 1);
    expect(pinned.size).toBe(1);

    resetElementwiseScratch();
    expect(pinned.size).toBe(0);
    expect(unpinCount()).toBe(sizes.length);
  });

  it('reuses a large enough scratch buffer without pinning again', () => {
    const { memory, pinned, pinCount, unpinCount } = makeManagedMemory();
    const first = ensureWasmScratch(memory, 1024);
    const second = ensureWasmScratch(memory, 256);
    expect(second).toBe(first);
    expect(pinCount()).toBe(1);
    expect(unpinCount()).toBe(0);
    expect(pinned.size).toBe(1);
  });
});

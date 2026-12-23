import { describe, it, expect } from 'vitest';
import { BufferPool } from '../src/BufferPool.js';
import type { GPUContext } from '../src/GPUContext.js';
import type { GPUBuffer } from '../src/webgpu-types.js';

interface MockBuffer extends GPUBuffer {
  destroyed: boolean;
}

function mockContext(): GPUContext {
  const ctx = {} as GPUContext;
  ctx.createBuffer = (size: number): GPUBuffer => {
    const buf: MockBuffer = {
      size,
      destroyed: false,
      destroy() {
        this.destroyed = true;
      },
    } as MockBuffer;
    return buf;
  };
  return ctx;
}

const stubContext = {} as GPUContext;

describe('BufferPool (headless)', () => {
  it('reports empty stats before any acquisition', () => {
    // autoEvict:false → no setInterval timer left dangling in the test run
    const pool = new BufferPool(stubContext, { autoEvict: false });
    const stats = pool.getStats();
    expect(stats.totalBuffers).toBe(0);
    expect(stats.inUseBuffers).toBe(0);
    expect(stats.cachedBuffers).toBe(0);
  });
});

describe('BufferPool cache eviction and size guards', () => {
  it('does not hand back a destroyed buffer after evictToSize', () => {
    const pool = new BufferPool(mockContext(), { autoEvict: false, maxCacheSize: 1024 });
    const usage = 128;
    const a = pool.acquire(256, usage, 'a') as MockBuffer;
    const b = pool.acquire(256, usage, 'b') as MockBuffer;
    const c = pool.acquire(256, usage, 'c') as MockBuffer;
    pool.release(a);
    pool.release(b);
    pool.release(c);
    pool.evictToSize(0);
    expect(pool.getStats().totalBuffers).toBe(0);
    expect(pool.getStats().currentCacheSize).toBe(0);
    const again = pool.acquire(256, usage, 'again') as MockBuffer;
    expect(again.destroyed).toBe(false);
    pool.destroy();
  });

  it('keeps currentCacheSize aligned with live pooled buffers after a partial eviction', () => {
    const pool = new BufferPool(mockContext(), { autoEvict: false, maxCacheSize: 1024 });
    const usage = 128;
    const bufs = Array.from(
      { length: 8 },
      (_, i) => pool.acquire(256, usage, 'b' + i) as MockBuffer
    );
    for (const buf of bufs) pool.release(buf);
    pool.evictToSize(1024);
    const stats = pool.getStats();
    expect(stats.currentCacheSize).toBeLessThanOrEqual(1024);
    expect(stats.totalBuffers).toBe(stats.cachedBuffers);
    for (const buf of bufs) {
      if (!buf.destroyed) {
        const reused = pool.acquire(256, usage, 'reuse') as MockBuffer;
        expect(reused.destroyed).toBe(false);
        pool.release(reused);
        break;
      }
    }
    pool.destroy();
  });

  it('enforces maxCacheSize on acquire by evicting unused buffers', () => {
    const pool = new BufferPool(mockContext(), { autoEvict: false, maxCacheSize: 512 });
    const usage = 128;
    const first = pool.acquire(256, usage, 'first');
    pool.release(first);
    const second = pool.acquire(256, usage, 'second');
    pool.release(second);
    pool.acquire(256, usage, 'third');
    expect(pool.getStats().currentCacheSize).toBeLessThanOrEqual(512);
    pool.destroy();
  });

  it('rejects non-finite, negative, and oversized acquire sizes', () => {
    const pool = new BufferPool(mockContext(), { autoEvict: false });
    for (const bad of [Infinity, -Infinity, NaN, -1, 0x100000001]) {
      expect(() => pool.acquire(bad, 128)).toThrow(RangeError);
    }
    pool.destroy();
  });
});

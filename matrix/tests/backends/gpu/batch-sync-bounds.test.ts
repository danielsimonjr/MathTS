import { describe, it, expect, beforeAll } from 'vitest';
import { BatchExecutor } from '../../../src/backends/gpu/BatchExecutor.js';
import { SyncManager } from '../../../src/backends/gpu/Sync.js';
import { BufferPool } from '@danielsimonjr/mathts-gpu';
import type { GPUBuffer, GPUContext } from '@danielsimonjr/mathts-gpu';

beforeAll(() => {
  (globalThis as Record<string, unknown>).GPUBufferUsage ??= {
    MAP_READ: 1,
    MAP_WRITE: 2,
    COPY_SRC: 4,
    COPY_DST: 8,
    UNIFORM: 64,
    STORAGE: 128,
  };
  (globalThis as Record<string, unknown>).GPUMapMode ??= { READ: 1 };
});

function mockBuffer(size: number): GPUBuffer {
  const buf = {} as GPUBuffer;
  Object.assign(buf, {
    size,
    destroy() {},
    mapAsync: () => Promise.resolve(),
    getMappedRange: (offset = 0, len?: number) => new ArrayBuffer(len ?? size - offset),
    unmap() {},
  });
  return buf;
}

function mockGpuContext(): GPUContext {
  const ctx = {} as GPUContext;
  ctx.createBuffer = (size: number) => mockBuffer(size);
  ctx.createStagingBuffer = (size: number) => mockBuffer(size);
  ctx.createCommandEncoder = () => {
    const encoder = {} as ReturnType<GPUContext['createCommandEncoder']>;
    const pass = {} as ReturnType<typeof encoder.beginComputePass>;
    pass.setPipeline = () => {};
    pass.setBindGroup = () => {};
    pass.dispatchWorkgroups = () => {};
    pass.end = () => {};
    encoder.beginComputePass = () => pass;
    encoder.copyBufferToBuffer = () => {};
    encoder.finish = () => ({}) as ReturnType<typeof encoder.finish>;
    return encoder;
  };
  ctx.submitCommands = () => {};
  ctx.writeBuffer = () => {};
  ctx.getDevice = () => {
    const device = {} as ReturnType<GPUContext['getDevice']>;
    Object.assign(device, {
      createBindGroup() {
        return {};
      },
      queue: { onSubmittedWorkDone: async () => {} },
    });
    return device;
  };
  return ctx;
}

describe('BatchExecutor uniform buffer lifetime', () => {
  it('returns per-operation uniform buffers to the pool after flush', async () => {
    const context = mockGpuContext();
    const pool = new BufferPool(context, { autoEvict: false });
    const shaders = {
      getRegisteredPipeline() {
        return {
          getBindGroupLayout() {
            return {};
          },
        };
      },
    };
    const exec = new BatchExecutor(context, shaders as never, pool, {
      autoFlush: false,
      waitForCompletion: false,
    });
    const dummy = context.createBuffer(16, 1, 'd');
    exec.add(dummy, dummy, dummy, { rows: 2, cols: 2 });
    exec.add(dummy, dummy, dummy, { rows: 2, cols: 2 });
    const result = await exec.flush();
    expect(result.success).toBe(true);
    await context.getDevice().queue.onSubmittedWorkDone();
    expect(pool.getStats().inUseBuffers).toBe(0);
    exec.add(dummy, dummy, dummy, { rows: 2, cols: 2 });
    await exec.flush();
    await context.getDevice().queue.onSubmittedWorkDone();
    expect(pool.getStats().inUseBuffers).toBe(0);
    expect(pool.getStats().cachedBuffers).toBeGreaterThan(0);
    pool.destroy();
  });
});

describe('SyncManager staging size rounding', () => {
  it('rounds sizes above 2^31 up to the next power of two instead of wrapping to 0', async () => {
    const created: Array<{ size: number }> = [];
    const context = {
      createStagingBuffer(size: number) {
        const buf = {
          size,
          mapAsync: () => Promise.resolve(),
          // Keep the mapped range tiny: the assertion is the allocated staging size.
          getMappedRange: () => new ArrayBuffer(4),
          unmap() {},
        };
        created.push(buf);
        return buf;
      },
      createCommandEncoder: () => ({ copyBufferToBuffer() {}, finish: () => ({}) }),
      submitCommands() {},
    };
    const sync = new SyncManager(context as never, {} as never);
    await sync.downloadDoubleBuffered({ size: 0x80000004 } as never, 0x80000004);
    expect(created[0]?.size).toBe(0x100000000);
  });

  it('matches the staging round-up loop for small and 32-bit boundary sizes', async () => {
    const created: number[] = [];
    const context = {
      createStagingBuffer(size: number) {
        created.push(size);
        return {
          size,
          mapAsync: () => Promise.resolve(),
          getMappedRange: () => new ArrayBuffer(4),
          unmap() {},
        };
      },
      createCommandEncoder: () => ({ copyBufferToBuffer() {}, finish: () => ({}) }),
      submitCommands() {},
    };
    const cases: Array<[number, number]> = [
      [0, 256],
      [1, 1],
      [2, 2],
      [3, 4],
      [2 ** 31, 2 ** 31],
      [2 ** 31 + 1, 2 ** 32],
      [2 ** 32 - 1, 2 ** 32],
      [2 ** 32, 2 ** 32],
    ];
    for (const [size, aligned] of cases) {
      created.length = 0;
      const sync = new SyncManager(context as never, {} as never);
      await sync.downloadDoubleBuffered({ size } as never, size);
      expect(created[0], String(size)).toBe(aligned);
    }
  });

  it('rejects staging sizes above 4 GiB', async () => {
    const context = {
      createStagingBuffer(size: number) {
        return {
          size,
          mapAsync: () => Promise.resolve(),
          getMappedRange: () => new ArrayBuffer(0),
          unmap() {},
        };
      },
      createCommandEncoder: () => ({ copyBufferToBuffer() {}, finish: () => ({}) }),
      submitCommands() {},
    };
    const sync = new SyncManager(context as never, {} as never);
    await expect(
      sync.downloadDoubleBuffered({ size: 0x100000001 } as never, 0x100000001)
    ).rejects.toThrow(RangeError);
  });
});

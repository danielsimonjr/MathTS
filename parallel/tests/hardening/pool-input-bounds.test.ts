import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createRequire } from 'node:module';
import { ComputePool } from '../../src/ComputePool.js';
import { WorkerPool } from '../../src/WorkerPool.js';
import { MathWorkerPool } from '../../src/workerpool/pool.js';
import { chunkTyped, chunkPairTyped } from '../../src/workerpool/numeric-kernels/chunk-typed.js';
import { calculateOptimalChunks, chunkFloat64Array } from '../../src/strategies/chunk.js';
import { sampleChunk } from '../../src/workerpool/chunks/distribution.js';
import { checkedShapeProduct } from '../../src/validate.js';
import {
  assertMatmulBuffers,
  matmulSequential,
} from '../../src/workerpool/numeric-kernels/matmul-sequential.js';

const require = createRequire(import.meta.url);

describe('vendored workerpool integer and method lookup', () => {
  it('rejects maxWorkers = Infinity', () => {
    const { pool } = require('../../vendored-workerpool/cjs/index.js') as {
      pool: (opts: { maxWorkers: number; minWorkers: number }) => {
        terminate: () => Promise<void>;
      };
    };
    expect(() => pool({ maxWorkers: Infinity, minWorkers: 0 })).toThrow(
      /maxWorkers must be an integer/
    );
  });

  it('does not dispatch Object.prototype method names', async () => {
    const { pool } = require('../../vendored-workerpool/cjs/index.js') as {
      pool: (
        script: string,
        opts: { maxWorkers: number; minWorkers: number }
      ) => {
        exec: (method: string, params: unknown[]) => Promise<unknown>;
        terminate: () => Promise<void>;
      };
    };
    const worker = new URL('../../dist/worker.js', import.meta.url).pathname;
    const p = pool(worker, { maxWorkers: 1, minWorkers: 1 });
    try {
      await expect(Promise.resolve(p.exec('toString', []))).rejects.toThrow(/Unknown method/);
      await expect(Promise.resolve(p.exec('hasOwnProperty', ['sumChunk']))).rejects.toThrow(
        /Unknown method/
      );
    } finally {
      await p.terminate();
    }
  });
});

describe('chunkTyped and chunk planning bounds', () => {
  it('rejects a non-positive chunk size instead of looping', () => {
    const data = Float64Array.from([1, 2, 3]);
    expect(() => chunkTyped(data, 0)).toThrow(/chunkSize/);
    expect(() => chunkTyped(data, -2)).toThrow(/chunkSize/);
    expect(() => chunkPairTyped(data, data, 0)).toThrow(/chunkSize/);
  });

  it('rejects unbounded chunk options', () => {
    expect(() => calculateOptimalChunks(10, { minChunkSize: 0, maxChunks: 4 })).toThrow(
      /minChunkSize/
    );
    expect(() =>
      calculateOptimalChunks(10, { targetChunkSize: 1e-9, maxChunks: Infinity })
    ).toThrow(/maxChunks/);
    expect(() => calculateOptimalChunks(10, { targetChunkSize: -1, maxChunks: 4 })).toThrow(
      /targetChunkSize/
    );
    expect(() => calculateOptimalChunks(10, { targetChunkSize: Infinity, maxChunks: 4 })).toThrow(
      /targetChunkSize/
    );
    expect(() => calculateOptimalChunks(10, { targetChunkSize: Number.NaN, maxChunks: 4 })).toThrow(
      /targetChunkSize/
    );
  });

  it('returns an empty plan for a zero-length array', () => {
    const plan = chunkFloat64Array(new Float64Array(0), { minChunkSize: 1, maxChunks: 2 });
    expect(plan.numChunks).toBe(0);
    expect(plan.chunks).toEqual([]);
  });
});

function sampleValues(result: ReturnType<typeof sampleChunk>): Float64Array {
  const buffer = result instanceof ArrayBuffer ? result : result.message;
  return new Float64Array(buffer);
}

describe('sampleChunk distribution parameters', () => {
  it('rejects a non-positive gamma shape instead of recursing', () => {
    expect(() => sampleChunk('gamma', [-1e6, 1], 1, 1)).toThrow(/positive finite/);
    expect(() => sampleChunk('gamma', [0, 1], 1, 1)).toThrow(/positive finite/);
    expect(() => sampleChunk('gamma', [Infinity, 1], 1, 1)).toThrow(/positive finite/);
    expect(() => sampleChunk('gamma', [Number.NaN, 1], 1, 1)).toThrow(/positive finite/);
  });

  it('rejects a non-integer sample count', () => {
    expect(() => sampleChunk('normal', [0, 1], 1, -1)).toThrow(/non-negative integer/);
    expect(() => sampleChunk('normal', [0, 1], 1, 1.5)).toThrow(/non-negative integer/);
    expect(() => sampleChunk('normal', [0, 1], 1, Number.NaN)).toThrow(/non-negative integer/);
    expect(() => sampleChunk('normal', [0, 1], 1, Infinity)).toThrow(/non-negative integer/);
  });

  it('returns an empty buffer for a zero sample count', () => {
    expect(sampleValues(sampleChunk('normal', [0, 1], 1, 0)).length).toBe(0);
  });

  it('draws finite samples from each supported distribution', () => {
    const cases: Array<[string, number[]]> = [
      ['normal', [0, 1]],
      ['gamma', [0.5, 1]],
      ['gamma', [2, 1]],
      ['beta', [2, 3]],
      ['studentT', [5]],
      ['exponential', [1.5]],
    ];
    for (const [name, params] of cases) {
      const values = sampleValues(sampleChunk(name, params, 7, 8));
      expect(values.length).toBe(8);
      expect(values.every((v) => Number.isFinite(v))).toBe(true);
    }
  });

  it('rejects an unknown distribution name', () => {
    expect(() => sampleChunk('uniform', [], 1, 2)).toThrow(/unknown distribution/);
  });
});

describe('ComputePool input bounds', () => {
  let pool: ComputePool;

  beforeAll(async () => {
    pool = new ComputePool({ maxWorkers: 2, thresholdElements: 1 });
    await pool.initialize();
  }, 60_000);

  afterAll(async () => {
    await pool.terminate();
  });

  it('rejects maxWorkers = Infinity at construction', () => {
    expect(() => new ComputePool({ maxWorkers: Infinity })).toThrow(/maxWorkers/);
    expect(() => new MathWorkerPool({ maxWorkers: Infinity })).toThrow(/maxWorkers/);
  });

  it('rejects negative transpose and matmul dimensions', async () => {
    await expect(pool.transpose(new Float64Array(6), -2, -3)).rejects.toThrow(/rows/);
    await expect(pool.matmul(new Float64Array(6), -2, -3, new Float64Array(6), -2)).rejects.toThrow(
      /aRows|integer/
    );
  });

  it('rejects a distanceMatrix points buffer that does not match n*dim', async () => {
    await expect(
      pool.distanceMatrix(new Float64Array(0), 4, 2, { forceSequential: true })
    ).rejects.toThrow(/points length/);
  });

  it('rejects tensordot operands that do not match their shapes', async () => {
    await expect(
      pool.tensordot(new Float64Array(0), [5, 1], new Float64Array(0), [1, 5], [1], [0], {
        forceSequential: true,
      })
    ).rejects.toThrow(/elements, expected/);
  });

  it('rejects a tensordot shape whose product is not a safe integer', async () => {
    await expect(
      pool.tensordot(
        new Float64Array(0),
        [Number.MAX_SAFE_INTEGER, 2],
        new Float64Array(1),
        [1],
        [0],
        [0],
        { forceSequential: true }
      )
    ).rejects.toThrow(/shape product/);
  });

  it('rejects a non-power-of-two fftBatch frame length', async () => {
    await expect(
      pool.fftBatch(Float64Array.from([1, 2, 3]), Float64Array.from([0, 0, 0]), 1, 3, false, {
        forceSequential: true,
      })
    ).rejects.toThrow(/power of two/);
  });

  it('rejects kendallTauPairs inputs of different lengths', async () => {
    await expect(
      pool.kendallTauPairs(Float64Array.from([1, 2, 3]), Float64Array.from([1, 2]), {
        forceSequential: true,
      })
    ).rejects.toThrow(/lengths must match/);
  });

  it('rejects a non-finite integrateFanOut workerCount', async () => {
    await expect(pool.integrateFanOut('(x) => x', 0, 1, Infinity, [0], [1])).rejects.toThrow(
      /workerCount/
    );
  });

  it('does not dispatch run or prototype names through exec', async () => {
    await expect(pool.exec('run', ['() => process.pid', []])).rejects.toThrow(/Unknown method/);
    await expect(pool.exec('toString', [])).rejects.toThrow(/Unknown method/);
  });
});

describe('shape product and sequential matmul bounds', () => {
  it('rejects a shape product that is not a safe integer', () => {
    expect(checkedShapeProduct('tensordot', [2, 3])).toBe(6);
    expect(() => checkedShapeProduct('tensordot', [Number.MAX_SAFE_INTEGER, 2])).toThrow(
      /shape product/
    );
    expect(() => checkedShapeProduct('tensordot', [-1])).toThrow(/shape/);
    expect(() => checkedShapeProduct('tensordot', [1.5])).toThrow(/shape/);
  });

  it('rejects non-integer or negative sequential matmul dimensions', () => {
    const a = new Float64Array(6);
    const b = new Float64Array(6);
    expect(() => assertMatmulBuffers(6, -2, 3, 6, 2)).toThrow(/dimensions/);
    expect(() => assertMatmulBuffers(6, 2, -3, 6, 2)).toThrow(/dimensions/);
    expect(() => assertMatmulBuffers(6, 2.5, 3, 6, 2)).toThrow(/dimensions/);
    expect(() => assertMatmulBuffers(6, 2, 3, 6, -2)).toThrow(/dimensions/);
    expect(() => assertMatmulBuffers(6, 2, 3, 6, 2.5)).toThrow(/dimensions/);
    expect(() => matmulSequential(a, -2, 3, b, 2)).toThrow(/dimensions/);
    expect(() => matmulSequential(a, 2, 3, b, Number.NaN)).toThrow(/dimensions/);
    expect(() => matmulSequential(a, Infinity, 3, b, 2)).toThrow(/dimensions/);
  });
});

describe('WorkerPool message handling', () => {
  class FakeWorker {
    public posted: { id: string }[] = [];
    postMessage(msg: { id: string }): void {
      this.posted.push(msg);
    }
    terminate(): void {}
  }

  let spawned: FakeWorker[] = [];

  class FakePool extends WorkerPool {
    get created(): FakeWorker[] {
      return spawned;
    }
    protected async createWorker(): Promise<FakeWorker> {
      const w = new FakeWorker();
      spawned.push(w);
      return w;
    }
  }

  const tick = (): Promise<void> => new Promise((resolve) => setTimeout(resolve, 0));

  it('ignores a null worker message', async () => {
    spawned = [];
    const pool = new FakePool('/* fake */', 1);
    await tick();
    expect(() => pool['handleWorkerMessage'](pool['workers'][0], null)).not.toThrow();
    pool.terminate();
  });

  it('ignores a worker message whose id is not a string', async () => {
    spawned = [];
    const pool = new FakePool('/* fake */', 1);
    await tick();
    const pending = pool.execute({ n: 1 });
    await tick();
    const id = pool.created[0].posted[0].id;
    pool['handleWorkerMessage'](pool.created[0], { id: 1, type: 'result', data: 'SPOOFED' });
    const raced = await Promise.race([pending.then((v) => v), tick().then(() => 'pending')]);
    expect(raced).toBe('pending');
    pool['handleWorkerMessage'](pool.created[0], { id, type: 'result', data: 'ok' });
    expect(await pending).toBe('ok');
    pool.terminate();
  });

  it('does not let another worker complete a task', async () => {
    spawned = [];
    const pool = new FakePool('/* fake */', 1);
    await tick();
    const pending = pool.execute({ n: 1 });
    await tick();
    const id = pool.created[0].posted[0].id;
    const stranger = new FakeWorker();
    pool['handleWorkerMessage'](stranger, { id, type: 'result', data: 'SPOOFED' });
    const raced = await Promise.race([pending.then((v) => v), tick().then(() => 'pending')]);
    expect(raced).toBe('pending');
    pool['handleWorkerMessage'](pool.created[0], { id, type: 'result', data: 'ok' });
    expect(await pending).toBe('ok');
    pool.terminate();
  });

  it('rejects a task whose worker posts an unknown message type', async () => {
    spawned = [];
    const pool = new FakePool('/* fake */', 1);
    await tick();
    const pending = pool.execute({ n: 1 });
    await tick();
    const id = pool.created[0].posted[0].id;
    pool['handleWorkerMessage'](pool.created[0], { id, type: 'bogus' });
    await expect(pending).rejects.toThrow(/message type/);
    expect(pool.activeTaskCount).toBe(0);
    pool.terminate();
  });

  it('releases the worker when postMessage throws', async () => {
    class BoomPool extends WorkerPool {
      protected async createWorker(): Promise<{ postMessage: () => void; terminate: () => void }> {
        return {
          postMessage() {
            throw new Error('post failed');
          },
          terminate() {},
        };
      }
    }
    const pool = new BoomPool('fake-script', 1);
    await tick();
    await expect(pool.execute({ n: 1 })).rejects.toThrow(/post failed/);
    expect(pool.activeTaskCount).toBe(0);
    pool.terminate();
  });
});

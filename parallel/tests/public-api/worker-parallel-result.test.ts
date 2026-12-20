import { describe, expect, test } from 'vitest';
import type { ParallelResult, WorkerParallelResult } from '../../src/index.js';

// The former `@danielsimonjr/mathts-workerpool` package published `ParallelResult<T>` with
// `workersUsed`. The merged package keeps that contract under `WorkerParallelResult<T>`.
describe('WorkerParallelResult', () => {
  test('keeps the workersUsed field of the former workerpool ParallelResult', () => {
    const pooled: WorkerParallelResult<number> = {
      result: 1,
      duration: 0,
      chunks: 1,
      parallelized: false,
      workersUsed: 2,
    };
    const widened: ParallelResult<number> = pooled;
    expect(pooled.workersUsed).toBe(2);
    expect(widened.result).toBe(1);
  });
});

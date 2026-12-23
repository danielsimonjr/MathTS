/**
 * `WorkerPool` with `{ workerType: 'process' }`: real child processes (#1649).
 */
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { WorkerPool } from '../../src/WorkerPool.js';

/** Answers with its process id; `'crash'` ends the process and `'hang'` never answers. */
const SCRIPT = `
process.on('message', ({ id, data }) => {
  if (data === 'crash') process.exit(3);
  if (data === 'hang') return;
  if (data === 'throw') return process.send({ id, type: 'error', error: 'bad task' });
  process.send({ id, type: 'result', data: { pid: process.pid, twice: data.map((v) => 2 * v) } });
});
process.on('disconnect', () => process.exit());
`;

interface Reply {
  readonly pid: number;
  readonly twice: Float64Array;
}

describe('WorkerPool with child processes', () => {
  let folder = '';
  let script = '';
  let pool: WorkerPool;

  beforeAll(() => {
    folder = mkdtempSync(join(tmpdir(), 'mathts-process-pool-'));
    script = join(folder, 'worker.mjs');
    writeFileSync(script, SCRIPT);
    pool = new WorkerPool(pathToFileURL(script).href, 2, { workerType: 'process' });
  });

  afterAll(async () => {
    await pool.terminate();
    rmSync(folder, { recursive: true, force: true });
  });

  it('runs tasks in other processes and keeps typed arrays', async () => {
    const replies = await Promise.all(
      [1, 2, 3, 4].map((v) => pool.execute<Float64Array, Reply>(Float64Array.of(v, Number.NaN)))
    );
    replies.forEach(({ pid, twice }, i) => {
      expect(pid).not.toBe(process.pid);
      // A process has its own realm, so the class is compared by name.
      expect(Object.prototype.toString.call(twice)).toBe('[object Float64Array]');
      expect([...twice]).toEqual([2 * (i + 1), Number.NaN]);
    });
    expect(new Set(replies.map(({ pid }) => pid)).size).toBeLessThanOrEqual(2);
    await expect(pool.execute('throw')).rejects.toThrow('bad task');
  }, 60_000);

  it('replaces a process that crashed or hangs', async () => {
    const quiet = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    try {
      await expect(pool.execute('crash')).rejects.toThrow(/process ended with code 3/);
      await expect(pool.execute('hang', undefined, 500)).rejects.toThrow(/timed out after 500ms/);
      const { twice } = await pool.execute<Float64Array, Reply>(Float64Array.of(4));
      expect([...twice]).toEqual([8]);
    } finally {
      quiet.mockRestore();
    }
  }, 60_000);

  it('rejects a wrong worker type', () => {
    expect(() => new WorkerPool(script, 1, { workerType: 'fiber' as never })).toThrow(RangeError);
  });
});

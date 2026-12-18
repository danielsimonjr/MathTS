import { describe, it, expect } from 'vitest';
import { WorkbookExecutor, createExecutor } from '../../src/execution/executor.js';
import type { Workbook, WorkbookEvent } from '../../src/types.js';

function makeWorkbook(
  cells: Workbook['cells'],
  execution: 'reactive' | 'sequential' | 'manual' = 'reactive'
): Workbook {
  return {
    version: '1.0',
    metadata: { title: 'Test' },
    runtime: { engine: 'mathts', execution },
    cells,
  };
}

describe('WorkbookExecutor', () => {
  describe('constructor', () => {
    it('should create executor from workbook', () => {
      const wb = makeWorkbook([]);
      const exec = new WorkbookExecutor(wb);
      expect(exec).toBeInstanceOf(WorkbookExecutor);
    });
  });

  describe('on()', () => {
    it('should subscribe to events', async () => {
      const wb = makeWorkbook([{ id: 'a', type: 'markdown', content: '# Hello' }]);
      const exec = new WorkbookExecutor(wb);
      const events: WorkbookEvent[] = [];
      exec.on((e) => events.push(e));
      await exec.runCell('a');
      expect(events.length).toBeGreaterThanOrEqual(2);
      expect(events[0].type).toBe('cell:start');
      expect(events[1].type).toBe('cell:success');
    });

    it('should return unsubscribe function', async () => {
      const wb = makeWorkbook([{ id: 'a', type: 'markdown', content: 'text' }]);
      const exec = new WorkbookExecutor(wb);
      const events: WorkbookEvent[] = [];
      const unsub = exec.on((e) => events.push(e));
      unsub();
      await exec.runCell('a');
      expect(events).toHaveLength(0);
    });
  });

  describe('runCell()', () => {
    it('should execute markdown cell and return content', async () => {
      const wb = makeWorkbook([{ id: 'a', type: 'markdown', content: '# Hello' }]);
      const exec = new WorkbookExecutor(wb);
      const result = await exec.runCell('a');
      expect(result).toBe('# Hello');
    });

    it('should execute data cell and return content', async () => {
      const wb = makeWorkbook([{ id: 'a', type: 'data', content: 'json-data' }]);
      const exec = new WorkbookExecutor(wb);
      const result = await exec.runCell('a');
      expect(result).toBe('json-data');
    });

    it('should execute code cell with simple expression', async () => {
      const wb = makeWorkbook([{ id: 'a', type: 'code', content: '2 + 3' }]);
      const exec = new WorkbookExecutor(wb);
      const result = await exec.runCell('a');
      expect(result).toBe(5);
    });

    it('should execute code cell with dependency scope', async () => {
      const wb = makeWorkbook([
        { id: 'x', type: 'code', content: '10' },
        { id: 'y', type: 'code', content: 'x * 2', dependsOn: ['x'] },
      ]);
      const exec = new WorkbookExecutor(wb);
      await exec.runCell('x');
      const result = await exec.runCell('y');
      expect(result).toBe(20);
    });

    it('should execute code cell with a compound expression', async () => {
      const wb = makeWorkbook([{ id: 'a', type: 'code', content: '3^2' }]);
      const exec = new WorkbookExecutor(wb);
      const result = await exec.runCell('a');
      expect(result).toBe(9);
    });

    it('should execute code cell using math functions', async () => {
      const wb = makeWorkbook([{ id: 'a', type: 'code', content: 'sin(pi / 2)' }]);
      const exec = new WorkbookExecutor(wb);
      const result = await exec.runCell('a');
      expect(result).toBeCloseTo(1, 10);
    });

    it('rejects forbidden expression builtins in code cells (sandbox)', async () => {
      const wb = makeWorkbook([{ id: 'a', type: 'code', content: 'import(1)' }]);
      const exec = new WorkbookExecutor(wb);
      await expect(exec.runCell('a')).rejects.toThrow(/forbidden|disabled|unsafe|Security/i);
    });

    it('rejects function definitions in code cells (sandbox)', async () => {
      const wb = makeWorkbook([{ id: 'a', type: 'code', content: 'f(x) = x^2' }]);
      const exec = new WorkbookExecutor(wb);
      await expect(exec.runCell('a')).rejects.toThrow(
        /FunctionAssignment|disabled|unsafe|Security/i
      );
    });

    it('should throw for unknown cell id', async () => {
      const wb = makeWorkbook([]);
      const exec = new WorkbookExecutor(wb);
      await expect(exec.runCell('nonexistent')).rejects.toThrow('Cell not found: nonexistent');
    });

    it('should throw for unsupported cell type', async () => {
      const wb = makeWorkbook([{ id: 'a', type: 'tensor', content: '' }]);
      const exec = new WorkbookExecutor(wb);
      await expect(exec.runCell('a')).rejects.toThrow('Unsupported cell type: tensor');
    });

    it('should emit error event on failure', async () => {
      const wb = makeWorkbook([{ id: 'a', type: 'code', content: 'nonexistentSymbol' }]);
      const exec = new WorkbookExecutor(wb);
      const events: WorkbookEvent[] = [];
      exec.on((e) => events.push(e));
      await exec.runCell('a').catch(() => {});
      const errorEvent = events.find((e) => e.type === 'cell:error');
      expect(errorEvent).toBeDefined();
      expect(errorEvent!.error).toContain('nonexistentSymbol');
    });

    it('should mark dependents as stale in reactive mode', async () => {
      const wb = makeWorkbook(
        [
          { id: 'a', type: 'markdown', content: 'text' },
          { id: 'b', type: 'markdown', content: 'text2', dependsOn: ['a'] },
        ],
        'reactive'
      );
      const exec = new WorkbookExecutor(wb);
      const events: WorkbookEvent[] = [];
      exec.on((e) => events.push(e));
      await exec.runCell('a');
      const staleEvent = events.find((e) => e.type === 'cell:stale');
      expect(staleEvent).toBeDefined();
      expect(staleEvent!.cellId).toBe('b');
    });
  });

  describe('reactive stale events inside a batch', () => {
    const cells: Workbook['cells'] = [
      { id: 'a', type: 'code', content: '1' },
      { id: 'b', type: 'code', content: 'a + 1', dependsOn: ['a'] },
    ];

    it('runAll does not emit cell:stale for dependents scheduled later', async () => {
      const exec = new WorkbookExecutor(makeWorkbook(cells, 'reactive'));
      const events: WorkbookEvent[] = [];
      exec.on((e) => events.push(e));
      await exec.runAll();
      expect(events.some((e) => e.type === 'cell:stale')).toBe(false);
    });

    it('runAll that aborts emits cell:stale for dependents that will not run', async () => {
      // a -> c, b unrelated and failing; order a, b, c. c was suppressed as "pending"
      // while a ran, but the batch stops at b, so c must still be marked stale.
      const exec = new WorkbookExecutor(
        makeWorkbook(
          [
            { id: 'a', type: 'code', content: '1' },
            { id: 'b', type: 'code', content: 'undefinedSymbolXYZ + 1' },
            { id: 'c', type: 'code', content: 'a + 1', dependsOn: ['a'] },
          ],
          'reactive'
        )
      );
      const events: WorkbookEvent[] = [];
      exec.on((e) => events.push(e));
      await expect(exec.runAll()).rejects.toThrow();
      const stale = events.filter((e) => e.type === 'cell:stale').map((e) => e.cellId);
      expect(stale).toEqual(['c']);
    });

    it('runReport does not emit cell:stale for later dependents', async () => {
      const exec = new WorkbookExecutor(makeWorkbook(cells, 'reactive'));
      const events: WorkbookEvent[] = [];
      exec.on((e) => events.push(e));
      const r = await exec.runReport();
      expect(r.ok).toBe(true);
      expect(events.some((e) => e.type === 'cell:stale')).toBe(false);
    });

    it('runReport still marks dependents that are NOT part of the batch as stale', async () => {
      const exec = new WorkbookExecutor(makeWorkbook(cells, 'reactive'));
      const events: WorkbookEvent[] = [];
      exec.on((e) => events.push(e));
      await exec.runReport({ runIds: new Set(['a']) });
      expect(events.filter((e) => e.type === 'cell:stale').map((e) => e.cellId)).toEqual(['b']);
    });
  });

  describe('runAll()', () => {
    it('should run all cells and emit workbook:complete', async () => {
      const wb = makeWorkbook([
        { id: 'a', type: 'markdown', content: 'text' },
        { id: 'b', type: 'data', content: 'data' },
      ]);
      const exec = new WorkbookExecutor(wb);
      const events: WorkbookEvent[] = [];
      exec.on((e) => events.push(e));
      await exec.runAll();
      const completeEvent = events.find((e) => e.type === 'workbook:complete');
      expect(completeEvent).toBeDefined();
    });
  });

  describe('getOutput()', () => {
    it('should return stored output after cell execution', async () => {
      const wb = makeWorkbook([{ id: 'a', type: 'markdown', content: 'hello' }]);
      const exec = new WorkbookExecutor(wb);
      await exec.runCell('a');
      expect(exec.getOutput('a')).toBe('hello');
    });

    it('should return undefined for unexecuted cell', () => {
      const wb = makeWorkbook([{ id: 'a', type: 'markdown', content: 'hello' }]);
      const exec = new WorkbookExecutor(wb);
      expect(exec.getOutput('a')).toBeUndefined();
    });
  });
});

describe('createExecutor', () => {
  it('should create a WorkbookExecutor instance', () => {
    const wb = makeWorkbook([]);
    const exec = createExecutor(wb);
    expect(exec).toBeInstanceOf(WorkbookExecutor);
  });
});

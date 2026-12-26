import { describe, expect, it } from 'vitest';
import { WorkbookExecutor } from '../../src/execution/executor.js';
import type { Workbook } from '../../src/types.js';

function invalidWorkbook(dependency: string): Workbook {
  return {
    version: '1.0',
    metadata: {},
    runtime: { engine: 'mathts', execution: 'reactive' },
    cells: [
      { id: 'independent', type: 'code', content: '1' },
      { id: 'a', type: 'code', content: '2', dependsOn: ['b'] },
      { id: 'b', type: 'code', content: '3', dependsOn: [dependency] },
    ],
  };
}

describe('execution preflight for directly supplied workbooks', () => {
  for (const [dependency, reason] of [
    ['a', 'Dependency cycle detected'],
    ['missing', 'Cell not found: missing'],
  ] as const) {
    it('refuses runAll before executing any cell: ' + reason, async () => {
      const exec = new WorkbookExecutor(invalidWorkbook(dependency));
      const events: string[] = [];
      exec.on((e) => events.push(e.type));
      await expect(exec.runAll()).rejects.toThrow(reason);
      expect(events).toEqual([]);
    });
    it('refuses batch and targeted runReport before executing any cell: ' + reason, async () => {
      const exec = new WorkbookExecutor(invalidWorkbook(dependency));
      const events: string[] = [];
      exec.on((e) => events.push(e.type));
      for (const options of [{}, { only: 'a' }, { runIds: new Set(['b']) }]) {
        const report = await exec.runReport(options);
        expect(report.ok).toBe(false);
        expect(report.cells).toHaveLength(1);
        expect(report.cells[0].id).toBe('(workbook)');
        expect(report.cells[0].error).toContain(reason);
      }
      expect(events).toEqual([]);
    });
  }
});

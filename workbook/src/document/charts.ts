import type { Workbook } from '../types.js';
import { parseYamlSafe } from './yaml-safe.js';

/** Validate `visualization` cells' chart specs (shape + data references). */
export function validateChartSpecs(workbook: Workbook, parseChart = parseYamlSafe): string[] {
  const problems: string[] = [];
  const ids = new Set(workbook.cells.map((c) => c.id));
  for (const cell of workbook.cells) {
    if (cell.type !== 'visualization') continue;
    let spec: unknown;
    try {
      spec = parseChart(cell.content);
    } catch (error) {
      problems.push(
        `Cell "${cell.id}": invalid chart spec (${error instanceof Error ? error.message : String(error)})`
      );
      continue;
    }
    if (!spec || typeof spec !== 'object' || Array.isArray(spec)) {
      problems.push(`Cell "${cell.id}": chart spec must be a mapping with type/x/y`);
      continue;
    }
    const s = spec as Record<string, unknown>;
    if (
      s.type !== undefined &&
      (typeof s.type !== 'string' || !['line', 'scatter', 'bar'].includes(s.type))
    ) {
      problems.push(`Cell "${cell.id}": chart type must be line|scatter|bar`);
    }
    for (const axis of ['x', 'y'] as const) {
      const a = s[axis];
      if (!a || typeof a !== 'object') {
        problems.push(`Cell "${cell.id}": chart "${axis}" must be a mapping with a "data" field`);
        continue;
      }
      const data = (a as Record<string, unknown>).data;
      if (data === undefined) {
        problems.push(`Cell "${cell.id}": chart ${axis}.data is required`);
      } else if (typeof data === 'string' && !ids.has(data)) {
        problems.push(`Cell "${cell.id}": chart ${axis}.data references unknown cell "${data}"`);
      }
    }
  }
  return problems;
}

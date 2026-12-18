import { buildDependencyGraph, detectCycles } from '../document/graph.js';
import { type Workbook, type ParseResult } from '../types.js';
import { parseYamlSafe } from '../document/yaml-safe.js';
import { errMessage } from './helpers.js';

/** Validate `visualization` cells' chart specs (shape + data references). */
function validateChartSpecs(workbook: Workbook): string[] {
  const problems: string[] = [];
  const ids = new Set(workbook.cells.map((c) => c.id));
  for (const cell of workbook.cells) {
    if (cell.type !== 'visualization') continue;
    let spec: unknown;
    try {
      spec = parseYamlSafe(cell.content);
    } catch (error) {
      problems.push(`Cell "${cell.id}": invalid chart spec (${errMessage(error)})`);
      continue;
    }
    if (!spec || typeof spec !== 'object' || Array.isArray(spec)) {
      problems.push(`Cell "${cell.id}": chart spec must be a mapping with type/x/y`);
      continue;
    }
    const s = spec as Record<string, unknown>;
    if (s.type !== undefined && !['line', 'scatter', 'bar'].includes(String(s.type))) {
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

/** Collect parse errors, dependency cycles and chart problems. */
export function computeProblems(parsed: ParseResult): string[] {
  const problems: string[] = [...(parsed.errors ?? [])];
  if (parsed.success && parsed.workbook) {
    const graph = buildDependencyGraph(parsed.workbook.cells);
    for (const cycle of detectCycles(graph)) {
      problems.push(`Dependency cycle: ${cycle.join(' -> ')}`);
    }
    problems.push(...validateChartSpecs(parsed.workbook));
  }
  return problems;
}

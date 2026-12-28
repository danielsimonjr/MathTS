import { buildDependencyGraph, detectCycles } from '../document/graph.js';
import type { ParseResult } from '../types.js';
import { validateChartSpecs } from '../document/charts.js';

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

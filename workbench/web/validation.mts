import type { ParseResult, Workbook } from '@danielsimonjr/mathts-workbook';
import { buildDependencyGraph } from '../../workbook/src/document/graph.js';
import { validateWorkbookObject } from '../../workbook/src/document/parser.js';

/** Apply the same schema and graph checks to file input and worker requests. */
export function checkedModel({ workbook, errors, warnings }: ParseResult): Workbook {
  if (!workbook) throw new Error(errors?.join('\n') || 'Invalid workbook.');
  if (warnings?.length) throw new Error(warnings.join('\n'));
  if (!['1', '1.0', '2', '2.0'].includes(workbook.version)) {
    throw new Error('Unsupported workbook version. Workbench reads versions 1.0 and 2.0.');
  }
  // Check the topological order once. Enumerating every cycle can be costly on a dense graph.
  const graph = buildDependencyGraph(workbook.cells);
  const seen = new Set<string>();
  for (const id of graph.executionOrder) {
    if (graph.nodes.get(id)?.dependencies.some((dep) => !seen.has(dep))) {
      throw new Error('Dependency cycle involving ' + id);
    }
    seen.add(id);
  }
  return workbook;
}

/** Validate the in-memory model before running, writing or exporting a snapshot. */
export function checkedBrowserSnapshot(input: Workbook): Workbook {
  return checkedModel(validateWorkbookObject(input));
}

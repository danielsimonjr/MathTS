import { buildDependencyGraph, toDOT, type Cell } from '@danielsimonjr/mathts-workbook';
import type { CellGraphStatus, DependencyGraphOptions, GraphRankDir } from './diagram.mjs';

const CELL_ID_PATTERN = /^[A-Za-z_][A-Za-z0-9_]*$/;
const ALLOWED_RANKDIRS = new Set<GraphRankDir>(['TB', 'LR', 'BT', 'RL']);

// Valid workbook IDs can be reserved words in DOT (case-insensitive).
function dotId(id: string) {
  return /^(?:node|edge|graph|digraph|subgraph|strict)$/i.test(id) ? '"' + id + '"' : id;
}

const CELL_TYPE_STYLES: Readonly<
  Record<string, { shape: string; fillcolor: string; color: string }>
> = {
  code: { shape: 'box', fillcolor: '#f4f8fc', color: '#174fc2' },
  data: { shape: 'cylinder', fillcolor: '#f3f1fb', color: '#74209d' },
  test: { shape: 'diamond', fillcolor: '#e4f7ef', color: '#006f5d' },
  equation: { shape: 'note', fillcolor: '#eef6fa', color: '#057a9f' },
  visualization: { shape: 'component', fillcolor: '#f0f7f4', color: '#006f5d' },
  markdown: { shape: 'plaintext', fillcolor: '#ffffff', color: '#566477' },
};

const DEFAULT_CELL_STYLE = { shape: 'box', fillcolor: '#ffffff', color: '#566477' };

const STATUS_STYLES: Readonly<
  Record<CellGraphStatus, { color?: string; fillcolor?: string; style?: string; penwidth?: string }>
> = {
  ok: { color: '#006f5d', penwidth: '1.6' },
  pass: { color: '#006f5d', fillcolor: '#e4f7ef', penwidth: '2' },
  fail: { color: '#ab2639', fillcolor: '#fdecef', penwidth: '2' },
  error: { color: '#ab2639', fillcolor: '#fdecef', penwidth: '2' },
  stale: { color: '#b45309', style: 'filled,dashed', penwidth: '1.6' },
  idle: {},
};

/**
 * Build a validated Graphviz DOT representation of workbook cell dependencies using
 * `@danielsimonjr/mathts-workbook` `buildDependencyGraph()` + `toDOT()`.
 *
 * Every cell identifier is strictly checked against `^[A-Za-z_][A-Za-z0-9_]*$` and all style
 * attributes come from static allowlists so DOT injection is impossible.
 */
export function buildDependencyGraphDot(
  cells: Cell[],
  options?: Pick<DependencyGraphOptions, 'rankdir' | 'annotate' | 'statusById'>
): { dot: string; nodeCount: number; edgeCount: number } {
  if (!Array.isArray(cells)) {
    throw new Error('Expected an array of workbook cells.');
  }
  const cellById = new Map<string, Cell>();
  for (const cell of cells) {
    if (!cell || typeof cell.id !== 'string' || !CELL_ID_PATTERN.test(cell.id)) {
      throw new Error(`Invalid cell identifier for dependency graph: ${String(cell?.id)}`);
    }
    if (cellById.has(cell.id)) {
      throw new Error(`Duplicate cell identifier in dependency graph: ${cell.id}`);
    }
    for (const dep of cell.dependsOn ?? []) {
      if (typeof dep !== 'string' || !CELL_ID_PATTERN.test(dep)) {
        throw new Error(`Invalid dependency identifier "${String(dep)}" on cell "${cell.id}".`);
      }
    }
    cellById.set(cell.id, cell);
  }

  const graph = buildDependencyGraph(cells);

  let edgeCount = 0;
  for (const node of graph.nodes.values()) {
    edgeCount += node.dependencies.length;
  }

  const annotate = options?.annotate ?? true;
  const rankdir = options?.rankdir;
  if (rankdir !== undefined && !ALLOWED_RANKDIRS.has(rankdir)) {
    throw new Error(`Unsupported Graphviz rankdir: ${String(rankdir)}`);
  }

  if (!annotate && rankdir === undefined) {
    return { dot: toDOT(graph), nodeCount: graph.nodes.size, edgeCount };
  }

  const lines: string[] = [
    'digraph deps {',
    `  rankdir=${rankdir ?? 'TB'};`,
    '  graph [bgcolor="transparent", pad="0.2", nodesep="0.4", ranksep="0.5"];',
    '  node [fontname="Inter, sans-serif", fontsize="11", style="filled", fontcolor="#172536"];',
    '  edge [color="#566477", arrowsize="0.75"];',
  ];

  for (const id of graph.nodes.keys()) {
    const cell = cellById.get(id);
    const typeStyle = (cell ? CELL_TYPE_STYLES[cell.type] : undefined) ?? DEFAULT_CELL_STYLE;
    const statusKey = options?.statusById?.[id];
    const statusStyle =
      statusKey && statusKey in STATUS_STYLES ? STATUS_STYLES[statusKey] : undefined;
    const shape = typeStyle.shape;
    const fillcolor = statusStyle?.fillcolor ?? typeStyle.fillcolor;
    const color = statusStyle?.color ?? typeStyle.color;
    const style = statusStyle?.style ?? 'filled';
    const penwidth = statusStyle?.penwidth ?? '1.2';
    lines.push(
      `  ${dotId(id)} [label="${id}", shape="${shape}", style="${style}", fillcolor="${fillcolor}", color="${color}", penwidth="${penwidth}"];`
    );
  }

  for (const [id, node] of graph.nodes) {
    for (const dep of node.dependencies) {
      lines.push(`  ${dotId(dep)} -> ${dotId(id)};`);
    }
  }

  lines.push('}');
  return { dot: lines.join('\n'), nodeCount: graph.nodes.size, edgeCount };
}

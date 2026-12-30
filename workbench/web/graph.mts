import { instance } from '@viz-js/viz';
import type { GraphRenderReply, Workbench } from '../contract.mjs';
import { buildDependencyGraphDot } from '../graph-source.mjs';
import { sanitizeSvg } from '../safe-svg.mjs';
import { serve } from './worker-channel.mjs';

let viz: ReturnType<typeof instance> | undefined;
let previous: GraphRenderReply | undefined;

serve<Parameters<Workbench['renderGraph']>, GraphRenderReply>(async ([cells, statuses]) => {
  const graph = buildDependencyGraphDot(cells, { statusById: statuses });
  if (previous?.dot === graph.dot) return { value: { ...previous, cached: true } };
  if (new TextEncoder().encode(graph.dot).byteLength > 65_536) {
    throw new Error('The dependency graph is too large to render.');
  }
  const renderer = await (viz ??= instance());
  // Viz includes an XML declaration and DOCTYPE. Only expose the sanitized SVG root.
  const raw = renderer.renderString(graph.dot, { format: 'svg' });
  const data = sanitizeSvg(raw.slice(raw.indexOf('<svg')));
  previous = { ...graph, data, mime: 'image/svg+xml', cached: false };
  return { value: previous };
});

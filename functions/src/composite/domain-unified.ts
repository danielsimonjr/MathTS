/**
 * Unified public dispatchers bridging domain barrels whose functions share a
 * public name (e.g. `addVertex` across `graph/` and `pde/`).
 *
 * Own-definition names use the `unified*` prefix and are aliased to their
 * public names in `functions/src/composite/index.ts` so they never collide with
 * domain own-definitions.
 *
 * @packageDocumentation
 */

import { addGraphNode, type Graph, type GraphInput } from '../graph/parity-1659/index.js';
import { PDEGeometry, type DiscreteGeometry } from '../pde/pde-geometry/geometry-base.js';
import { addGeometryVertex } from '../pde/pde-geometry/geometry-ops.js';

type AddGraphNodeSpec = Parameters<typeof addGraphNode>[1];
type VertexCoordinates = readonly number[] | ReadonlyArray<readonly number[]>;

/**
 * Add vertex coordinate(s) to a {@link PDEGeometry} or add vertex/vertices to a
 * {@link Graph} / {@link Digraph}.
 *
 * - When `first` is a {@link PDEGeometry}, delegates to {@link addGeometryVertex}.
 * - Otherwise delegates to {@link addGraphNode} (same as {@link addGraphVertex}).
 *
 * @param first - {@link PDEGeometry} (geometry mode) or graph/adjacency matrix (graph mode).
 * @param second - Vertex coordinate point(s) (geometry mode) or node count/name/spec(s) (graph mode).
 * @param attributes - Optional attribute record attached to added node(s) (graph mode).
 * @returns New {@link DiscreteGeometry} (geometry mode) or {@link Graph}/{@link Digraph} (graph mode).
 */
export function unifiedAddVertex(gm: PDEGeometry, coordinates: VertexCoordinates): DiscreteGeometry;
export function unifiedAddVertex(
  input: GraphInput,
  spec: AddGraphNodeSpec,
  attributes?: Readonly<Record<string, unknown>>
): Graph;
export function unifiedAddVertex(
  first: PDEGeometry | GraphInput,
  second: VertexCoordinates | AddGraphNodeSpec,
  attributes?: Readonly<Record<string, unknown>>
): DiscreteGeometry | Graph {
  if (first instanceof PDEGeometry) {
    return addGeometryVertex(first, second as VertexCoordinates);
  }
  return addGraphNode(first, second as AddGraphNodeSpec, attributes);
}

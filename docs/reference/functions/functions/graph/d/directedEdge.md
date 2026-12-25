# directedEdge

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/graph/parity-1659/graph-object.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/graph/parity-1659/graph-object.ts)

**Surfaces:** functions export

**Usage**

```ts
directedEdge(from: GraphNodeRef, to: GraphNodeRef, weight: number = 1, options?: { readonly capacity?: number; readonly attributes?: Readonly<Record<string, unknown>> }): DirectedEdgeSpec
```

**See Also:** [`digraph`](digraph.md) · [`graph`](../g-1/graph.md)
<!-- END GENERATED -->

Typed directed edge specification `DirectedEdge[u, v]` for the graph constructors and edge editors.

## Details

- Returns a frozen specification `{ directed: true, from, to, weight, capacity?, attributes? }`; `from` and `to` accept a vertex index or a vertex name.
- The weight defaults to `1`; `options.capacity` and `options.attributes` are copied onto the specification when given.
- `from` and `to` must be a number or a string, a numeric endpoint must be a non-negative integer, and the weight and capacity must be finite numbers; otherwise the call throws.
- The specification is accepted by [`graph`](../g-1/graph.md), [`digraph`](digraph.md), [`addEdge`](../a-b/addEdge.md) and [`edgeAdd`](../e/edgeAdd.md).

## Examples

### Basic Examples

```ts
const e = directedEdge(0, 1, 2);
e.from; // => 0
e.to; // => 1
e.weight; // => 2
```

### Scope

An endpoint array of specifications builds the whole graph:

```ts
const g = graph([directedEdge(0, 1), directedEdge(1, 2)]);
numNodes(g); // => 3
numEdges(g); // => 2
```

## See Also

[`digraph`](digraph.md), [`graph`](../g-1/graph.md), [`edgeAdd`](../e/edgeAdd.md).

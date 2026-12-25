# undirectedEdge

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/graph/parity-1661/graph-conversions.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/graph/parity-1661/graph-conversions.ts)

**Surfaces:** functions export

**Usage**

```ts
undirectedEdge(from: GraphNodeRef, to: GraphNodeRef, weight = 1, options?: { readonly capacity?: number; readonly attributes?: Readonly<Record<string, unknown>> }): UndirectedEdgeSpec
```

**See Also:** [`isMixedGraph`](../i-2/isMixedGraph.md) · [`isPathGraph`](../i-2/isPathGraph.md) · [`isSimpleGraph`](../i-2/isSimpleGraph.md) · [`isTreeGraph`](../i-2/isTreeGraph.md) · [`isUndirectedGraph`](../i-2/isUndirectedGraph.md) · [`reverseGraph`](../p-r/reverseGraph.md) · [`simpleGraph`](../s/simpleGraph.md) · [`transitiveClosureGraph`](transitiveClosureGraph.md)
<!-- END GENERATED -->

Typed undirected edge specification `UndirectedEdge[u, v]` for a graph edge list.

## Details

- Returns a frozen specification `{ directed: false, from, to, weight, capacity?, attributes? }`.
- The weight defaults to `1`; `from` and `to` accept a vertex index or a name.
- A number endpoint must be a non-negative integer, and the weight and capacity must be finite.
- [`directedEdge`](../d/directedEdge.md) is the directed counterpart.

## Examples

### Basic Examples

```ts
const e = undirectedEdge(0, 1, 2);
e.directed; // => false
e.weight; // => 2
```

## See Also

[`directedEdge`](../d/directedEdge.md), [`graph`](../g-1/graph.md), [`isMixedGraph`](../i-2/isMixedGraph.md).

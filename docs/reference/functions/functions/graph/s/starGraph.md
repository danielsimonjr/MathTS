# starGraph

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/graph/parity-1660/graph-families.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/graph/parity-1660/graph-families.ts)

**Surfaces:** functions export

**Usage**

```ts
starGraph(n: number, options: FamilyGraphOptions = {}): Graph
```

**See Also:** [`expressionGraph`](../e/expressionGraph.md) · [`gridGraph`](../g-2/gridGraph.md) · [`hararyGraph`](../h/hararyGraph.md) · [`hypercubeGraph`](../h/hypercubeGraph.md) · [`incidenceGraph`](../i-1/incidenceGraph.md) · [`kirchhoffGraph`](../j-l/kirchhoffGraph.md) · [`knightTourGraph`](../j-l/knightTourGraph.md) · [`pathGraph`](../p-r/pathGraph.md)
<!-- END GENERATED -->

Star graph: one center joined to every other vertex.

## Details

- Vertex `0` is the center and joins the vertices `1 .. n - 1`, so the graph holds `n - 1` edges.
- `n` must be a non-negative integer.
- `options.directed: true` orients every edge away from the center.
- The center has degree `n - 1` and every leaf degree one.

## Examples

### Basic Examples

```ts
numNodes(starGraph(4)); // => 4
numEdges(starGraph(4)); // => 3
```

## See Also

[`wheelGraph`](../w-y/wheelGraph.md), [`pathGraph`](../p-r/pathGraph.md), [`completeGraph`](../c/completeGraph.md).

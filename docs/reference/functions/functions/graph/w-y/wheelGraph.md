# wheelGraph

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/graph/parity-1660/graph-families.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/graph/parity-1660/graph-families.ts)

**Surfaces:** functions export

**Usage**

```ts
wheelGraph(n: number, options: FamilyGraphOptions = {}): Graph
```

**See Also:** [`expressionGraph`](../e/expressionGraph.md) · [`gridGraph`](../g-2/gridGraph.md) · [`hararyGraph`](../h/hararyGraph.md) · [`hypercubeGraph`](../h/hypercubeGraph.md) · [`incidenceGraph`](../i-1/incidenceGraph.md) · [`kirchhoffGraph`](../j-l/kirchhoffGraph.md) · [`knightTourGraph`](../j-l/knightTourGraph.md) · [`pathGraph`](../p-r/pathGraph.md)
<!-- END GENERATED -->

Wheel graph: a hub joined to every vertex of a rim cycle.

## Details

- Vertex `0` is the hub and the vertices `1 .. n - 1` form the rim, so the graph holds `2(n - 1)` edges.
- `n` must be at least 4, because a smaller rim cannot close; a smaller value throws `RangeError`.
- `options.directed` orients the spokes away from the hub and the rim as a cycle.

## Examples

### Basic Examples

```ts
numNodes(wheelGraph(5)); // => 5
numEdges(wheelGraph(5)); // => 8
```

## See Also

[`starGraph`](../s/starGraph.md), [`cycleGraph`](../c/cycleGraph.md), [`graphJoin`](../g-1/graphJoin.md).

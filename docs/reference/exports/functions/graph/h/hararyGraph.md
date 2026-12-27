# hararyGraph

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/graph/parity-1660/graph-families.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/graph/parity-1660/graph-families.ts)

**Surfaces:** functions export

**Usage**

```ts
hararyGraph(k: number, n: number): Graph
```

**See Also:** [`expressionGraph`](../e/expressionGraph.md) · [`gridGraph`](../g-2/gridGraph.md) · [`hypercubeGraph`](hypercubeGraph.md) · [`incidenceGraph`](../i-1/incidenceGraph.md) · [`kirchhoffGraph`](../j-l/kirchhoffGraph.md) · [`knightTourGraph`](../j-l/knightTourGraph.md) · [`pathGraph`](../p-r/pathGraph.md) · [`petersenGraph`](../p-r/petersenGraph.md)
<!-- END GENERATED -->

Harary graph: the fewest edges for a graph that stays connected after removing any `k - 1` vertices.

## Details

- Holds `n` vertices and `ceil(k n / 2)` edges, the minimum for a `k`-vertex-connected graph.
- `k` and `n` must be positive integers with `k < n`; otherwise the call throws.
- `k = 1` gives the path on `n` vertices.
- The construction adds circulant jumps and, for an odd `k` over an even `n`, the diameter jump.

## Examples

### Basic Examples

```ts
numNodes(hararyGraph(2, 6)); // => 6
numEdges(hararyGraph(2, 6)); // => 6
```

## See Also

[`circulantGraph`](../c/circulantGraph.md), [`completeGraph`](../c/completeGraph.md), [`vertexConnectivity`](../v-1/vertexConnectivity.md).

# hypercubeGraph

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/graph/parity-1660/graph-families.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/graph/parity-1660/graph-families.ts)

**Surfaces:** functions export

**Usage**

```ts
hypercubeGraph(n: number): Graph
```

**See Also:** [`expressionGraph`](../e/expressionGraph.md) · [`gridGraph`](../g-2/gridGraph.md) · [`hararyGraph`](hararyGraph.md) · [`incidenceGraph`](../i-1/incidenceGraph.md) · [`kirchhoffGraph`](../j-l/kirchhoffGraph.md) · [`knightTourGraph`](../j-l/knightTourGraph.md) · [`pathGraph`](../p-r/pathGraph.md) · [`petersenGraph`](../p-r/petersenGraph.md)
<!-- END GENERATED -->

Hypercube graph on `2^n` vertices.

## Details

- Vertices are the `n`-bit strings; two vertices are adjacent when their indices differ in exactly one bit.
- Holds `2^n` vertices and `n * 2^(n-1)` edges, and every vertex has degree `n`.
- `n` must be a non-negative integer, and the allocation size is checked first.
- The three-dimensional cube has eight vertices and twelve edges.

## Examples

### Basic Examples

```ts
numNodes(hypercubeGraph(3)); // => 8
numEdges(hypercubeGraph(3)); // => 12
```

## See Also

[`graphProduct`](../g-1/graphProduct.md), [`gridGraph`](../g-2/gridGraph.md), [`graphColoring`](../g-1/graphColoring.md).

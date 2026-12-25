# turanGraph

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/graph/parity-1660/graph-families.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/graph/parity-1660/graph-families.ts)

**Surfaces:** functions export

**Usage**

```ts
turanGraph(n: number, r: number): Graph
```

**See Also:** [`expressionGraph`](../e/expressionGraph.md) · [`gridGraph`](../g-2/gridGraph.md) · [`hararyGraph`](../h/hararyGraph.md) · [`hypercubeGraph`](../h/hypercubeGraph.md) · [`incidenceGraph`](../i-1/incidenceGraph.md) · [`kirchhoffGraph`](../j-l/kirchhoffGraph.md) · [`knightTourGraph`](../j-l/knightTourGraph.md) · [`pathGraph`](../p-r/pathGraph.md)
<!-- END GENERATED -->

Turán graph: the complete `r`-partite graph whose parts differ in size by at most one.

## Details

- Holds the most edges of any graph on `n` vertices with no clique of `r + 1` vertices.
- The parts are as equal as possible and the smaller parts come first.
- `n` and `r` must be positive integers with `r <= n`; otherwise the call throws `RangeError`.
- Built as [`completeGraph`](../c/completeGraph.md) over the part sizes.

## Examples

### Basic Examples

```ts
numNodes(turanGraph(5, 2)); // => 5
numEdges(turanGraph(5, 2)); // => 6
```

## See Also

[`completeGraph`](../c/completeGraph.md), [`graphComplement`](../g-1/graphComplement.md), [`maxClique`](../m-o/maxClique.md).

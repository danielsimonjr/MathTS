# petersenGraph

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/graph/parity-1660/graph-families.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/graph/parity-1660/graph-families.ts)

**Surfaces:** functions export

**Usage**

```ts
petersenGraph(n = 5, k = 2): Graph
```

**See Also:** [`expressionGraph`](../e/expressionGraph.md) · [`gridGraph`](../g-2/gridGraph.md) · [`hararyGraph`](../h/hararyGraph.md) · [`hypercubeGraph`](../h/hypercubeGraph.md) · [`incidenceGraph`](../i-1/incidenceGraph.md) · [`kirchhoffGraph`](../j-l/kirchhoffGraph.md) · [`knightTourGraph`](../j-l/knightTourGraph.md) · [`pathGraph`](pathGraph.md)
<!-- END GENERATED -->

Generalized Petersen graph `P(n, k)`.

## Details

- An outer cycle on `0 .. n - 1`, inner vertices `n .. 2n - 1`, a spoke from `i` to `n + i`, and inner edges from `n + i` to `n + (i + k) mod n`.
- The defaults `n = 5`, `k = 2` give the Petersen graph: ten vertices, fifteen edges, degree three.
- `n` must be at least 3 and `2k` at most `n`; otherwise the call throws `RangeError`.

## Examples

### Basic Examples

```ts
numNodes(petersenGraph()); // => 10
numEdges(petersenGraph()); // => 15
```

## See Also

[`buckyballGraph`](../a-b/buckyballGraph.md), [`circulantGraph`](../c/circulantGraph.md), [`hypercubeGraph`](../h/hypercubeGraph.md).

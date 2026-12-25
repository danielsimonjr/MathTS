# graphPower

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/graph/parity-1660/graph-combinators.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/graph/parity-1660/graph-combinators.ts)

**Surfaces:** functions export

**Usage**

```ts
graphPower(input: GraphInput, k: number): Graph
```

**See Also:** [`graphComplement`](graphComplement.md) · [`graphDifference`](graphDifference.md) · [`graphDisjointUnion`](graphDisjointUnion.md) · [`graphIntersection`](graphIntersection.md) · [`graphJoin`](graphJoin.md) · [`graphProduct`](graphProduct.md) · [`graphSum`](graphSum.md) · [`lineGraph`](../j-l/lineGraph.md)
<!-- END GENERATED -->

Graph power: join every pair of distinct vertices at most `k` hops apart.

## Details

- Two vertices are adjacent when a path of at most `k` edges joins them; the result has unit weights.
- A directed graph uses directed distances.
- `k` must be a positive integer.
- The square of a path joins vertices two steps apart as well as one, so a four-vertex path gains two edges.

## Examples

### Basic Examples

```ts
numEdges(graphPower(pathGraph(4), 2)); // => 5
```

## See Also

[`graphProduct`](graphProduct.md), [`transClosure`](../t-u/transClosure.md), [`graphDiameter`](graphDiameter.md).

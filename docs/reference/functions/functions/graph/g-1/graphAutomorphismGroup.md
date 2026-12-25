# graphAutomorphismGroup

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/graph/parity-1660/automorphisms.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/graph/parity-1660/automorphisms.ts)

**Surfaces:** functions export

**Usage**

```ts
graphAutomorphismGroup(input: GraphInput, options: CombinatorialSearchOptions = {}): PermutationGroup
```

**See Also:** [`isEdgeTransitiveGraph`](../i-1/isEdgeTransitiveGraph.md) · [`isVertexTransitiveGraph`](../i-2/isVertexTransitiveGraph.md)
<!-- END GENERATED -->

The automorphism group of a graph: the vertex permutations that keep every adjacency.

## Details

- Direction, loops and edge multiplicities count; weights and vertex names do not.
- Returns a permutation group on the points `0 .. n - 1`, which works with the permutation-group functions such as [`groupOrder`](../../combinatorics/f-g/groupOrder.md).
- `options.maxSteps` bounds the search, and exceeding it throws `RangeError`.
- The Petersen graph has `120` automorphisms and a four-cycle has `8`.

## Examples

### Basic Examples

```ts
groupOrder(graphAutomorphismGroup(cycleGraph(4))); // => 8n
groupOrder(graphAutomorphismGroup(petersenGraph())); // => 120n
```

## See Also

[`isVertexTransitiveGraph`](../i-2/isVertexTransitiveGraph.md), [`isEdgeTransitiveGraph`](../i-1/isEdgeTransitiveGraph.md), [`canonicalGraph`](../c/canonicalGraph.md).

# isEdgeTransitiveGraph

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/graph/parity-1660/automorphisms.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/graph/parity-1660/automorphisms.ts)

**Surfaces:** functions export

**Usage**

```ts
isEdgeTransitiveGraph(input: GraphInput, options: CombinatorialSearchOptions = {}): boolean
```

**See Also:** [`graphAutomorphismGroup`](../g-1/graphAutomorphismGroup.md) · [`isVertexTransitiveGraph`](../i-2/isVertexTransitiveGraph.md)
<!-- END GENERATED -->

Test whether every edge can be mapped to every other edge by an automorphism.

## Details

- In an undirected graph an edge may be mapped with its endpoints swapped.
- Parallel edges count as equivalent, so a doubled edge does not break edge transitivity by itself.
- A graph with fewer than two edges reports `true`.
- `options.maxSteps` bounds the search, and exceeding it throws `RangeError`.

## Examples

### Basic Examples

```ts
isEdgeTransitiveGraph(cycleGraph(4)); // => true
isEdgeTransitiveGraph(pathGraph(4)); // => false
```

## See Also

[`isVertexTransitiveGraph`](../i-2/isVertexTransitiveGraph.md), [`graphAutomorphismGroup`](../g-1/graphAutomorphismGroup.md).

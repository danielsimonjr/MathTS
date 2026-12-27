# isVertexTransitiveGraph

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/graph/parity-1660/automorphisms.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/graph/parity-1660/automorphisms.ts)

**Surfaces:** functions export

**Usage**

```ts
isVertexTransitiveGraph(input: GraphInput, options: CombinatorialSearchOptions = {}): boolean
```

**See Also:** [`graphAutomorphismGroup`](../g-1/graphAutomorphismGroup.md) · [`isEdgeTransitiveGraph`](../i-1/isEdgeTransitiveGraph.md)
<!-- END GENERATED -->

Test whether every vertex can be mapped to every other vertex by an automorphism.

## Details

- A graph with fewer than two vertices reports `true`.
- Every cycle and every complete graph is vertex-transitive; a path of four or more vertices is not.
- `options.maxSteps` bounds the search, and exceeding it throws `RangeError`.

## Examples

### Basic Examples

```ts
isVertexTransitiveGraph(cycleGraph(4)); // => true
isVertexTransitiveGraph(pathGraph(4)); // => false
```

## See Also

[`isEdgeTransitiveGraph`](../i-1/isEdgeTransitiveGraph.md), [`graphAutomorphismGroup`](../g-1/graphAutomorphismGroup.md).

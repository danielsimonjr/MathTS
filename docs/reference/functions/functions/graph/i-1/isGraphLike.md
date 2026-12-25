# isGraphLike

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/graph/parity-1659/types.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/graph/parity-1659/types.ts)

**Surfaces:** functions export

**Usage**

```ts
isGraphLike(value: unknown): value is GraphLike
```

<!-- END GENERATED -->

Test whether a value is a MathTS graph object.

## Details

- Reports `true` only for an object that carries the `isGraph` marker with the value `true`, which every [`graph`](../g-1/graph.md) and [`digraph`](../d/digraph.md) sets.
- An adjacency matrix, an edge list and `null` all report `false`, because none is a graph object.
- The guard narrows the type, so a caller can reach the graph accessors after the test.

## Examples

### Basic Examples

```ts
isGraphLike(graph(2)); // => true
isGraphLike([0, 1]); // => false
```

## See Also

[`isGraph`](isGraph.md), [`graph`](../g-1/graph.md), [`digraph`](../d/digraph.md).

# yen

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/graph/parity-1661/csgraph-reordering.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/graph/parity-1661/csgraph-reordering.ts)

**Surfaces:** functions export

**Usage**

```ts
yen(input: GraphInput, source: GraphNodeRef, sink: GraphNodeRef, k: number, options: YenOptions & { readonly returnPredecessors: true }): YenResult
yen(input: GraphInput, source: GraphNodeRef, sink: GraphNodeRef, k: number, options?: YenOptions): number[]
yen(input: GraphInput, source: GraphNodeRef, sink: GraphNodeRef, k: number, options: YenOptions = {}): number[] | YenResult
```

**See Also:** [`minWeightFullBipartiteMatching`](../m-o/minWeightFullBipartiteMatching.md) · [`reverseCuthillMckee`](../p-r/reverseCuthillMckee.md) · [`structuralRank`](../s/structuralRank.md)
<!-- END GENERATED -->

The `k` shortest loop-free paths, by Yen's algorithm.

## Details

- Returns the path lengths in ascending order, fewer than `k` when the graph holds fewer paths.
- Paths of equal length come in no particular order.
- `options` selects the direction, the weights and whether predecessors are returned.
- A negative cycle throws `RangeError`.

## Examples

### Basic Examples

```ts
yen(
  [
    [0, 1, 2, 0],
    [0, 0, 0, 1],
    [2, 0, 0, 3],
    [0, 0, 0, 0],
  ],
  0,
  3,
  2
); // => [2,5]
```

## See Also

[`findPath`](../f-1/findPath.md), [`allPaths`](../a-b/allPaths.md), [`dijkstra`](../d/dijkstra.md).

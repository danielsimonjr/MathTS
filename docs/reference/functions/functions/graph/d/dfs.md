# dfs

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/graph/traversal-centrality.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/graph/traversal-centrality.ts)

**Surfaces:** functions export

**Usage**

```ts
dfs(adjInput: NativeMatrixInput<number[][]>, start: number): number[]
```

**See Also:** [`bellmanFord`](../a-b/bellmanFord.md) · [`bfs`](../a-b/bfs.md) · [`closenessCentrality`](../c/closenessCentrality.md) · [`floydWarshall`](../f-2/floydWarshall.md) · [`harmonicCentrality`](../h/harmonicCentrality.md)
<!-- END GENERATED -->

Depth-first traversal order from one start vertex.

## Details

- The traversal is iterative but visits in the order a recursive search would, so neighbours are taken in ascending index order.
- A directed edge `i` → `j` exists when the entry is finite and non-zero; the matrix is not symmetrized.
- A start outside the graph throws.
- [`depthFirstOrder`](depthFirstOrder.md) also returns the predecessors.

## Examples

### Basic Examples

```ts
dfs(
  [
    [0, 1, Infinity],
    [1, 0, 1],
    [Infinity, 1, 0],
  ],
  0
); // => [0,1,2]
```

## See Also

[`bfs`](../a-b/bfs.md), [`depthFirstOrder`](depthFirstOrder.md), [`depthFirstTree`](depthFirstTree.md).

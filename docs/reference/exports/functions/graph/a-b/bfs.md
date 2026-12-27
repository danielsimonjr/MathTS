# bfs

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/graph/traversal-centrality.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/graph/traversal-centrality.ts)

**Surfaces:** functions export

**Usage**

```ts
bfs(adjInput: NativeMatrixInput<number[][]>, start: number): number[]
```

**See Also:** [`bellmanFord`](bellmanFord.md) · [`closenessCentrality`](../c/closenessCentrality.md) · [`dfs`](../d/dfs.md) · [`floydWarshall`](../f-2/floydWarshall.md) · [`harmonicCentrality`](../h/harmonicCentrality.md)
<!-- END GENERATED -->

Breadth-first traversal order from one start vertex.

## Details

- Returns the vertex indices in visitation order, and neighbours are visited in ascending index order.
- A directed edge `i` → `j` exists when the entry is finite and non-zero; the matrix is not symmetrized.
- A start outside the graph throws.
- [`breadthFirstOrder`](breadthFirstOrder.md) also returns the predecessors.

## Examples

### Basic Examples

```ts
bfs(
  [
    [0, 1, Infinity],
    [1, 0, 1],
    [Infinity, 1, 0],
  ],
  0
); // => [0,1,2]
```

## See Also

[`dfs`](../d/dfs.md), [`breadthFirstOrder`](breadthFirstOrder.md), [`breadthFirstTree`](breadthFirstTree.md).

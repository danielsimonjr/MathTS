# cycleBasis

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/graph/parity-1659/biconnected-dominators.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/graph/parity-1659/biconnected-dominators.ts)

**Surfaces:** functions export

**Usage**

```ts
cycleBasis(input: GraphInput): number[][]
```

**See Also:** [`bcTree`](../a-b/bcTree.md) · [`biconnectedComponents`](../a-b/biconnectedComponents.md) · [`dominatorTreeGraph`](../d/dominatorTreeGraph.md) · [`dominatorVertexList`](../d/dominatorVertexList.md) · [`matchPairs`](../m-o/matchPairs.md)
<!-- END GENERATED -->

Fundamental cycle basis of an undirected graph (MATLAB `cyclebasis`).

## Details

- Builds a breadth-first spanning forest and emits one fundamental cycle per non-tree edge.
- A self-loop yields the cycle `[u]` and a parallel edge the cycle `[u, v]`.
- The number of cycles is `|E| - |V| + c`, with `c` the number of connected components.
- A graph with no edge returns an empty array.

## Examples

### Basic Examples

```ts
cycleBasis(cycleGraph(4)); // => [[2,1,0,3]]
```

## See Also

[`findFundamentalCycles`](../f-1/findFundamentalCycles.md), [`allCycles`](../a-b/allCycles.md), [`hasCycles`](../h/hasCycles.md).

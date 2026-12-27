# findMaximumCut

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/graph/parity-1660/graph-partition.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/graph/parity-1660/graph-partition.ts)

**Surfaces:** functions export

**Usage**

```ts
findMaximumCut(input: GraphInput, options: MaximumCutOptions = {}): MaximumCutResult
```

**See Also:** [`findGraphPartition`](findGraphPartition.md)
<!-- END GENERATED -->

Split the vertices into two sets with the largest total weight of crossing edges.

## Details

- Returns `{ value, partition }`, where `value` is the total weight across the split and `partition` holds the two vertex sets.
- The search is exact; because the problem is NP-hard a dense graph above about 30 vertices can exceed `maxSteps` and throw `RangeError`.
- A bipartite graph with positive weights reaches its bound immediately at any size.
- Direction and loops are ignored.

## Examples

### Basic Examples

```ts
findMaximumCut(cycleGraph(5)).value; // => 4
```

## See Also

[`findGraphPartition`](findGraphPartition.md), [`minCut`](../m-o/minCut.md), [`isBipartiteGraph`](../i-1/isBipartiteGraph.md).

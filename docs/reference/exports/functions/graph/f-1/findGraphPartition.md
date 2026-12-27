# findGraphPartition

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/graph/parity-1660/graph-partition.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/graph/parity-1660/graph-partition.ts)

**Surfaces:** functions export

**Usage**

```ts
findGraphPartition(input: GraphInput, parts: number | readonly number[] = 2, options: GraphPartitionOptions = {}): number[][]
```

**See Also:** [`findMaximumCut`](findMaximumCut.md)
<!-- END GENERATED -->

Partition the vertices into parts of nearly equal size with a small cut.

## Details

- A number `k` gives parts whose sizes differ by at most one; a list of proportions sets the sizes, rounded by largest remainder.
- A heuristic finds a first partition, and a branch-and-bound search improves it to an optimum when it finishes within `maxSteps`, which is the usual case up to about 25 vertices.
- Direction and loops are ignored; the parts come back largest first, each ascending.
- `parts` defaults to `2`.

## Examples

### Basic Examples

```ts
findGraphPartition(pathGraph(4)); // => [[0,1],[2,3]]
```

## See Also

[`findMaximumCut`](findMaximumCut.md), [`minCut`](../m-o/minCut.md), [`graphColoring`](../g-1/graphColoring.md).

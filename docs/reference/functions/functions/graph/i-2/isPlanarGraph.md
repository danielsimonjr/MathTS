# isPlanarGraph

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/graph/parity-1659/planarity.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/graph/parity-1659/planarity.ts)

**Surfaces:** functions export

**Usage**

```ts
isPlanarGraph(input: GraphInput): boolean
```

**See Also:** [`dualPlanarGraph`](../d/dualPlanarGraph.md)
<!-- END GENERATED -->

Exact planarity test.

## Details

- Splits the underlying simple undirected graph into biconnected components and runs the Demoucron–Malgrange–Pertuiset embedding algorithm on each block.
- Parallel edges and self-loops do not affect the answer, because the test reads the simple graph.
- `K4` and every cycle are planar; `K5` and the complete bipartite graph `K3,3` are not.

## Examples

### Basic Examples

```ts
isPlanarGraph(completeGraph(4)); // => true
isPlanarGraph(completeGraph(5)); // => false
```

## See Also

[`dualPlanarGraph`](../d/dualPlanarGraph.md), [`planarGraph`](../p-r/planarGraph.md), [`planarFaceList`](../p-r/planarFaceList.md).

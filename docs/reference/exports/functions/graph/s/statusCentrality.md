# statusCentrality

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/graph/parity-1660/graph-measures.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/graph/parity-1660/graph-measures.ts)

**Surfaces:** functions export

**Usage**

```ts
statusCentrality(input: GraphInput, options: StatusCentralityOptions = {}): number[]
```

**See Also:** [`graphCenter`](../g-1/graphCenter.md) · [`graphDensity`](../g-1/graphDensity.md) · [`graphHub`](../g-1/graphHub.md) · [`graphLinkEfficiency`](../g-1/graphLinkEfficiency.md) · [`graphPeriphery`](../g-1/graphPeriphery.md) · [`graphRadius`](../g-1/graphRadius.md) · [`graphReciprocity`](../g-1/graphReciprocity.md) · [`hitsCentrality`](../h/hitsCentrality.md)
<!-- END GENERATED -->

Status centrality of Katz: the weighted count of the walks that end at each vertex.

## Details

- Solves `c = alpha A^T (c + 1)`, so `c` sums `alpha^k (A^T)^k 1` over `k >= 1`.
- It counts no empty walk, so it equals `katzCentrality - 1` for the same `alpha`.
- The adjacency matrix holds edge multiplicities and the weights are ignored; a vertex without incoming edges reports `0`.
- `alpha` must be positive, or the call throws `RangeError`, and it must be small enough that the sum converges, or the call throws `NumericError`.

## Examples

### Basic Examples

```ts
statusCentrality(pathGraph(3), { alpha: 0.5 }); // => [2,3,1.9999999999999998]
```

## See Also

[`katzCentrality`](../j-l/katzCentrality.md), [`radialityCentrality`](../p-r/radialityCentrality.md), [`hitsCentrality`](../h/hitsCentrality.md).

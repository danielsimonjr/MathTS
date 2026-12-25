# hitsCentrality

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/graph/parity-1660/graph-measures.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/graph/parity-1660/graph-measures.ts)

**Surfaces:** functions export

**Usage**

```ts
hitsCentrality(input: GraphInput): HitsCentralityResult
```

**See Also:** [`graphCenter`](../g-1/graphCenter.md) · [`graphDensity`](../g-1/graphDensity.md) · [`graphHub`](../g-1/graphHub.md) · [`graphLinkEfficiency`](../g-1/graphLinkEfficiency.md) · [`graphPeriphery`](../g-1/graphPeriphery.md) · [`graphRadius`](../g-1/graphRadius.md) · [`graphReciprocity`](../g-1/graphReciprocity.md) · [`linkRankCentrality`](../j-l/linkRankCentrality.md)
<!-- END GENERATED -->

Hub and authority scores of Kleinberg's HITS algorithm.

## Details

- The authority vector is the leading eigenvector of `A^T A` and the hub vector that of `A A^T`, for the weighted adjacency matrix `A`.
- Both vectors are scaled to sum `1`, and a repeated leading eigenvalue gives the projection of the all-ones vector on the eigenspace.
- A graph without edges reports all zeros.
- A negative edge weight throws `RangeError`.

## Examples

### Basic Examples

```ts
const h = hitsCentrality(pathGraph(3));
h.hub; // => [0.3333333333333333,0.33333333333333337,0.3333333333333333]
```

### Scope

A two-cycle gives equal authority to both vertices:

```ts
hitsCentrality(digraph([0, 1], [1, 0])).authority; // => [0.5,0.5]
```

## See Also

[`katzCentrality`](../j-l/katzCentrality.md), [`linkRankCentrality`](../j-l/linkRankCentrality.md), [`statusCentrality`](../s/statusCentrality.md).

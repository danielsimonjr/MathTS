# vertexEccentricity

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/graph/parity-1660/graph-measures.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/graph/parity-1660/graph-measures.ts)

**Surfaces:** functions export

**Usage**

```ts
vertexEccentricity(input: GraphInput, options?: GraphDistanceOptions): number[]
vertexEccentricity(input: GraphInput, vertex: GraphNodeRef, options?: GraphDistanceOptions): number
vertexEccentricity(input: GraphInput, vertex?: GraphNodeRef | GraphDistanceOptions, options?: GraphDistanceOptions): number[] | number
```

**See Also:** [`graphCenter`](../g-1/graphCenter.md) · [`graphDensity`](../g-1/graphDensity.md) · [`graphHub`](../g-1/graphHub.md) · [`graphLinkEfficiency`](../g-1/graphLinkEfficiency.md) · [`graphPeriphery`](../g-1/graphPeriphery.md) · [`graphRadius`](../g-1/graphRadius.md) · [`graphReciprocity`](../g-1/graphReciprocity.md) · [`hitsCentrality`](../h/hitsCentrality.md)
<!-- END GENERATED -->

Eccentricity: the distance from a vertex to the vertex farthest from it.

## Details

- Returns one value per vertex, or the value of one vertex when `vertex` is given.
- In a directed graph the distances leave the vertex; `options.directed` overrides the reading of a matrix.
- A vertex that cannot reach another reports `Infinity`.
- The middle vertex of a path of three reports `1` and its two ends report `2`.

## Examples

### Basic Examples

```ts
vertexEccentricity(pathGraph(3)); // => [2,1,2]
vertexEccentricity(pathGraph(3), 1); // => 1
```

## See Also

[`graphRadius`](../g-1/graphRadius.md), [`graphCenter`](../g-1/graphCenter.md), [`eccentricityCentrality`](../e/eccentricityCentrality.md).

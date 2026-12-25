# radialityCentrality

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/graph/parity-1660/graph-measures.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/graph/parity-1660/graph-measures.ts)

**Surfaces:** functions export

**Usage**

```ts
radialityCentrality(input: GraphInput, options: RadialityCentralityOptions = {}): number[]
```

**See Also:** [`graphCenter`](../g-1/graphCenter.md) · [`graphDensity`](../g-1/graphDensity.md) · [`graphHub`](../g-1/graphHub.md) · [`graphLinkEfficiency`](../g-1/graphLinkEfficiency.md) · [`graphPeriphery`](../g-1/graphPeriphery.md) · [`graphRadius`](../g-1/graphRadius.md) · [`graphReciprocity`](../g-1/graphReciprocity.md) · [`hitsCentrality`](../h/hitsCentrality.md)
<!-- END GENERATED -->

Radiality centrality: how close a vertex sits to every other vertex.

## Details

- Computes `sum over u != v of (D + 1 - d(v, u)) / ((n - 1) D)`, where `d` is the unweighted distance and `D` the largest finite distance.
- An unreachable vertex adds `0`, and the value lies in `[0, 1]`.
- `options.direction` selects the direction for a directed graph and defaults to `'out'`.
- The center of a star reaches every other vertex in one step, so it reports `1`.

## Examples

### Basic Examples

```ts
radialityCentrality(pathGraph(4)); // => [0.6666666666666666,0.8888888888888888,0.8888888888888888,0.6666666666666666]
radialityCentrality(starGraph(4)); // => [1,0.6666666666666666,0.6666666666666666,0.6666666666666666]
```

## See Also

[`closenessCentrality`](../c/closenessCentrality.md), [`statusCentrality`](../s/statusCentrality.md), [`eccentricityCentrality`](../e/eccentricityCentrality.md).

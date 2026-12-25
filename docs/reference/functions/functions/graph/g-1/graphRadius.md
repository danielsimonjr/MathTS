# graphRadius

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/graph/parity-1660/graph-measures.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/graph/parity-1660/graph-measures.ts)

**Surfaces:** functions export

**Usage**

```ts
graphRadius(input: GraphInput, options: GraphDistanceOptions = {}): number
```

**See Also:** [`graphCenter`](graphCenter.md) · [`graphDensity`](graphDensity.md) · [`graphHub`](graphHub.md) · [`graphLinkEfficiency`](graphLinkEfficiency.md) · [`graphPeriphery`](graphPeriphery.md) · [`graphReciprocity`](graphReciprocity.md) · [`hitsCentrality`](../h/hitsCentrality.md) · [`linkRankCentrality`](../j-l/linkRankCentrality.md)
<!-- END GENERATED -->

Radius: the smallest vertex eccentricity.

## Details

- Reports `Infinity` for a disconnected graph and `0` for a graph without vertices.
- The radius equals the smallest eccentricity, so it equals the diameter in a cycle and half of it in a path.
- `options.directed` and `options.weighted` select how the distances are read.

## Examples

### Basic Examples

```ts
graphRadius(pathGraph(5)); // => 2
graphRadius(cycleGraph(5)); // => 2
```

## See Also

[`graphCenter`](graphCenter.md), [`graphDiameter`](graphDiameter.md), [`vertexEccentricity`](../v-1/vertexEccentricity.md).

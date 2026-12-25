# graphLayout

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/graph/parity-1660/graph-layout.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/graph/parity-1660/graph-layout.ts)

**Surfaces:** functions export

**Usage**

```ts
graphLayout(input: GraphInput, options: GraphLayoutOptions = {}): GraphPoint[]
```

<!-- END GENERATED -->

Coordinates for a drawing of a graph.

## Details

- `options.method` selects `'circular'` (unit circle in vertex order), `'spring'` (Fruchterman–Reingold), `'spectral'` (Laplacian eigenvectors), `'bipartite'` (two columns), `'layered'` (one unit apart per layer) or `'planar'` (integer coordinates without crossings).
- The spring, spectral and bipartite layouts centre on the origin with largest coordinate `1`.
- A method that needs a property the graph lacks throws `RangeError`, for example `'bipartite'` on an odd cycle.
- [`setVertexCoordinates`](../s/setVertexCoordinates.md) stores the points in the graph.

## Examples

### Basic Examples

```ts
const lay = graphLayout(cycleGraph(4), { method: 'circular' });
lay.length; // => 4
Math.round(lay[0][0] * 1e12) / 1e12; // => 1
Math.round(lay[1][1] * 1e12) / 1e12; // => 1
```

## See Also

[`setVertexCoordinates`](../s/setVertexCoordinates.md), [`vertexCoordinates`](../v-1/vertexCoordinates.md), [`planarGraph`](../p-r/planarGraph.md).

# triangulationIsConnected

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-geometry`](https://www.npmjs.com/package/@danielsimonjr/mathts-geometry)

**Source:** [`geometry/src/triangulation/triangulation.ts`](https://github.com/danielsimonjr/MathTS/blob/main/geometry/src/triangulation/triangulation.ts)

**Surfaces:** functions export

**Usage**

```ts
triangulationIsConnected(tr: Triangulation, v1: number, v2: number): boolean
triangulationIsConnected(tr: Triangulation, pairs: readonly (readonly [number, number])[]): boolean[]
```

**See Also:** [`barycentricToCartesian`](barycentricToCartesian.md) · [`circumcenter`](circumcenter.md) · [`edgeAttachments`](edgeAttachments.md) · [`edges`](edges.md) · [`faceNormal`](faceNormal.md) · [`featureEdges`](featureEdges.md) · [`freeBoundary`](freeBoundary.md) · [`incenter`](incenter.md)
<!-- END GENERATED -->

Whether one or many vertex pairs are connected by an edge.

## Details

- Overloads: `triangulationIsConnected(tr, v1, v2)` answers one pair; `triangulationIsConnected(tr, pairs)` takes a batch of `[u, v]` pairs and answers with a boolean array (MATLAB `isConnected` parity).
- Connected means the two vertex indices appear together in at least one simplex — a topological edge, not a distance test.
- This function is named `triangulationIsConnected` to avoid the graph-connectivity `isConnected` of the same package.

## Examples

### Basic Examples

```ts
const tr = triangulation(
  [
    [0, 1, 2],
    [0, 2, 3],
  ],
  [
    [0, 0],
    [1, 0],
    [1, 1],
    [0, 1],
  ]
);
triangulationIsConnected(tr, 0, 2); // => true
triangulationIsConnected(tr, 0, 3); // => true
```

Both pairs share a simplex (`[0, 2]` is the interior edge, `[0, 3]` the closing edge).

## See Also

[`vertexAttachments`](vertexAttachments.md) shows which simplices connect a vertex; [`edges`](edges.md) lists the edge set itself.

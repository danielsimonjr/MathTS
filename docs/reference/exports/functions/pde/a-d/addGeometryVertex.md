# addGeometryVertex

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/pde/pde-geometry/geometry-ops.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/pde/pde-geometry/geometry-ops.ts)

**Surfaces:** functions export

**Usage**

```ts
addGeometryVertex(gm: PDEGeometry, coordinates: readonly number[] | ReadonlyArray<readonly number[]>): DiscreteGeometry
```

**See Also:** [`addFace`](addFace.md) · [`addGeometryCell`](addGeometryCell.md) · [`addVoid`](addVoid.md) · [`cellEdges`](cellEdges.md) · [`cellFaces`](cellFaces.md) · [`deleteCell`](deleteCell.md) · [`extrude`](../e-f/extrude.md) · [`faceEdges`](../e-f/faceEdges.md)
<!-- END GENERATED -->

Adds one or more vertices to a geometry.

## Details

- `addGeometryVertex(gm, coordinates)` accepts one `[x, y, z?]` point or a list of points and returns a new geometry with those vertices added (a `DiscreteGeometry`).
- The added vertex becomes routable in boundary conditions by its vertex ID.

## Examples

### Basic Examples

```ts
const g = fegeometry({ shape: 'rectangle', x: [0, 2], y: [0, 1] });
const d = addGeometryVertex(g, [3, 0]);
d.Vertices.length; // => 5
```

## See Also

[`addFace`](addFace.md) adds a bounded face, and [`addGeometryCell`](addGeometryCell.md).

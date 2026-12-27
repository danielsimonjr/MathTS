# geometryFromMesh

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/pde/pde-geometry/geometry-constructors.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/pde/pde-geometry/geometry-constructors.ts)

**Surfaces:** functions export

**Usage**

```ts
geometryFromMesh(modelOrNodes: GeometryAttachableModel | number[][], nodesOrElements: number[][], elementsArg?: number[][]): DiscreteGeometry
```

**See Also:** [`fegeometry`](../e-f/fegeometry.md) · [`geometryFromEdges`](geometryFromEdges.md) · [`importGeometry`](importGeometry.md)
<!-- END GENERATED -->

Creates a `DiscreteGeometry` from mesh `nodes` and `elements`.

## Details

- `geometryFromMesh(nodes, elements)` or `geometryFromMesh(model, nodes, elements)` — with a model, the geometry is attached and still returned. 2-D triangular meshes classify exterior boundary edges; 3-D tetrahedral meshes group boundary faces in coplanar clusters by normal angle.
- The input elements are node indices (0-based here, as the JavaScript mesh arrays are written), and the classification runs without any external mesh library.

## Examples

### Basic Examples

```ts
const nodes = [
  [0, 0],
  [1, 0],
  [1, 1],
  [0, 1],
];
const elems = [
  [0, 1, 2],
  [0, 2, 3],
];
const g = geometryFromMesh(nodes, elems);
geometryArea(g); // => 1
```

## See Also

[`fegeometry`](../e-f/fegeometry.md) wraps the same mesh input, and [`geometryFromEdges`](geometryFromEdges.md) is the analytic counterpart.

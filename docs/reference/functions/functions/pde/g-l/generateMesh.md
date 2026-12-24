# generateMesh

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/pde/pde-mesh/mesh-queries.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/pde/pde-mesh/mesh-queries.ts)

**Surfaces:** functions export

**Usage**

```ts
generateMesh(modelOrGeom: MeshableModel | PDEGeometry | BoundaryMeshRegionView, options?: PDEMeshOptions): FEMesh
```

**See Also:** [`findElements`](../e-f/findElements.md) · [`findNodes`](../e-f/findNodes.md) · [`initmesh`](initmesh.md)
<!-- END GENERATED -->

Generates a 2-D/3-D finite-element mesh for a model or geometry (MATLAB `generateMesh`).

## Details

- `generateMesh(modelOrGeom, options?)` accepts a `PDEModel`, `FEModel`, `PDEGeometry` or boundary mesh region; with a model, the mesh is attached to `model.Mesh` and still returned.
- `options.GeometricOrder` selects the element shape order (the default quadratic triangles carry midside nodes, linear triangles are set explicitly).
- The result is an `FEMesh` with `Nodes`, `Elements` and `Dimension` (`2` or `3`).

## Examples

### Basic Examples

```ts
const g = fegeometry({ shape: 'rectangle', x: [0, 2], y: [0, 1] });
const mesh = generateMesh(g);
mesh.kind; // => 'FEMesh'
```

### Scope

```ts
const g = fegeometry({ shape: 'rectangle', x: [0, 2], y: [0, 1] });
const mesh = generateMesh(g, { GeometricOrder: 'linear' });
mesh.Dimension; // => 2
```

## See Also

[`initmesh`](initmesh.md) for the classic matrices, and [`refinemesh`](../p-r/refinemesh.md).

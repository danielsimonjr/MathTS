# fegeometry

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/pde/pde-geometry/geometry-constructors.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/pde/pde-geometry/geometry-constructors.ts)

**Surfaces:** functions export

**Usage**

```ts
fegeometry(source: PDEGeometryInput, elements?: number[][]): PDEGeometry
```

**See Also:** [`geometryFromEdges`](../g-l/geometryFromEdges.md) · [`geometryFromMesh`](../g-l/geometryFromMesh.md) · [`importGeometry`](../g-l/importGeometry.md)
<!-- END GENERATED -->

Geometry factory for every accepted 2-D/3-D geometry source.

## Details

- `fegeometry(source, elements?)` accepts a `PDEGeometry`, a shape descriptor (`{ shape: 'rectangle', x, y }`, `'circle'`, `'cylinder'`, ...), a decomposed geometry matrix, STL/OBJ bytes (`string`, `Uint8Array` or `ArrayBuffer`), a `{ Nodes, Elements }` mesh record, or a duck-typed mesh region; it returns the matching `AnalyticGeometry` or `DiscreteGeometry`.
- Shape descriptors build analytic 2-D rectangles/polygons/ellipses and 3-D cuboids/cylinders/spheres from bounds and radii without any meshing step; the STL/OBJ parsing is pure `DataView`/`Uint8Array` text, so the package stays browser-safe.
- `elements` completes a nodes-only input; `fegeometry` validates bounds and positive radii, and an unsupported source throws `fegeometry: unsupported geometry source`.

## Examples

### Basic Examples

```ts
const g = fegeometry({ shape: 'rectangle', x: [0, 2], y: [0, 1] });
geometryArea(g); // => 2
g.NumFaces; // => 1
```

### Scope

```ts
const g = fegeometry({ shape: 'circle', radius: 1 });
g.kind; // => 'AnalyticGeometry'
```

## See Also

[`importGeometry`](../g-l/importGeometry.md) attaches directly to a model, and [`geometryFromMesh`](../g-l/geometryFromMesh.md) builds a discrete geometry from raw arrays.

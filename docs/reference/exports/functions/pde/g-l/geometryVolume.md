# geometryVolume

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/pde/pde-geometry/geometry-volume.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/pde/pde-geometry/geometry-volume.ts)

**Surfaces:** functions export

**Usage**

```ts
geometryVolume(source: PDEGeometry | FEMesh, ids?: number | readonly number[]): number
```

<!-- END GENERATED -->

Exact volume of a geometry or mesh, or of listed cells.

## Details

- `geometryVolume(source, ids?)` accepts a `PDEGeometry`, an `FEMesh`, or an ID selection (single or array) and returns the total volume, or one value per listed 3-D cell.
- Analytic solids report their exact closed form (a unit cylinder is exactly `π`); meshes integrate their tetrahedra.

## Examples

### Basic Examples

```ts
geometryVolume(multicuboid(1, 1, 1)); // => 1
geometryVolume(multicylinder(1, 1)); // => 3.141592653589793
```

## See Also

[`geometryArea`](geometryArea.md) for 2-D, and [`multicylinder`](../m-n/multicylinder.md).

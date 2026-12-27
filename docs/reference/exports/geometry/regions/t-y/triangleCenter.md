# triangleCenter

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-geometry`](https://www.npmjs.com/package/@danielsimonjr/mathts-geometry)

**Source:** [`geometry/src/regions/p4-shapes-winding.ts`](https://github.com/danielsimonjr/MathTS/blob/main/geometry/src/regions/p4-shapes-winding.ts)

**Surfaces:** functions export

**Usage**

```ts
triangleCenter(triangle: readonly (readonly number[])[] | TriangleGeometry, type?: TriangleCenterName | TriangleVertexCenterSpec): number[]
```

**See Also:** [`solidRegionQ`](../s/solidRegionQ.md) · [`spatialObservationRegionQ`](../s/spatialObservationRegionQ.md) · [`sphere`](../s/sphere.md) · [`sphericalShell`](../s/sphericalShell.md) · [`sssTriangle`](../s/sssTriangle.md) · [`tetrahedron`](tetrahedron.md) · [`torus`](torus.md) · [`tube`](tube.md)
<!-- END GENERATED -->

Triangle center by name (Mathematica `TriangleCenter` parity).

## Details

- Accepts a 2-D vertex triangle or a built triangle object; the second argument names the center, defaulting to the centroid.
- Centers follow the classical definitions (centroid, incenter, circumcenter, orthocenter, ...).

## Examples

### Basic Examples

```ts
triangleCenter(
  [
    [0, 0],
    [2, 0],
    [0, 2],
  ],
  'Centroid'
); // => [0.6666666666666666, 0.6666666666666666]
triangleCenter(
  [
    [0, 0],
    [2, 0],
    [0, 2],
  ],
  'Circumcenter'
); // => [1, 1]
```

## See Also

[`sssTriangle`](../s/sssTriangle.md), [`aasTriangle`](../a-b/aasTriangle.md), and [`eulerCharacteristic`](../d-f/eulerCharacteristic.md).

# polygonAngle

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-arithmetic`](https://www.npmjs.com/package/@danielsimonjr/mathts-arithmetic)

**Source:** [`arithmetic/src/ufuncs/coordinates-angles.ts`](https://github.com/danielsimonjr/MathTS/blob/main/arithmetic/src/ufuncs/coordinates-angles.ts)

**Surfaces:** functions export

**Usage**

```ts
polygonAngle(vertices: unknown, options?: PolygonAngleOptions): number[] | number
```

**See Also:** [`angleBisector`](../a-e/angleBisector.md) · [`anglePath`](../a-e/anglePath.md) · [`anglePath3D`](../a-e/anglePath3D.md) · [`angleVector`](../a-e/angleVector.md) · [`circlePoints`](../a-e/circlePoints.md) · [`dihedralAngle`](../a-e/dihedralAngle.md) · [`eulerMatrix`](../a-e/eulerMatrix.md) · [`fromPolarCoordinates`](../f-n/fromPolarCoordinates.md)
<!-- END GENERATED -->

Interior or exterior angles at the vertices of a 2-D polygon.

## Details

- `polygonAngle(vertices)` returns the interior angle at each vertex in radians.
- The `type` option selects `'interior'` (default) or `'exterior'`; the `vertex` option returns one 0-based vertex angle.
- Clockwise and counter-clockwise orderings are detected automatically.

## Examples

### Basic Examples

```ts
polygonAngle(
  [
    [0, 0],
    [1, 0],
    [1, 1],
    [0, 1],
  ],
  { vertex: 0 }
); // => 1.5707963267948966
```

### Scope

```ts
polygonAngle([
  [0, 0],
  [1, 0],
  [1, 1],
  [0, 1],
]); // => [1.5707963267948966, 1.5707963267948966, 1.5707963267948966, 1.5707963267948966]
```

### Properties and Relations

```ts
polygonAngle(
  [
    [0, 0],
    [1, 0],
    [1, 1],
    [0, 1],
  ],
  { type: 'exterior', vertex: 0 }
); // => 1.5707963267948966
```

## See Also

[`planarAngle`](planarAngle.md), `polygon`, and [`angleBisector`](../a-e/angleBisector.md).

# triangleConstruct

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-arithmetic`](https://www.npmjs.com/package/@danielsimonjr/mathts-arithmetic)

**Source:** [`arithmetic/src/ufuncs/coordinates-angles.ts`](https://github.com/danielsimonjr/MathTS/blob/main/arithmetic/src/ufuncs/coordinates-angles.ts)

**Surfaces:** functions export

**Usage**

```ts
triangleConstruct(vertices: unknown, type: TriangleConstructType): number[] | GeometricCircle | number[][] | number[][][] | GeometricRay[]
```

**See Also:** [`angleBisector`](../a-e/angleBisector.md) · [`anglePath`](../a-e/anglePath.md) · [`anglePath3D`](../a-e/anglePath3D.md) · [`angleVector`](../a-e/angleVector.md) · [`circlePoints`](../a-e/circlePoints.md) · [`dihedralAngle`](../a-e/dihedralAngle.md) · [`eulerMatrix`](../a-e/eulerMatrix.md) · [`fromPolarCoordinates`](../f-n/fromPolarCoordinates.md)
<!-- END GENERATED -->

Construct centers, circles, sub-triangles, and lines of a triangle.

## Details

- `triangleConstruct([A, B, C], type)` supports `Centroid`, `Circumcenter`, `Circumcircle`, `Incenter`, `Incircle`, `Orthocenter`, and the nine-point constructions.
- `MedialTriangle`, `OrthicTriangle`, `Altitude`, `Median`, `AngleBisector`, and `PerpendicularBisector` return multiple geometric objects.
- Triangles can be 2-D or 3-D; `PerpendicularBisector` requires 2-D.

## Examples

### Basic Examples

```ts
triangleConstruct(
  [
    [0, 0],
    [4, 0],
    [0, 3],
  ],
  'Centroid'
); // => [1.3333333333333333, 1]
triangleConstruct(
  [
    [0, 0],
    [4, 0],
    [0, 3],
  ],
  'Circumcenter'
); // => [2, 1.5]
```

### Scope

```ts
triangleConstruct(
  [
    [0, 0],
    [4, 0],
    [0, 3],
  ],
  'Incenter'
); // => [1, 1]
```

### Properties and Relations

```ts
triangleConstruct(
  [
    [0, 0],
    [4, 0],
    [0, 3],
  ],
  'Incircle'
); // => { center: [1, 1], radius: 1 }
```

## See Also

[`angleBisector`](../a-e/angleBisector.md), [`polygonAngle`](../p-s/polygonAngle.md), and [`circumcircle`](../../../geometry/polygons-predicates/a-p/circumcircle.md).

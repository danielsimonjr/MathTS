# solidAngle

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-arithmetic`](https://www.npmjs.com/package/@danielsimonjr/mathts-arithmetic)

**Source:** [`arithmetic/src/ufuncs/coordinates-angles.ts`](https://github.com/danielsimonjr/MathTS/blob/main/arithmetic/src/ufuncs/coordinates-angles.ts)

**Surfaces:** functions export

**Usage**

```ts
solidAngle(apex: unknown, points: unknown): number
```

**See Also:** [`angleBisector`](../a-e/angleBisector.md) · [`anglePath`](../a-e/anglePath.md) · [`anglePath3D`](../a-e/anglePath3D.md) · [`angleVector`](../a-e/angleVector.md) · [`circlePoints`](../a-e/circlePoints.md) · [`dihedralAngle`](../a-e/dihedralAngle.md) · [`eulerMatrix`](../a-e/eulerMatrix.md) · [`fromPolarCoordinates`](../f-n/fromPolarCoordinates.md)
<!-- END GENERATED -->

Solid angle subtended by an ordered boundary as seen from an apex.

## Details

- `solidAngle(apex, points)` returns steradians in `[0, 4*pi)`.
- The boundary points are triangulated as a fan from `points[0]`; at least three points are required.
- The result is the absolute value of the signed Van Oosterom-Strackee sum.

## Examples

### Basic Examples

```ts
solidAngle(
  [0, 0, 0],
  [
    [1, 0, 0],
    [0, 1, 0],
    [0, 0, 1],
  ]
); // => 1.5707963267948966
```

### Scope

```ts
const octant = solidAngle(
  [0, 0, 0],
  [
    [1, 0, 0],
    [0, 1, 0],
    [0, 0, 1],
  ]
);
octant / (4 * Math.PI); // => 0.125
```

### Properties and Relations

```ts
solidAngle(
  [0, 0, 0],
  [
    [1, 0, 0],
    [0, 1, 0],
    [0, 0, 1],
  ]
) ===
  Math.PI / 2; // => true
```

## See Also

[`polyhedronAngle`](polyhedronAngle.md), [`dihedralAngle`](../a-e/dihedralAngle.md), and `spherical`.

# planarAngle

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-arithmetic`](https://www.npmjs.com/package/@danielsimonjr/mathts-arithmetic)

**Source:** [`arithmetic/src/ufuncs/coordinates-angles.ts`](https://github.com/danielsimonjr/MathTS/blob/main/arithmetic/src/ufuncs/coordinates-angles.ts)

**Surfaces:** functions export

**Usage**

```ts
planarAngle(p: unknown, q1: unknown, q2: unknown, orientation?: PlanarAngleOrientation): number
```

**See Also:** [`angleBisector`](../a-e/angleBisector.md) · [`anglePath`](../a-e/anglePath.md) · [`anglePath3D`](../a-e/anglePath3D.md) · [`angleVector`](../a-e/angleVector.md) · [`circlePoints`](../a-e/circlePoints.md) · [`dihedralAngle`](../a-e/dihedralAngle.md) · [`eulerMatrix`](../a-e/eulerMatrix.md) · [`fromPolarCoordinates`](../f-n/fromPolarCoordinates.md)
<!-- END GENERATED -->

Angle `< q1 p q2` at a vertex `p`.

## Details

- `planarAngle(p, q1, q2)` returns the unsigned angle in `[0, pi]`.
- The 2-D orientation `'counterclockwise'` or `'clockwise'` returns a directed angle in `[0, 2*pi)`.
- A zero-length ray returns `NaN`; directed orientations require 2-D points.

## Examples

### Basic Examples

```ts
planarAngle([0, 0], [1, 0], [0, 1]); // => 1.5707963267948966
```

### Scope

```ts
planarAngle([0, 0], [1, 0], [0, -1], 'counterclockwise'); // => 4.71238898038469
planarAngle([0, 0], [1, 0], [0, -1], 'clockwise'); // => 1.5707963267948966
```

### Properties and Relations

```ts
planarAngle([0, 0], [1, 0], [1, 0], 'counterclockwise'); // => 0
```

## See Also

[`vectorAngle`](../t-v/vectorAngle.md), [`polygonAngle`](polygonAngle.md), and [`angleBisector`](../a-e/angleBisector.md).

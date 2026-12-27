# dihedralAngle

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-arithmetic`](https://www.npmjs.com/package/@danielsimonjr/mathts-arithmetic)

**Source:** [`arithmetic/src/ufuncs/coordinates-angles.ts`](https://github.com/danielsimonjr/MathTS/blob/main/arithmetic/src/ufuncs/coordinates-angles.ts)

**Surfaces:** functions export

**Usage**

```ts
dihedralAngle(a: unknown, b: unknown, c?: unknown, d?: unknown): number
```

**See Also:** [`angleBisector`](angleBisector.md) · [`anglePath`](anglePath.md) · [`anglePath3D`](anglePath3D.md) · [`angleVector`](angleVector.md) · [`circlePoints`](circlePoints.md) · [`eulerMatrix`](eulerMatrix.md) · [`fromPolarCoordinates`](../f-n/fromPolarCoordinates.md) · [`fromSphericalCoordinates`](../f-n/fromSphericalCoordinates.md)
<!-- END GENERATED -->

Angle between two planes or two half-planes.

## Details

- `dihedralAngle(n1, n2)` returns the angle between plane normals in `[0, pi]`.
- The four-argument form `dihedralAngle(p1, p2, q1, q2)` uses the shared edge `p1 -> p2` and one point in each half-plane.
- All points must be 3-D in the four-argument form.

## Examples

### Basic Examples

```ts
dihedralAngle([1, 0, 0], [0, 1, 0]); // => 1.5707963267948966
```

### Scope

```ts
dihedralAngle([0, 0, 0], [0, 0, 1], [1, 0, 0], [0, 1, 0]); // => 1.5707963267948966
```

### Properties and Relations

```ts
dihedralAngle([1, 0, 0], [1, 0, 0]); // => 0
```

## See Also

[`vectorAngle`](../t-v/vectorAngle.md), [`polyhedronAngle`](../p-s/polyhedronAngle.md), and [`solidAngle`](../p-s/solidAngle.md).

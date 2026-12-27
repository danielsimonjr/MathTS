# eulerMatrix

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-arithmetic`](https://www.npmjs.com/package/@danielsimonjr/mathts-arithmetic)

**Source:** [`arithmetic/src/ufuncs/coordinates-angles.ts`](https://github.com/danielsimonjr/MathTS/blob/main/arithmetic/src/ufuncs/coordinates-angles.ts)

**Surfaces:** functions export

**Usage**

```ts
eulerMatrix(angles: readonly [number, number, number] | number[], axes?: readonly [number, number, number] | number[]): Mat3
```

**See Also:** [`angleBisector`](angleBisector.md) · [`anglePath`](anglePath.md) · [`anglePath3D`](anglePath3D.md) · [`angleVector`](angleVector.md) · [`circlePoints`](circlePoints.md) · [`dihedralAngle`](dihedralAngle.md) · [`fromPolarCoordinates`](../f-n/fromPolarCoordinates.md) · [`fromSphericalCoordinates`](../f-n/fromSphericalCoordinates.md)
<!-- END GENERATED -->

Construct a 3x3 Euler rotation matrix from three angles and axes.

## Details

- `eulerMatrix([alpha, beta, gamma])` returns `R_a(alpha) * R_b(beta) * R_c(gamma)`.
- The default axes are `[3, 2, 3]`, the ZYZ convention used by Mathematica `EulerMatrix`.
- Each axis must be `1`, `2`, or `3`.

## Examples

### Basic Examples

```ts
eulerMatrix([0, 0, 0]); // => [[1, 0, 0], [0, 1, 0], [0, 0, 1]]
```

### Scope

```ts
eulerMatrix([0, 0, Math.PI / 2]); // => [[6.123233995736766e-17, -1, 0], [1, 6.123233995736766e-17, 0], [0, 0, 1]]
```

### Properties and Relations

```ts
eulerMatrix([0.1, 0.2, 0.3], [3, 2, 1]).length; // => 3
```

## See Also

[`rollPitchYawMatrix`](../p-s/rollPitchYawMatrix.md), [`rotationMatrix`](../../../functions/factories/m-r/rotationMatrix.md), and [`anglePath3D`](anglePath3D.md).

# rollPitchYawMatrix

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-arithmetic`](https://www.npmjs.com/package/@danielsimonjr/mathts-arithmetic)

**Source:** [`arithmetic/src/ufuncs/coordinates-angles.ts`](https://github.com/danielsimonjr/MathTS/blob/main/arithmetic/src/ufuncs/coordinates-angles.ts)

**Surfaces:** functions export

**Usage**

```ts
rollPitchYawMatrix(angles: readonly [number, number, number] | number[], axes?: readonly [number, number, number] | number[]): Mat3
```

**See Also:** [`angleBisector`](../a-e/angleBisector.md) · [`anglePath`](../a-e/anglePath.md) · [`anglePath3D`](../a-e/anglePath3D.md) · [`angleVector`](../a-e/angleVector.md) · [`circlePoints`](../a-e/circlePoints.md) · [`dihedralAngle`](../a-e/dihedralAngle.md) · [`eulerMatrix`](../a-e/eulerMatrix.md) · [`fromPolarCoordinates`](../f-n/fromPolarCoordinates.md)
<!-- END GENERATED -->

Construct a 3x3 roll-pitch-yaw rotation matrix.

## Details

- `rollPitchYawMatrix([alpha, beta, gamma])` returns `R_z(gamma) * R_y(beta) * R_x(alpha)` by default.
- It is equivalent to `eulerMatrix([gamma, beta, alpha], [c, b, a])` for the supplied axes.
- The default axes are `[1, 2, 3]`.

## Examples

### Basic Examples

```ts
rollPitchYawMatrix([0, 0, 0]); // => [[1, 0, 0], [0, 1, 0], [0, 0, 1]]
```

### Scope

```ts
rollPitchYawMatrix([0, 0, Math.PI / 2]); // => [[6.123233995736766e-17, -1, 0], [1, 6.123233995736766e-17, 0], [0, 0, 1]]
```

### Properties and Relations

```ts
const r = rollPitchYawMatrix([0.1, 0.2, 0.3]);
r.length === 3 && r[0].length === 3; // => true
```

## See Also

[`eulerMatrix`](../a-e/eulerMatrix.md), [`rotationMatrix`](../../../functions/factories/m-r/rotationMatrix.md), and [`anglePath3D`](../a-e/anglePath3D.md).

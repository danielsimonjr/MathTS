# eulerAngles

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-geometry`](https://www.npmjs.com/package/@danielsimonjr/mathts-geometry)

**Source:** [`geometry/src/regions/triangles-spheres-predicates.ts`](https://github.com/danielsimonjr/MathTS/blob/main/geometry/src/regions/triangles-spheres-predicates.ts)

**Surfaces:** functions export

**Usage**

```ts
eulerAngles(rotMatrixOrQuat: readonly (readonly number[])[] | readonly number[], order?: EulerOrderSpec): [number, number, number]
```

**See Also:** [`aasTriangle`](../a-b/aasTriangle.md) · [`asaTriangle`](../a-b/asaTriangle.md) · [`canonicalizePolygon`](../c/canonicalizePolygon.md) · [`circleThrough`](../c/circleThrough.md) · [`circumscribedBall`](../c/circumscribedBall.md) · [`circumsphere`](../c/circumsphere.md) · [`collinearPoints`](../c/collinearPoints.md) · [`coplanarPoints`](../c/coplanarPoints.md)
<!-- END GENERATED -->

Euler angles of a rotation (Mathematica `EulerAngles[R, order]` parity).

## Details

- Extracts intrinsic angles `[alpha, beta, gamma]` in radians from a 3×3 rotation matrix or unit quaternion `[w, x, y, z]`.
- Defaults to Mathematica's canonical `{3, 1, 3}` (`'ZXZ'`) sequence, so `R = R_a(alpha) * R_b(beta) * R_c(gamma)`.
- Supports all 12 proper Euler and Tait–Bryan sequences, given as a 1-based tuple `[3, 1, 3]` or a string `'ZXZ'`.

## Examples

### Basic Examples

```ts
eulerAngles([
  [1, 0, 0],
  [0, 1, 0],
  [0, 0, 1],
]); // => [0, 0, 0]
```

## See Also

[`quaternionToEuler`](../../transforms/q-t/quaternionToEuler.md), [`triangleCenter`](../t-y/triangleCenter.md), and the transform family (`Rotation`).

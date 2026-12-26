# ShearingTransform

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-geometry`](https://www.npmjs.com/package/@danielsimonjr/mathts-geometry)

**Source:** [`geometry/src/transforms/mirror-shear-rescale.ts`](https://github.com/danielsimonjr/MathTS/blob/main/geometry/src/transforms/mirror-shear-rescale.ts)

**Surfaces:** functions export

**Usage**

```ts
ShearingTransform(theta: number, v: readonly number[], n: readonly number[], point?: readonly number[]): GeometricTransform
```

**See Also:** [`ReflectionTransform`](ReflectionTransform.md) · [`RescalingTransform`](RescalingTransform.md) · [`rollPitchYawAngles`](rollPitchYawAngles.md)
<!-- END GENERATED -->

Shear along a direction by an angle, holding a fixed plane.

## Details

- `ShearingTransform(theta, v, n, point?)` moves a point at signed distance `h` from the plane through `p` with normal `n` by `h·tan(theta)` along `v`; matches Mathematica `ShearingTransform`.
- Only the part of `v` orthogonal to `n` acts; a direction parallel to the normal throws.
- The determinant is always `1` — a shear preserves volume and the plane through `p` is pointwise fixed.
- Angles are radians; non-finite `theta` throws.

## Examples

### Basic Examples

```ts
const sh = ShearingTransform(Math.PI / 4, [1, 0], [0, 1]);
sh.apply([1, 1]); // => [2, 1]
sh.determinant(); // => 1
```

The 45° shear moves the point one unit up in height parallel to `x`.

## See Also

[`ReflectionTransform`](ReflectionTransform.md) mirrors; [`RescalingTransform`](RescalingTransform.md) maps box ranges to box ranges; [`AffineTransform`](../a-p/AffineTransform.md) is the general form.

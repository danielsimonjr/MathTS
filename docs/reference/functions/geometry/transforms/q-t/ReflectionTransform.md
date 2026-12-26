# ReflectionTransform

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-geometry`](https://www.npmjs.com/package/@danielsimonjr/mathts-geometry)

**Source:** [`geometry/src/transforms/mirror-shear-rescale.ts`](https://github.com/danielsimonjr/MathTS/blob/main/geometry/src/transforms/mirror-shear-rescale.ts)

**Surfaces:** functions export

**Usage**

```ts
ReflectionTransform(normal: readonly number[], point?: readonly number[]): GeometricTransform
```

**See Also:** [`RescalingTransform`](RescalingTransform.md) · [`ShearingTransform`](ShearingTransform.md) · [`rollPitchYawAngles`](rollPitchYawAngles.md)
<!-- END GENERATED -->

Reflection in the hyperplane through `point` with the given normal.

## Details

- `ReflectionTransform(normal, point?)` builds `x -> x − 2·(n·(x−p))·n` for unit normal `n`; the normal is normalized internally, so any nonzero length works.
- The point defaults to the origin; a zero normal throws.
- The returned object carries `kind: 'affine'` with the shared `GeometricTransform` methods; the determinant of a reflection is `−1`.
- Matches Mathematica `ReflectionTransform[v]` and `ReflectionTransform[v, p]`.

## Examples

### Basic Examples

```ts
ReflectionTransform([0, 1]).apply([3, 4]); // => [3, -4]
```

### Scope

```ts
ReflectionTransform([1, 0], [2, 0]).apply([3, 0]); // => [1, 0]
```

The mirror through `[2, 0]` maps `[3, 0]` back two units.

## See Also

[`ShearingTransform`](ShearingTransform.md) and [`RescalingTransform`](RescalingTransform.md) are the other Mathematica-parity constructors; [`reflectVector`](../../shapes/p-x/reflectVector.md) (shapes) reflects a single vector.

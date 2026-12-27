# RescalingTransform

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-geometry`](https://www.npmjs.com/package/@danielsimonjr/mathts-geometry)

**Source:** [`geometry/src/transforms/mirror-shear-rescale.ts`](https://github.com/danielsimonjr/MathTS/blob/main/geometry/src/transforms/mirror-shear-rescale.ts)

**Surfaces:** functions export

**Usage**

```ts
RescalingTransform(from: readonly (readonly [number, number])[], to?: readonly (readonly [number, number])[]): GeometricTransform
```

**See Also:** [`ReflectionTransform`](ReflectionTransform.md) · [`ShearingTransform`](ShearingTransform.md) · [`rollPitchYawAngles`](rollPitchYawAngles.md)
<!-- END GENERATED -->

Affine map that carries one box to another coordinate by coordinate.

## Details

- `RescalingTransform(from, to?)` maps each `[lo, hi]` range of `from` linearly onto the corresponding range of `to` (default `[0, 1]` each).
- Both argument sets are lists of `[lo, hi]` pairs, one per coordinate; a zero-length source range throws.
- The returned object carries `kind: 'affine'` and the shared `GeometricTransform` methods.

## Examples

### Basic Examples

```ts
const rs = RescalingTransform(
  [
    [0, 10],
    [0, 100],
  ],
  [
    [0, 1],
    [0, 1],
  ]
);
rs.apply([5, 50]); // => [0.5, 0.5]
```

### Scope

```ts
RescalingTransform([
  [0, 10],
  [0, 10],
]).apply([5, 5]); // => [0.5, 0.5]
```

Omitting `to` maps straight onto the unit box.

## See Also

[`ScalingTransform`](ScalingTransform.md) scales about a point without offset; [`AffineTransform`](../a-p/AffineTransform.md) is the general form.

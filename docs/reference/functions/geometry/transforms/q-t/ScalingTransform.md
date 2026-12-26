# ScalingTransform

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-geometry`](https://www.npmjs.com/package/@danielsimonjr/mathts-geometry)

**Source:** [`geometry/src/transforms/affine-transforms.ts`](https://github.com/danielsimonjr/MathTS/blob/main/geometry/src/transforms/affine-transforms.ts)

**Surfaces:** functions export

**Usage**

```ts
ScalingTransform(scales: readonly number[], center?: readonly number[]): GeometricTransform
```

**See Also:** [`AffineTransform`](../a-p/AffineTransform.md) · [`TranslationTransform`](TranslationTransform.md)
<!-- END GENERATED -->

Constructs the diagonal scaling `x_i -> s_i · x_i`, about an optional fixed center.

## Details

- `ScalingTransform(scales, center?)` builds `x -> S·(x − c) + c` for scale vector `s` and center `c` (default the origin).
- The returned object carries `kind: 'scaling'` and the shared `GeometricTransform` methods (`apply`, `determinant`, `inverse`, `compose`, `homogeneousMatrix`).
- The determinant is the product of the scales — a zero scale makes the transform singular and `inverse()` throws.
- Center and scales must be finite and match in length; `RangeError` otherwise.

## Examples

### Basic Examples

```ts
const s = ScalingTransform([2, 3]);
s.apply([1, 1]); // => [2, 3]
s.determinant(); // => 6
```

### Scope

```ts
ScalingTransform([2, 2], [1, 1]).apply([1, 1]); // => [1, 1]
```

Scaling about the point `[1, 1]` leaves that point fixed.

## See Also

[`AffineTransform`](../a-p/AffineTransform.md) holds the general form; [`RescalingTransform`](RescalingTransform.md) maps boxes to boxes; [`TranslationTransform`](TranslationTransform.md) shifts without scaling.

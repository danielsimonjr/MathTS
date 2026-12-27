# imageAlign

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`image/src/img-features/feature-match.ts`](https://github.com/danielsimonjr/MathTS/blob/main/image/src/img-features/feature-match.ts)

**Surfaces:** functions export

**Usage**

```ts
imageAlign<T extends RasterImage>(reference: RasterImage, image: T, options?: ImageAlignOptions): T
```

**See Also:** [`imageCorrespondingPoints`](imageCorrespondingPoints.md) · [`imageStitch`](../i-3/imageStitch.md)
<!-- END GENERATED -->

Registers one image onto a reference (Wolfram `ImageAlign`).

## Details

- `imageAlign(reference, image, options?)` matches corresponding points (default model `'similarity'`), fits the transform, and warps `image` onto the reference size with `options.resampling` (default `'bilinear'`) and background `options.background` (default `0`).
- Images without enough common detail throw a `RangeError`.

## Examples

### Basic Examples

Use two copies of a textured frame so the fitted translation is zero.

```ts
const frame = Array.from({ length: 48 }, (_, i) =>
  Array.from({ length: 48 }, (_, j) => Math.sin(i * i + j * j * j))
);

const result = imageAlign(frame, frame, { transformation: 'translation', seed: 1 });
result.length; // => 48
Math.abs(result[5][5] - frame[5][5]) < 1e-10; // => true
```

### Possible Issues

The registration needs at least the minimum pairs of the chosen transformation model, so tiny identical copies can error out before fitting.

## See Also

[`imageCorrespondingPoints`](imageCorrespondingPoints.md) reports the match quality, and [`imageStitch`](../i-3/imageStitch.md) aligns a whole list.

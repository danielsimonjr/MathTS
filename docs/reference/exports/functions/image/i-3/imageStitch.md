# imageStitch

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`image/src/img-features/feature-match.ts`](https://github.com/danielsimonjr/MathTS/blob/main/image/src/img-features/feature-match.ts)

**Surfaces:** functions export

**Usage**

```ts
imageStitch(images: readonly RasterImage[], options?: ImageAlignOptions): RasterImage
```

**See Also:** [`imageAlign`](../i-1/imageAlign.md) · [`imageCorrespondingPoints`](../i-1/imageCorrespondingPoints.md)
<!-- END GENERATED -->

Aligns and joins a list of images (Wolfram `ImageStitch`).

## Details

- `imageStitch(images, options?)` aligns each raster onto the first with the [`imageAlign`](../i-1/imageAlign.md) options, then composes the warped frames; every image must share the channel count.
- Non-empty lists only; a frame without enough matches throws.

## Examples

### Basic Examples

Use two copies of a textured frame so the fitted translation is zero.

```ts
const frame = Array.from({ length: 48 }, (_, i) =>
  Array.from({ length: 48 }, (_, j) => Math.sin(i * i + j * j * j))
);

const result = imageStitch([frame, frame], { transformation: 'translation', seed: 1 });
result.length; // => 48
Math.abs(result[5][5] - frame[5][5]) < 1e-10; // => true
```

### Possible Issues

Tiny single-pixel frames have too little detail to register and throw.

## See Also

[`imageAlign`](../i-1/imageAlign.md) registers a pair.

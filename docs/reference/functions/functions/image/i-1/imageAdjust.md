# imageAdjust

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/image/img-wolfram/wolfram-image.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/image/img-wolfram/wolfram-image.ts)

**Surfaces:** functions export

**Usage**

```ts
imageAdjust(image: NDImage, adjustment?: number | readonly [number, number] | readonly [number, number, number], inRange?: readonly [number, number], outRange: readonly [number, number] = [0, 1]): NDImage
```

**See Also:** [`alphaChannel`](../a/alphaChannel.md) · [`binarize`](../b-1/binarize.md) · [`edgeDetect`](../d-e/edgeDetect.md) · [`imagePeriodogram`](../i-2/imagePeriodogram.md) · [`imageRotate`](../i-2/imageRotate.md) · [`threshold`](../s-v/threshold.md)
<!-- END GENERATED -->

Rescales and adjusts contrast, brightness, and gamma (Wolfram `ImageAdjust`).

## Details

- `imageAdjust(image, adjustment?, inRange?, outRange?)` with no adjustment rescales `[min, max]` of the image to `[0, 1]`; a scalar sets contrast `c` (multiplier `1 + c`), a `[c, b]` pair adds brightness `b`, and a `[c, b, g]` triple also applies gamma `g`.
- `inRange` (default the image's own `[min, max]`) and `outRange` (default `[0, 1]`) bound the linear map.

## Examples

### Basic Examples

Full-range rescale.

```ts
imageAdjust([[0.2, 0.9]]); // => [[0,1]]
```

### Options

Contrast 2 on a `[0, 1]`-ranged strip.

```ts
imageAdjust([[0.1, 0.5, 0.9]], 2); // => [[0,0.5,1]]
```

Brightness 1 saturates small inputs.

```ts
imageAdjust([[0.2, 0.6]], [0, 1]); // => [[1,1]]
```

## See Also

[`imadjust`](../i-1/imadjust.md) is the MATLAB surface, and [`stretchlim`](../s-v/stretchlim.md) supplies its default range.

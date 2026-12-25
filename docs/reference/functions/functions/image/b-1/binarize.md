# binarize

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/image/img-wolfram/wolfram-image.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/image/img-wolfram/wolfram-image.ts)

**Surfaces:** functions export

**Usage**

```ts
binarize(image: NDImage, spec: number | readonly [number, number] | BinarizeMethod | ((v: number) => boolean) = 'otsu'): NDImage
```

**See Also:** [`alphaChannel`](../a/alphaChannel.md) · [`edgeDetect`](../d-e/edgeDetect.md) · [`imageAdjust`](../i-1/imageAdjust.md) · [`imagePeriodogram`](../i-2/imagePeriodogram.md) · [`imageRotate`](../i-2/imageRotate.md) · [`threshold`](../s-v/threshold.md)
<!-- END GENERATED -->

Binarizes an image by a threshold, method, or predicate (Wolfram `Binarize`).

## Details

- `binarize(image, spec?)` writes 1 where the rule passes and 0 elsewhere; `spec` may be a number (explicit threshold), one of `'otsu'` (default), `'mean'`, `'median'`, `'kapur'`, or a predicate `(v) => boolean`.
- Empty input returns empty; the output keeps the input's shape.

## Examples

### Basic Examples

Otsu on a two-cluster strip.

```ts
binarize([
  [0, 0.05, 0.05, 0.1],
  [0.9, 0.95, 0.95, 0.9],
]); // => [[0,0,0,0],[1,1,1,1]]
```

### Options

An explicit threshold.

```ts
binarize([[0.2, 0.9]], 0.5); // => [[0,1]]
```

## See Also

[`threshold`](../s-v/threshold.md) softens the cutoff, and [`findThreshold`](../f/findThreshold.md) returns the threshold value itself.

# threshold

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/image/img-wolfram/wolfram-image.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/image/img-wolfram/wolfram-image.ts)

**Surfaces:** functions export

**Usage**

```ts
threshold(data: NDImage, spec: number | ThresholdOptions = {}): NDImage
```

**See Also:** [`alphaChannel`](../a/alphaChannel.md) · [`binarize`](../b-1/binarize.md) · [`edgeDetect`](../d-e/edgeDetect.md) · [`imageAdjust`](../i-1/imageAdjust.md) · [`imagePeriodogram`](../i-2/imagePeriodogram.md) · [`imageRotate`](../i-2/imageRotate.md)
<!-- END GENERATED -->

Wavelet-style thresholding of values above a rule (Wolfram `Threshold`).

## Details

- `threshold(data, spec?)` applies the named rule with the scalar `value` (default `1e-10` for `'hard'`/`'soft'`); `'hard'` zeroes below the value, `'soft'` shrinks toward zero by it, `'firm'` uses `upperValue`, `'largest'` keeps the top `value` magnitudes, and `'median'` uses the median.
- A bare number `spec` reads as `{method: 'hard', value: spec}`.

## Examples

### Basic Examples

Hard at 0.1 keeps `0.2` and zeroes `0.001` (note `0.001 > 1e-10`, so the default keeps both).

```ts
threshold([[0.001, 0.2]], { method: 'hard', value: 0.1 }); // => [[0,0.2]]
```

### Options

Soft shrinkage pulls `0.6` down by the threshold 0.5.

```ts
threshold([[0.6]], { method: 'soft', value: 0.5 }); // => [[0.09999999999999998]]
```

Keep only the single largest magnitude.

```ts
threshold([[0.1, 0.5, 0.9]], { method: 'largest', value: 1 }); // => [[0,0,0.9]]
```

## See Also

[`binarize`](../b-1/binarize.md) outputs pure 0/1.

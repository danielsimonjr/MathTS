# correlate1d

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/image/img-ndimage/line-filters.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/image/img-ndimage/line-filters.ts)

**Surfaces:** functions export

**Usage**

```ts
correlate1d(input: NDImage, weights: readonly number[] | Float64Array, options: LineFilterOptions = {}): NDImage
```

**See Also:** [`convolve1d`](convolve1d.md) · [`genericFilter1d`](../g/genericFilter1d.md) · [`maximumFilter1d`](../m/maximumFilter1d.md) · [`minimumFilter1d`](../m/minimumFilter1d.md) · [`uniformFilter1d`](../s-v/uniformFilter1d.md)
<!-- END GENERATED -->

Correlates an N-D array with a 1-D kernel along one axis (`scipy.ndimage.correlate1d`).

## Details

- `correlate1d(input, weights, options?)` computes `sum(weights[k] * input[i + k - floor(n / 2) - origin])` along `axis` (default `-1`, the last axis).
- Options: `mode` (default `'reflect'`), `cval`, and `origin` (shifts the kernel centre within the valid range).
- The output has the input's shape.

## Examples

### Basic Examples

```ts
correlate1d([2, 8, 0, 4, 1, 9, 9, 0], [1, 3]); // => [8,26,8,12,7,28,36,9]
```

## See Also

[`convolve1d`](convolve1d.md) reverses the kernel first, and [`gaussianFilter1d`](../g/gaussianFilter1d.md) is the Gaussian special case.

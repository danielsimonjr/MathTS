# convolve1d

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/image/img-ndimage/line-filters.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/image/img-ndimage/line-filters.ts)

**Surfaces:** functions export

**Usage**

```ts
convolve1d(input: NDImage, weights: readonly number[] | Float64Array, options: LineFilterOptions = {}): NDImage
```

**See Also:** [`correlate1d`](correlate1d.md) · [`genericFilter1d`](../g/genericFilter1d.md) · [`maximumFilter1d`](../m/maximumFilter1d.md) · [`minimumFilter1d`](../m/minimumFilter1d.md) · [`uniformFilter1d`](../s-v/uniformFilter1d.md)
<!-- END GENERATED -->

Convolves an N-D array with a 1-D kernel along one axis (`scipy.ndimage.convolve1d`).

## Details

- `convolve1d(input, weights, options?)` is [`correlate1d`](correlate1d.md) with the reversed kernel and the mirrored origin (an even kernel length shifts the centre by one extra element, as SciPy does).
- Options: `axis` (default `-1`), `mode` (default `'reflect'`), `cval`, and `origin`.
- The output has the input's shape.

## Examples

### Basic Examples

```ts
convolve1d([2, 8, 0, 4, 1, 9, 9, 0], [1, 3]); // => [14,24,4,13,12,36,27,0]
```

## See Also

[`correlate1d`](correlate1d.md) is the unflipped form, and [`convolveND`](convolveND.md) is the multi-axis surface.

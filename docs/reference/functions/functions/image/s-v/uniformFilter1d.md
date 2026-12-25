# uniformFilter1d

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/image/img-ndimage/line-filters.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/image/img-ndimage/line-filters.ts)

**Surfaces:** functions export

**Usage**

```ts
uniformFilter1d(input: NDImage, size: number, options: LineFilterOptions = {}): NDImage
```

**See Also:** [`convolve1d`](../c/convolve1d.md) · [`correlate1d`](../c/correlate1d.md) · [`genericFilter1d`](../g/genericFilter1d.md) · [`maximumFilter1d`](../m/maximumFilter1d.md) · [`minimumFilter1d`](../m/minimumFilter1d.md)
<!-- END GENERATED -->

Moving average along one axis with boundary extension (`scipy.ndimage.uniform_filter1d` parity).

## Details

- `uniformFilter1d(input, size, options?)` averages along `axis` (default `-1`) with window length `size`, keeping the input's length.
- Options: `mode` (default `'reflect'`), `cval`, and `origin` (shifts the window within the valid range).
- Unlike a bare moving-average tool, the output length equals the input length — boundary modes fill the overhang.

## Examples

### Basic Examples

Window 2 with the `reflect` boundary does not extend on the right.

```ts
uniformFilter1d([1, 2, 3], 2); // => [1,1.5,2.5]
```

## See Also

[`uniformFilter`](../s-v/uniformFilter.md) filters all axes at once, and [`correlate1d`](../c/correlate1d.md) takes arbitrary kernels.

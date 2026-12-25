# maximumFilter1d

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/image/img-ndimage/line-filters.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/image/img-ndimage/line-filters.ts)

**Surfaces:** functions export

**Usage**

```ts
maximumFilter1d(input: NDImage, size: number, options: LineFilterOptions = {}): NDImage
```

**See Also:** [`convolve1d`](../c/convolve1d.md) · [`correlate1d`](../c/correlate1d.md) · [`genericFilter1d`](../g/genericFilter1d.md) · [`minimumFilter1d`](minimumFilter1d.md) · [`uniformFilter1d`](../s-v/uniformFilter1d.md)
<!-- END GENERATED -->

Sliding maximum along one axis (`scipy.ndimage.maximum_filter1d` parity).

## Details

- `maximumFilter1d(input, size, options?)` slides a window of length `size` along `axis` (default `-1`) and writes the window maximum.
- Options: `mode` (default `'reflect'`), `cval`, and `origin`; a window containing `NaN` gives `NaN`.

## Examples

### Basic Examples

Zero padding lets the window run off the data.

```ts
maximumFilter1d([5, 3, 8, 1, 9], 3, { mode: 'constant', cval: 0 }); // => [5,8,8,9,9]
```

## See Also

[`minimumFilter1d`](minimumFilter1d.md) is the paired minimum, and [`maximumFilter`](maximumFilter.md) runs over N-D windows.

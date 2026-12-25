# zoomFft

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/signal/transforms/chirp-z-objects.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/signal/transforms/chirp-z-objects.ts)

**Surfaces:** functions export

**Usage**

```ts
zoomFft(x: readonly ComplexRootInput[] | Float64Array, band: number | readonly number[], options?: ZoomFFTOptions, axis?: number): Complex[]
zoomFft(x: unknown, band: number | readonly number[], options?: ZoomFFTOptions, axis?: number): unknown[]
zoomFft(x: unknown, band: number | readonly number[], options?: ZoomFFTOptions, axis = -1): unknown[]
```

**See Also:** [`czt`](../c-3/czt.md) · [`cztPoints`](../c-3/cztPoints.md)
<!-- END GENERATED -->

Band-limited zoom FFT.

## Details

- `zoomFft(x, band, options?, axis?)` transforms on a dense frequency grid inside the band, matching `scipy.signal.zoom_fft`.
- The band is one boundary or `[low, high]`; `{ m }` sets the number of points, `fs` the sample rate and `endpoint` the grid rule.
- The result holds `Complex` values.

## Examples

### Basic Examples

```ts
zoomFft([1, 2, 3, 4], 0.25).length; // => 4
```

## See Also

[`czt`](../c-3/czt.md) is the spiral that the zoom FFT walks.

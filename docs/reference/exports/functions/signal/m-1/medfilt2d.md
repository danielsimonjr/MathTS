# medfilt2d

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`signal/src/signal/filters/smoothing-extra.ts`](https://github.com/danielsimonjr/MathTS/blob/main/signal/src/signal/filters/smoothing-extra.ts)

**Surfaces:** functions export

**Usage**

```ts
medfilt2d(input: readonly (readonly number[])[], kernelSize?: number | readonly [number, number]): number[][]
```

**See Also:** [`hampel`](../g-h/hampel.md) · [`medfilt1`](medfilt1.md) · [`multirate`](multirate.md) · [`phase`](../p-1/phase.md) · [`phasecor`](../p-1/phasecor.md) · [`resamplePoly`](../r-1/resamplePoly.md) · [`savgolCoeffs`](../s-1/savgolCoeffs.md) · [`savgolFilter`](../s-1/savgolFilter.md)
<!-- END GENERATED -->

2-D median filter.

## Details

- `medfilt2d(image, kernelSize?)` slides a zero-padded window of `kernelSize` (an odd integer, or `[rows, columns]`; default `[3, 3]`) and outputs the median, matching `scipy.signal.medfilt2d`.

## Examples

### Basic Examples

The center is the median of all nine observations. Each corner sees five padding zeros in the 3 × 3 window.

```ts
medfilt2d([
  [1, 50, 2],
  [3, 4, 5],
  [6, 7, 8],
]); // => [[0, 2, 0], [3, 5, 4], [0, 4, 0]]
```

## See Also

[`medfilt1`](../m-1/medfilt1.md) is the 1-D form.

# savgolFilter

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/signal/filters/smoothing-extra.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/signal/filters/smoothing-extra.ts)

**Surfaces:** functions export

**Usage**

```ts
savgolFilter(x: RealSeq, windowLength: number, polyorder: number, opts?: SavgolFilterOptions): number[]
```

**See Also:** [`hampel`](../g-h/hampel.md) · [`medfilt1`](../m-1/medfilt1.md) · [`medfilt2d`](../m-1/medfilt2d.md) · [`multirate`](../m-1/multirate.md) · [`phase`](../p-1/phase.md) · [`phasecor`](../p-1/phasecor.md) · [`resamplePoly`](../r-1/resamplePoly.md) · [`savgolCoeffs`](savgolCoeffs.md)
<!-- END GENERATED -->

Savitzky-Golay filter (full name).

## Details

- `savgolFilter(x, windowLength, polyorder, opts?)` applies the Savitzky-Golay filter with all SciPy boundary modes (`'interp'`, `'mirror'`, `'constant'`, `'nearest'`, `'wrap'`) plus `deriv`, `delta` and `cval` (SciPy `savgol_filter`).

## Examples

### Basic Examples

```ts
savgolFilter([0, 0, 3, 0, 0], 3, 2).length; // => 5
```

## See Also

[`savgolCoeffs`](../s-1/savgolCoeffs.md) names the filter, and [`sgolay`](../s-1/sgolay.md) is the MATLAB form.

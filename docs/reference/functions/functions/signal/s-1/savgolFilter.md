# savgolFilter

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`signal/src/signal/filters/smoothing-extra.ts`](https://github.com/danielsimonjr/MathTS/blob/main/signal/src/signal/filters/smoothing-extra.ts)

**Surfaces:** functions export

**Usage**

```ts
savgolFilter(x: RealSeq, windowLength: number, polyorder: number, opts?: SavgolFilterOptions): number[]
```

**See Also:** [`hampel`](../g-h/hampel.md) · [`medfilt1`](../m-1/medfilt1.md) · [`medfilt2d`](../m-1/medfilt2d.md) · [`multirate`](../m-1/multirate.md) · [`phase`](../p-1/phase.md) · [`phasecor`](../p-1/phasecor.md) · [`resamplePoly`](../r-1/resamplePoly.md) · [`savgolCoeffs`](savgolCoeffs.md)
<!-- END GENERATED -->

Smooths samples or estimates derivatives by fitting a local polynomial.

## Details

- The Savitzky–Golay fit uses `windowLength` samples and a polynomial degree `polyorder` from 0 through `windowLength - 1`.
- The default `mode: 'interp'` fits a polynomial at each end of the data. Other boundary modes are `'mirror'`, `'constant'` (fill with `cval`, default 0), `'nearest'` and `'wrap'`.
- `deriv` specifies the derivative order (default 0 for smoothing). Set `delta` to the time between samples so the derivative has the desired units.

## Examples

### Basic Examples

```ts
savgolFilter([0, 0, 3, 0, 0], 3, 1); // => [-0.5, 1, 1, 1, -0.5]
```

### Applications

Positions in meters follow `x(t) = 4t²`, sampled every half second. A quadratic fit gives the velocity `8t` in meters per second.

```ts
savgolFilter([0, 1, 4, 9, 16], 5, 2, { deriv: 1, delta: 0.5 }); // => [0, 4, 8, 12, 16]
```

## See Also

[`savgolCoeffs`](../s-1/savgolCoeffs.md) names the filter, and [`sgolay`](../s-1/sgolay.md) is the MATLAB form.

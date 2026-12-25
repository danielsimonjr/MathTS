# sgolay

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/signal/filters/smoothing-extra.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/signal/filters/smoothing-extra.ts)

**Surfaces:** functions export

**Usage**

```ts
sgolay(order: number, framelen: number, weights?: RealSeq): SgolayResult
```

**See Also:** [`hampel`](../g-h/hampel.md) · [`medfilt1`](../m-1/medfilt1.md) · [`medfilt2d`](../m-1/medfilt2d.md) · [`multirate`](../m-1/multirate.md) · [`phase`](../p-1/phase.md) · [`phasecor`](../p-1/phasecor.md) · [`resamplePoly`](../r-1/resamplePoly.md) · [`savgolCoeffs`](savgolCoeffs.md)
<!-- END GENERATED -->

Savitzky-Golay filter design (MATLAB name).

## Details

- `sgolay(order, framelen, weights?)` returns `{ b, g }`: the FIR smoothing and differentiation coefficients, and the full projection matrix, matching MATLAB `sgolay`.

## Examples

### Basic Examples

```ts
sgolay(2, 5).b.length; // => 5
```

## See Also

[`savgolFilter`](../s-1/savgolFilter.md) is the SciPy consumer.

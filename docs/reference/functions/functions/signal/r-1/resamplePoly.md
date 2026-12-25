# resamplePoly

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/signal/filters/smoothing-extra.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/signal/filters/smoothing-extra.ts)

**Surfaces:** functions export

**Usage**

```ts
resamplePoly(x: RealSeq, up: number, down: number, opts?: ResamplePolyOptions): number[]
```

**See Also:** [`hampel`](../g-h/hampel.md) · [`medfilt1`](../m-1/medfilt1.md) · [`medfilt2d`](../m-1/medfilt2d.md) · [`multirate`](../m-1/multirate.md) · [`phase`](../p-1/phase.md) · [`phasecor`](../p-1/phasecor.md) · [`savgolCoeffs`](../s-1/savgolCoeffs.md) · [`savgolFilter`](../s-1/savgolFilter.md)
<!-- END GENERATED -->

Polyphase rational resampling.

## Details

- `resamplePoly(x, up, down, opts?)` resamples by `up / down` through the polyphase FIR of a Kaiser-windowed anti-alias design (window `['kaiser', 5.0]` by default, or given FIR coefficients), matching `scipy.signal.resample_poly`.

## Examples

### Basic Examples

```ts
resamplePoly([1, 2, 3, 4, 5], 2, 1).length; // => 10
```

## See Also

[`upfirdn`](../u-v/upfirdn.md) is the chain without the filter design, and [`multirate`](../m-1/multirate.md) the Mathcad form.

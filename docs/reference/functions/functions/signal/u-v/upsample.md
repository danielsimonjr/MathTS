# upsample

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/signal/filters/smoothing-extra.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/signal/filters/smoothing-extra.ts)

**Surfaces:** functions export

**Usage**

```ts
upsample(x: RealSeq, n: number, phaseOrOpts?: number | UpsampleOptions): number[]
```

**See Also:** [`hampel`](../g-h/hampel.md) · [`medfilt1`](../m-1/medfilt1.md) · [`medfilt2d`](../m-1/medfilt2d.md) · [`multirate`](../m-1/multirate.md) · [`phase`](../p-1/phase.md) · [`phasecor`](../p-1/phasecor.md) · [`resamplePoly`](../r-1/resamplePoly.md) · [`savgolCoeffs`](../s-1/savgolCoeffs.md)
<!-- END GENERATED -->

Upsample a signal by an integer factor.

## Details

- `upsample(x, n, phase?)` inserts `n - 1` zeros between samples at the `phase` offset, matching MATLAB `upsample(x, n, phase)`.
- The phase runs over `[0, n - 1]` shifts of the output.

## Examples

### Basic Examples

```ts
upsample([1, 2], 2); // => [1, 0, 2, 0]
```

## See Also

[`downsample`](../d-2/downsample.md) is the inverse by taking every `n`-th sample, and [`interpolateSignal`](../i-3/interpolateSignal.md) filters the zeros away.

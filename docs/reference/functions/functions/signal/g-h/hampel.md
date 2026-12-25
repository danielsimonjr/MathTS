# hampel

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/signal/filters/smoothing-extra.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/signal/filters/smoothing-extra.ts)

**Surfaces:** functions export

**Usage**

```ts
hampel(x: RealSeq, k: number = 3, nsigma: number = 3): HampelResult
```

**See Also:** [`medfilt1`](../m-1/medfilt1.md) · [`medfilt2d`](../m-1/medfilt2d.md) · [`multirate`](../m-1/multirate.md) · [`phase`](../p-1/phase.md) · [`phasecor`](../p-1/phasecor.md) · [`resamplePoly`](../r-1/resamplePoly.md) · [`savgolCoeffs`](../s-1/savgolCoeffs.md) · [`savgolFilter`](../s-1/savgolFilter.md)
<!-- END GENERATED -->

Outlier removal by the Hampel identifier.

## Details

- `hampel(x, k?, nsigma?)` replaces each sample that leaves the local median by more than `nsigma` scaled MADs, and returns `{ y, j, xmedian, xsigma }`: the cleaned signal, the indices it changed, and the local statistics (MATLAB `hampel`).

## Examples

### Basic Examples

```ts
hampel([1, 1, 1, 50, 1]).y; // => [1, 1, 1, 1, 1]
```

## See Also

[`medfilt1`](../m-1/medfilt1.md) keeps the median without a test.

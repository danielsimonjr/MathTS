# checkNOLA

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/signal/windows-waveforms/overlap-mls.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/signal/windows-waveforms/overlap-mls.ts)

**Surfaces:** functions export

**Usage**

```ts
checkNOLA(window: OverlapWindow, nperseg: number, noverlap: number, tol: number = 1e-10): boolean
```

**See Also:** [`KaiserBesselWindow`](../k/KaiserBesselWindow.md) · [`checkCOLA`](checkCOLA.md) · [`maxLenSeq`](../m-1/maxLenSeq.md)
<!-- END GENERATED -->

Whether a window meets the nonzero overlap-add constraint.

## Details

- `checkNOLA(window, nperseg, noverlap, tol?)` holds when the sum of the shifted squared windows stays above `tol` (default `1e-10`) at every sample; the inverse STFT needs it.
- The window is a name or `[name, ...params]` (built in the DFT-periodic form), or its samples of length `nperseg`.
- A window with a first sample of 0 does not meet NOLA at `noverlap = 0`.

## Examples

### Basic Examples

```ts
checkNOLA('hann', 64, 0); // => false
```

## See Also

[`checkCOLA`](checkCOLA.md) sums the windows themselves, and [`istft`](../i-3/istft.md) is the consumer of the constraint.

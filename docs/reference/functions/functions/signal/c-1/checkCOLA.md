# checkCOLA

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/signal/windows-waveforms/overlap-mls.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/signal/windows-waveforms/overlap-mls.ts)

**Surfaces:** functions export

**Usage**

```ts
checkCOLA(window: OverlapWindow, nperseg: number, noverlap: number, tol: number = 1e-10): boolean
```

**See Also:** [`KaiserBesselWindow`](../k/KaiserBesselWindow.md) · [`checkNOLA`](checkNOLA.md) · [`maxLenSeq`](../m-1/maxLenSeq.md)
<!-- END GENERATED -->

Whether a window meets the constant overlap-add constraint.

## Details

- `checkCOLA(window, nperseg, noverlap, tol?)` holds when the sum of the shifted window copies is the same at every sample, within `tol` (default `1e-10`); the inverse STFT can then use a plain overlap-add.
- The window is a name or `[name, ...params]` (built in the DFT-periodic form), or its samples of length `nperseg`.
- `noverlap` must be below `nperseg`.

## Examples

### Basic Examples

```ts
checkCOLA('hann', 120, 60); // => true
```

## See Also

[`checkNOLA`](checkNOLA.md) sums the squared windows instead, which the inverse STFT needs.

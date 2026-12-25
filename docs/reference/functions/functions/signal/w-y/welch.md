# welch

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/signal/spectral/welch-estimates.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/signal/spectral/welch-estimates.ts)

**Surfaces:** functions export

**Usage**

```ts
welch(x: SignalInput, opts?: AveragedSpectrumOptions): PowerSpectrumResult
```

**See Also:** [`PeriodogramArray`](../p-1/PeriodogramArray.md) · [`cpsd`](../c-2/cpsd.md) · [`pwelch`](../p-2/pwelch.md) · [`tfestimate`](../t/tfestimate.md)
<!-- END GENERATED -->

Power spectral density by Welch's method (SciPy defaults).

## Details

- `welch(x, opts?)` averages windowed segment periodograms with the defaults of `scipy.signal.welch`: a periodic Hann window of `min(256, x.length)` samples, half overlap, and the mean of each segment removed.
- The result is `{ psd, frequencies }`.

## Examples

### Basic Examples

```ts
const w = welch([0, 1, 0, -1], { nperseg: 4 });
w.psd; // => [0, 1.3333333333333333, 0]
```

## See Also

[`pwelch`](../p-2/pwelch.md) changes the window and the segment defaults to MATLAB's.

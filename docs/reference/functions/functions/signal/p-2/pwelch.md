# pwelch

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/signal/spectral/welch-estimates.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/signal/spectral/welch-estimates.ts)

**Surfaces:** functions export

**Usage**

```ts
pwelch(x: SignalInput, opts?: AveragedSpectrumOptions): PowerSpectrumResult
```

**See Also:** [`PeriodogramArray`](../p-1/PeriodogramArray.md) · [`cpsd`](../c-2/cpsd.md) · [`tfestimate`](../t/tfestimate.md) · [`welch`](../w-y/welch.md)
<!-- END GENERATED -->

Power spectral density by Welch's method (MATLAB defaults).

## Details

- `pwelch(x, opts?)` averages windowed segment periodograms with the defaults of MATLAB `pwelch`: eight segments with half overlap (`nperseg = floor(n / 4.5)`), a symmetric Hamming window, no detrend, and a DFT of `max(256, nextpow2)` points.
- The result is `{ psd, frequencies }`, one-sided by default.
- Options: `nperseg`, `noverlap`, `nfft`, `window`, `fs`, `average` (`'mean'` or `'median'`), `onesided` and `detrend`.

## Examples

### Basic Examples

```ts
pwelch([0, 1, 0, -1], { nperseg: 4, nfft: 4 }).psd; // => [0.3972134156515934, 1.2055731686968125, 0.3972134156515934]
```

## See Also

[`welch`](../w-y/welch.md) changes the defaults to those of SciPy.

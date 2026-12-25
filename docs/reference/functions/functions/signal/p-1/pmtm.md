# pmtm

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/signal/spectral/multitaper.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/signal/spectral/multitaper.ts)

**Surfaces:** functions export

**Usage**

```ts
pmtm(x: SignalInput, opts?: PmtmOptions): PowerSpectrumResult
```

<!-- END GENERATED -->

Power spectral density by the multitaper method.

## Details

- `pmtm(x, opts?)` averages the periodograms of the signal under orthogonal Slepian tapers, with adaptive `dpss` weights that solve a fixed-point equation per frequency, matching MATLAB `pmtm`.
- `nw` sets the half-bandwidth (below half the signal length), `k` the number of tapers, and `method` the eigenvalue weighting; `fs`, `nfft` and `onesided` shape the grid.

## Examples

### Basic Examples

```ts
pmtm([0, 1, 0, -1, 0, 1, 0, -1], { nw: 1.5, nfft: 8 }).psd.length; // => 5
```

## See Also

[`dpss`](../d-2/dpss.md) builds the tapers, and [`pwelch`](../p-2/pwelch.md) is the segment-averaging alternative.

# tfestimate

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/signal/spectral/welch-estimates.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/signal/spectral/welch-estimates.ts)

**Surfaces:** functions export

**Usage**

```ts
tfestimate(x: SignalInput, y: SignalInput, opts?: TfestimateOptions): TfestimateResult
```

**See Also:** [`PeriodogramArray`](../p-1/PeriodogramArray.md) · [`cpsd`](../c-2/cpsd.md) · [`pwelch`](../p-2/pwelch.md) · [`welch`](../w-y/welch.md)
<!-- END GENERATED -->

Transfer function estimate between two signals.

## Details

- `tfestimate(x, y, opts?)` estimates the transfer function from input `x` to output `y` as the ratio of the averaged cross and auto spectra, matching MATLAB `tfestimate`.
- The result is `{ h, frequencies }`; the estimator is `H1` by default (`Pxy / Pxx`), with `H2` and the segment defaults of `pwelch` available.

## Examples

### Basic Examples

```ts
tfestimate([0, 1, 0, -1], [0, 1, 0, -1], { nperseg: 4, nfft: 4 }).h.length; // => 3
```

## See Also

[`cpsd`](../c-2/cpsd.md) and [`pwelch`](../p-2/pwelch.md) build the averages it divides.

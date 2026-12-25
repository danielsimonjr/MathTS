# tqwt

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/signal/time-scale/band-splitting.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/signal/time-scale/band-splitting.ts)

**Surfaces:** functions export

**Usage**

```ts
tqwt(x: SignalInput, opts?: TqwtOptions): TqwtResult
```

**See Also:** [`cqt`](../c-2/cqt.md) · [`ewt`](../e/ewt.md)
<!-- END GENERATED -->

Tunable Q-factor wavelet transform.

## Details

- `tqwt(x, opts?)` decomposes the even-length signal with the tunable-Q factor wavelet transform of Selesnick, 2011 (MATLAB `tqwt`).
- A high `qualityFactor` suits oscillating signals and `Q = 1` transients; `redundancy` and `level` reshape the analysis.
- The result is `{ coefficients, alpha, beta, centerFrequencies }`; the transform is a tight frame, so the energies of all coefficients add up to that of the signal.
- The signal needs enough samples for the quality factor, or the call fails.

## Examples

### Basic Examples

```ts
const t = tqwt([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16], { qualityFactor: 1 });
t.centerFrequencies.length; // => 1
```

## See Also

[`ewt`](../e/ewt.md) is the other adaptive band split, and [`emd`](../e/emd.md) the sifting one.

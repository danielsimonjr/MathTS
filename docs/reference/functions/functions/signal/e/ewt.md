# ewt

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/signal/time-scale/band-splitting.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/signal/time-scale/band-splitting.ts)

**Surfaces:** functions export

**Usage**

```ts
ewt(x: SignalInput, opts?: EwtOptions): EwtResult
```

**See Also:** [`cqt`](../c-2/cqt.md) · [`tqwt`](../t/tqwt.md)
<!-- END GENERATED -->

Empirical wavelet transform.

## Details

- `ewt(x, opts?)` builds a Meyer wavelet filter bank that adapts to the peaks of the spectrum (matrices `mra`, `cfs`, `filters` and `peakFrequencies` and `boundaries` in the result, matching MATLAB `ewt`).
- The filters are a tight frame: the `mra` components add up to the signal, and the energies of the `cfs` coefficients to its energy.

## Examples

### Basic Examples

```ts
const e = ewt([1, 2, 1, 2]);
e.peakFrequencies; // => [0.25]
```

## See Also

[`cqt`](../c-2/cqt.md) fixes the band grid instead of adapting it.

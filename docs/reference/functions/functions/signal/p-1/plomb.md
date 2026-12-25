# plomb

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/signal/spectral/plomb.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/signal/spectral/plomb.ts)

**Surfaces:** functions export

**Usage**

```ts
plomb(x: SignalInput, opts?: PlombOptions): PlombResult
```

<!-- END GENERATED -->

Lomb-Scargle power spectral density of uneven data.

## Details

- `plomb(x, opts?)` computes the Lomb-Scargle PSD of unevenly sampled data, where `NaN` samples count as missing data and the mean is removed (MATLAB `plomb`).
- The default grid is `k / (ofac · N · ts)`, with `ts` the mean distance of the samples and `ofac` the overshooting factor.
- For uniform samples on the Fourier frequencies the result equals the one-sided periodogram with a rectangular window.

## Examples

### Basic Examples

```ts
plomb([1, 2, 1, 2, 1, 2]).power.length; // => 12
```

## See Also

[`lombScargle`](../l/lombScargle.md) evaluates a specific frequency set.

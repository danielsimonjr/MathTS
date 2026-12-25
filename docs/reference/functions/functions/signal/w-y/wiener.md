# wiener

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/signal/filters/fir-smoothing.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/signal/filters/fir-smoothing.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
wiener(x: Vec, mysize?: number): number[]
wiener(x: VectorMatrix, mysize?: number): OutputMatrix
```

**See Also:** [`deconvolve`](../d-1/deconvolve.md) · [`firls`](../f-2/firls.md) · [`firwinBandpass`](../f-2/firwinBandpass.md) · [`remez`](../r-1/remez.md) · [`savgol`](../s-1/savgol.md)
<!-- END GENERATED -->

Wiener adaptive filter.

## Details

- `wiener(x, mysize?)` smooths each sample towards the local mean by the ratio the local variance holds over the noise power (the mean variance over the whole signal), matching `scipy.signal.wiener`.
- The window has `mysize` samples (default 3), zero-padded at the edges.

## Examples

### Basic Examples

```ts
wiener([1, 1, 1, 5, 1, 1]); // => [0.6666666666666666, 1, 1.6944444444444446, 3.6111111111111116, 1.6944444444444442, 0.6666666666666666]
```

## See Also

[`savgol`](../s-1/savgol.md) fits a local polynomial instead.

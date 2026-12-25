# correlate

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/signal-processing/direct-convolution.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/signal-processing/direct-convolution.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
correlate(a: readonly number[] | Float64Array, b: readonly number[] | Float64Array, mode?: ConvMode): number[]
correlate(a: VectorMatrix, b: SignalVecInput, mode?: ConvMode): OutputMatrix
correlate(a: readonly number[] | Float64Array, b: VectorMatrix, mode?: ConvMode): OutputMatrix
```

**See Also:** [`convolve`](convolve.md) · [`convolveAsync`](convolveAsync.md) · [`correlateAsync`](correlateAsync.md)
<!-- END GENERATED -->

Cross-correlation of two signals with `numpy.correlate` modes (`'full'` by default).

## Details

- `a`, `b` — Signals; when `b` is longer the inputs swap, so `'same'` has length `max(na, nb)`.
- The full result has length `a.length + b.length - 1`; index `k` is lag `k - (b.length - 1)`.

## Examples

### Basic Examples

```ts
correlate([1, 2], [1, 1]); // => [1, 3, 2]
```

## See Also

[[`convolve`](convolve.md)](convolve.md).

# convolve

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/signal-processing/direct-convolution.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/signal-processing/direct-convolution.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
convolve(a: readonly number[] | Float64Array, b: readonly number[] | Float64Array, mode?: ConvMode): number[]
convolve(a: VectorMatrix, b: SignalVecInput, mode?: ConvMode): OutputMatrix
convolve(a: readonly number[] | Float64Array, b: VectorMatrix, mode?: ConvMode): OutputMatrix
```

**See Also:** [`convolveAsync`](convolveAsync.md) · [`correlate`](correlate.md) · [`correlateAsync`](correlateAsync.md)
<!-- END GENERATED -->

1-D convolution (or correlation when inputs swap) with [`full`](../f-2/full.md), `same`, or `valid` slicing.

## Details

- `a`, `b` — Input signals.
- `mode` — `'full'` (default), `'same'` (length `max(na, nb)`), or `'valid'` (length `max - min + 1`), sliced relative to the longer input as `numpy.convolve` does.

## Examples

### Basic Examples

```ts
convolve([1, 2, 3, 4, 5], [1, 1, 1], 'same'); // => [3, 6, 9, 12, 9]
convolve([1, 2], [1, 1]); // => [1, 3, 2]
```

## See Also

[[`correlate`](correlate.md)](correlate.md), [`crossCorrelation`](../c-4/crossCorrelation.md), and the async GPU path [`convolveAsync`](convolveAsync.md).

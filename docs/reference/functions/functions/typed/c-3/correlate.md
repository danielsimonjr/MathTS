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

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
